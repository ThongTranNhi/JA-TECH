import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { AppModule } from '../../src/app.module';
import { configureApp } from '../../src/common/utils/configure-app';
import { PrismaService } from '../../src/prisma/prisma.service';
import { resolveTestDatabaseUrl } from './verify-test-db';

interface ChatbotCard {
  name: string;
  slug: string;
  price: string;
  stockQuantity: number;
  availableQuantity: number;
  inStock: boolean;
  thumbnailUrl: string | null;
  productUrl: string;
}

interface ChatbotResponse {
  intent: 'PRODUCT_SEARCH' | 'NEEDS_CLARIFICATION' | 'BUILD_PC_UNSUPPORTED';
  message: string;
  noResult: boolean;
  products: ChatbotCard[];
}

describe('CP-15 Chatbot Grounded Search (integration on isolated test MySQL)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let baseUrl: string;
  let previousDatabaseUrl: string | undefined;

  let vgaCatId: string;
  let ramCatId: string;
  let brandId: string;
  const createdProductIds: string[] = [];
  const createdSpecDefIds: string[] = [];

  const ask = async (message: string): Promise<{ status: number; data: ChatbotResponse }> => {
    const res = await fetch(`${baseUrl}/api/v1/chatbot/query`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ message }),
    });
    const json = (await res.json()) as { data: ChatbotResponse };
    return { status: res.status, data: json.data };
  };

  const insertProduct = async (opts: {
    sku: string;
    slug: string;
    categoryId: string;
    name: string;
    price: string;
    stock: number;
    reserved: number;
    status?: 'ACTIVE' | 'INACTIVE';
  }): Promise<string> => {
    await prisma.$executeRaw`
      INSERT INTO products (sku, slug, category_id, brand_id, name, price, status, created_at, updated_at)
      VALUES (
        ${opts.sku},
        ${opts.slug},
        CAST(CAST(${opts.categoryId} AS CHAR) AS UNSIGNED),
        CAST(CAST(${brandId} AS CHAR) AS UNSIGNED),
        ${opts.name},
        ${opts.price},
        ${opts.status ?? 'ACTIVE'},
        CURRENT_TIMESTAMP(3),
        CURRENT_TIMESTAMP(3)
      )
    `;
    const id = (
      await prisma.$queryRaw<Array<{ id: string }>>`
        SELECT CAST(id AS CHAR) AS id FROM products WHERE sku = ${opts.sku} LIMIT 1
      `
    )[0].id;
    createdProductIds.push(id);

    await prisma.$executeRaw`
      INSERT INTO inventory (product_id, stock_quantity, reserved_quantity, low_stock_threshold, created_at, updated_at)
      VALUES (
        CAST(CAST(${id} AS CHAR) AS UNSIGNED),
        ${opts.stock},
        ${opts.reserved},
        5,
        CURRENT_TIMESTAMP(3),
        CURRENT_TIMESTAMP(3)
      )
    `;
    return id;
  };

  beforeAll(async () => {
    const testDbUrl = resolveTestDatabaseUrl();
    previousDatabaseUrl = process.env.DATABASE_URL;
    process.env.DATABASE_URL = testDbUrl;
    if (!process.env.JWT_ACCESS_SECRET) {
      process.env.JWT_ACCESS_SECRET = 'cp15-integration-ephemeral-secret-32-chars!';
    }

    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.listen(0);
    baseUrl = await app.getUrl();
    prisma = app.get(PrismaService);

    vgaCatId = (
      await prisma.$queryRaw<Array<{ id: string }>>`SELECT CAST(id AS CHAR) AS id FROM categories WHERE slug = 'vga' LIMIT 1`
    )[0].id;
    ramCatId = (
      await prisma.$queryRaw<Array<{ id: string }>>`SELECT CAST(id AS CHAR) AS id FROM categories WHERE slug = 'ram' LIMIT 1`
    )[0].id;
    brandId = (
      await prisma.$queryRaw<Array<{ id: string }>>`SELECT CAST(id AS CHAR) AS id FROM brands WHERE slug = 'msi' LIMIT 1`
    )[0].id;

    // Ensure RAM filterable specs exist for memory_type & capacity_gb
    await prisma.$executeRaw`
      INSERT IGNORE INTO spec_definitions (category_id, code, label, data_type, enum_options, is_filterable, sort_order, created_at, updated_at)
      VALUES
        (CAST(CAST(${ramCatId} AS CHAR) AS UNSIGNED), 'memory_type', 'Memory Type', 'ENUM', '["DDR4","DDR5"]', 1, 1, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)),
        (CAST(CAST(${ramCatId} AS CHAR) AS UNSIGNED), 'capacity_gb', 'Capacity', 'NUMBER', NULL, 1, 2, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3))
    `;
    const ramSpecRows = await prisma.$queryRaw<Array<{ id: string; code: string }>>`
      SELECT CAST(id AS CHAR) AS id, code
      FROM spec_definitions
      WHERE category_id = CAST(CAST(${ramCatId} AS CHAR) AS UNSIGNED)
        AND code IN ('memory_type', 'capacity_gb')
    `;
    const memDefId = ramSpecRows.find((r) => r.code === 'memory_type')!.id;
    const capDefId = ramSpecRows.find((r) => r.code === 'capacity_gb')!.id;
    createdSpecDefIds.push(memDefId, capDefId);

    // Seed targeted CP-15 products
    await insertProduct({
      sku: '__CP15_VGA_UNDER5',
      slug: 'cp15-vga-under5',
      categoryId: vgaCatId,
      name: 'MSI GTX 1660 Super CP15',
      price: '4590000',
      stock: 5,
      reserved: 1,
    });
    // Exactly 5,000,000 MUST be excluded from "dưới 5 triệu"
    await insertProduct({
      sku: '__CP15_VGA_EXACT5',
      slug: 'cp15-vga-exact5',
      categoryId: vgaCatId,
      name: 'MSI Exact 5M VGA CP15',
      price: '5000000',
      stock: 5,
      reserved: 0,
    });
    // Hidden INACTIVE VGA
    await insertProduct({
      sku: '__CP15_VGA_HIDDEN',
      slug: 'cp15-vga-hidden',
      categoryId: vgaCatId,
      name: 'Hidden RTX 4060 CP15',
      price: '4000000',
      stock: 5,
      reserved: 0,
      status: 'INACTIVE',
    });
    // RTX 4060 with reserved === stock (available = 0)
    await insertProduct({
      sku: '__CP15_RTX4060_RES',
      slug: 'cp15-rtx4060-res',
      categoryId: vgaCatId,
      name: 'MSI GeForce RTX 4060 Ventus CP15',
      price: '7990000',
      stock: 2,
      reserved: 2,
    });
    // RAM DDR5 32GB
    const ramId = await insertProduct({
      sku: '__CP15_RAM_DDR5_32',
      slug: 'cp15-ram-ddr5-32',
      categoryId: ramCatId,
      name: 'Kingston DDR5 32GB CP15',
      price: '2890000',
      stock: 4,
      reserved: 1,
    });
    await prisma.$executeRaw`
      INSERT INTO product_specs (product_id, spec_definition_id, value_text, value_number, value_boolean, created_at, updated_at)
      VALUES
        (CAST(CAST(${ramId} AS CHAR) AS UNSIGNED), CAST(CAST(${memDefId} AS CHAR) AS UNSIGNED), 'DDR5', NULL, NULL, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)),
        (CAST(CAST(${ramId} AS CHAR) AS UNSIGNED), CAST(CAST(${capDefId} AS CHAR) AS UNSIGNED), NULL, 32, NULL, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3))
    `;
  });

  afterAll(async () => {
    try {
      for (const pId of createdProductIds) {
        await prisma.$executeRaw`DELETE FROM products WHERE id = CAST(CAST(${pId} AS CHAR) AS UNSIGNED)`;
      }
      for (const sdId of createdSpecDefIds) {
        await prisma.$executeRaw`DELETE FROM spec_definitions WHERE id = CAST(CAST(${sdId} AS CHAR) AS UNSIGNED)`;
      }
    } finally {
      await app?.close();
      process.env.DATABASE_URL = previousDatabaseUrl;
    }
  });

  it('answers all 5 roadmap queries accurately from live MySQL data', async () => {
    // 1. "VGA dưới 5 triệu": includes 4,590,000, EXCLUDES 5,000,000 and INACTIVE
    const q1 = await ask('VGA dưới 5 triệu');
    expect(q1.status).toBe(200);
    expect(q1.data.intent).toBe('PRODUCT_SEARCH');
    expect(q1.data.noResult).toBe(false);
    expect(q1.data.products.some((p) => p.slug === 'cp15-vga-under5')).toBe(true);
    expect(q1.data.products.some((p) => p.slug === 'cp15-vga-exact5')).toBe(false);
    expect(q1.data.products.some((p) => p.slug === 'cp15-vga-hidden')).toBe(false);
    const vgaCard = q1.data.products.find((p) => p.slug === 'cp15-vga-under5')!;
    expect(vgaCard.price).toBe('4590000');
    expect(vgaCard.stockQuantity).toBe(5);
    expect(vgaCard.availableQuantity).toBe(4);
    expect(vgaCard.inStock).toBe(true);
    expect(vgaCard.productUrl).toBe('/products/cp15-vga-under5');
    expect(vgaCard.thumbnailUrl).toBeNull();

    // 2. "RAM DDR5 32GB"
    const q2 = await ask('RAM DDR5 32GB');
    expect(q2.status).toBe(200);
    expect(q2.data.intent).toBe('PRODUCT_SEARCH');
    expect(q2.data.noResult).toBe(false);
    expect(q2.data.products.some((p) => p.slug === 'cp15-ram-ddr5-32')).toBe(true);

    // 3. "Có RTX 4060 không?" (excludes INACTIVE, reflects reserved=stock -> inStock=false)
    const q3 = await ask('Có RTX 4060 không?');
    expect(q3.status).toBe(200);
    expect(q3.data.intent).toBe('PRODUCT_SEARCH');
    const rtx = q3.data.products.find((p) => p.slug === 'cp15-rtx4060-res')!;
    expect(rtx).toBeDefined();
    expect(rtx.stockQuantity).toBe(2);
    expect(rtx.availableQuantity).toBe(0);
    expect(rtx.inStock).toBe(false);
    expect(q3.data.products.some((p) => p.slug === 'cp15-vga-hidden')).toBe(false);

    // "RTX 4060 còn hàng" excludes the fully-reserved unit
    const q3InStock = await ask('RTX 4060 còn hàng');
    expect(q3InStock.data.noResult).toBe(true);
    expect(q3InStock.data.products).toHaveLength(0);

    // 4. Non-existent product
    const q4 = await ask('Có XYZ9999ULTRA không?');
    expect(q4.status).toBe(200);
    expect(q4.data.intent).toBe('PRODUCT_SEARCH');
    expect(q4.data.noResult).toBe(true);
    expect(q4.data.products).toHaveLength(0);

    // 5. "Build PC 20 triệu"
    const q5 = await ask('Build PC 20 triệu');
    expect(q5.status).toBe(200);
    expect(q5.data.intent).toBe('BUILD_PC_UNSUPPORTED');
    expect(q5.data.noResult).toBe(false);
    expect(q5.data.products).toHaveLength(0);

    // Reversed price range, duplicate bounds, missing unit/amount, overlapping range, and conflicting bounds return NEEDS_CLARIFICATION
    for (const badMsg of [
      'VGA dưới 10 triệu dưới 5 triệu',
      'VGA trên 4 triệu trên 6 triệu',
      'VGA từ 10 đến 5 triệu',
      'VGA dưới 5',
      'VGA dưới',
      'VGA từ 5 đến',
      'VGA dưới 5 triệu dưới 4',
      'VGA trên 4 triệu trên 6 triệu dưới 5 triệu',
      'VGA từ 5 đến 10 triệu trên 20 triệu',
      'VGA trên 10 triệu dưới 5 triệu',
    ]) {
      const qBad = await ask(badMsg);
      expect(qBad.status).toBe(200);
      expect(qBad.data.intent).toBe('NEEDS_CLARIFICATION');
      expect(qBad.data.products).toHaveLength(0);
    }

    // Valid single lower + single upper bound works
    const qValidBounds = await ask('VGA trên 4 triệu dưới 5 triệu');
    expect(qValidBounds.status).toBe(200);
    expect(qValidBounds.data.intent).toBe('PRODUCT_SEARCH');
    expect(qValidBounds.data.products.some((p) => p.slug === 'cp15-vga-under5')).toBe(true);
    expect(qValidBounds.data.products.some((p) => p.slug === 'cp15-vga-exact5')).toBe(false);

    // "VGA dưới 5,5 triệu" returns products < 5,500,000 without leaking "5,5" into q
    const qDec = await ask('VGA dưới 5,5 triệu');
    expect(qDec.status).toBe(200);
    expect(qDec.data.intent).toBe('PRODUCT_SEARCH');
    expect(qDec.data.products.some((p) => p.slug === 'cp15-vga-under5')).toBe(true);
    expect(qDec.data.products.some((p) => p.slug === 'cp15-vga-exact5')).toBe(true);

    // Live DB mutation reflected immediately
    await prisma.$executeRaw`
      UPDATE products SET price = '4100000' WHERE sku = '__CP15_VGA_UNDER5'
    `;
    const qLive = await ask('VGA dưới 5 triệu');
    expect(qLive.data.products.find((p) => p.slug === 'cp15-vga-under5')?.price).toBe('4100000');
  });
});
