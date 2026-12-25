import { PrismaClient, ProductStatus } from '@prisma/client';
import { MediaStorageDriver } from '../../src/modules/storage/media-storage.interface';
import { ensurePlaceholderWebpBundle } from './assets.seed';
import { GroupSeedStats, createGroupStats } from './seed-guard';
import { SPEC_DEFINITIONS_BY_CATEGORY } from './specs.seed';

export interface SeedSpecValue {
  code: string;
  valueText?: string;
  valueNumber?: string;
  valueBoolean?: boolean;
}

export interface SeedProductBlueprint {
  sku: string;
  slug: string;
  categorySlug: string;
  brandSlug: string;
  name: string;
  shortSpecs: string;
  price: string;
  originalPrice: string | null;
  isFeatured: boolean;
  stockQuantity: number;
  reservedQuantity: number;
  storageKey: string;
  accentHex: string;
  specs: SeedSpecValue[];
}

const CATEGORY_COLORS: Record<string, string> = {
  cpu: '#2563eb',
  vga: '#16a34a',
  mainboard: '#7c3aed',
  ram: '#d97706',
  'ssd-hdd': '#0891b2',
  psu: '#475569',
  case: '#334155',
  cooler: '#0284c7',
  peripherals: '#e11d48',
};

function stockProfile(idx: number): { stockQuantity: number; reservedQuantity: number } {
  // 0..9: in stock, 10..11: out of stock, 12..13: fully reserved (available=0), 14: partially reserved (available=3)
  if (idx <= 9) {
    return { stockQuantity: 10 + idx * 2, reservedQuantity: idx % 3 };
  }
  if (idx <= 11) {
    return { stockQuantity: 0, reservedQuantity: 0 };
  }
  if (idx <= 13) {
    return { stockQuantity: 2, reservedQuantity: 2 };
  }
  return { stockQuantity: 5, reservedQuantity: 2 };
}

function makeSku(cat: string, idx: number): string {
  return `JTSEED-${cat.toUpperCase().replace(/[^A-Z0-9]/g, '')}-${String(idx + 1).padStart(2, '0')}`;
}

function makeSlug(cat: string, idx: number): string {
  return `jtseed-${cat}-${String(idx + 1).padStart(2, '0')}`;
}

/** Deterministic catalog of 135 ACTIVE PC hardware products (15 per category across 9 categories). */
export function buildSeedProducts(): SeedProductBlueprint[] {
  const products: SeedProductBlueprint[] = [];

  // 1. CPU (15)
  const cpus: Array<[string, string, string, string, number, boolean, string]> = [
    ['amd', 'AMD Ryzen 5 7500F', '4290000', 'AM5', 6, false, 'Ryzen 5'],
    ['amd', 'AMD Ryzen 5 7600', '5290000', 'AM5', 6, true, 'Ryzen 5'],
    ['amd', 'AMD Ryzen 5 7600X', '5990000', 'AM5', 6, true, 'Ryzen 5'],
    ['amd', 'AMD Ryzen 7 7700', '8290000', 'AM5', 8, true, 'Ryzen 7'],
    ['amd', 'AMD Ryzen 7 7800X3D', '11490000', 'AM5', 8, true, 'Ryzen 7'],
    ['amd', 'AMD Ryzen 9 7900X', '11990000', 'AM5', 12, true, 'Ryzen 9'],
    ['amd', 'AMD Ryzen 5 5600', '3190000', 'AM4', 6, false, 'Ryzen 5'],
    ['amd', 'AMD Ryzen 7 5700X', '4690000', 'AM4', 8, false, 'Ryzen 7'],
    ['intel', 'Intel Core i3-12100F', '2190000', 'LGA1700', 4, false, 'Core i3'],
    ['intel', 'Intel Core i5-12400F', '3190000', 'LGA1700', 6, false, 'Core i5'],
    ['intel', 'Intel Core i5-13400F', '4990000', 'LGA1700', 10, false, 'Core i5'],
    ['intel', 'Intel Core i5-14600KF', '7890000', 'LGA1700', 14, false, 'Core i5'],
    ['intel', 'Intel Core i7-14700K', '10990000', 'LGA1700', 20, true, 'Core i7'],
    ['intel', 'Intel Core Ultra 5 245K', '8290000', 'LGA1851', 14, true, 'Core Ultra 5'],
    ['intel', 'Intel Core Ultra 7 265K', '11490000', 'LGA1851', 20, true, 'Core Ultra 7'],
  ];
  cpus.forEach(([brand, name, price, socket, cores, igpu, series], i) => {
    const slug = makeSlug('cpu', i);
    products.push({
      sku: makeSku('cpu', i),
      slug,
      categorySlug: 'cpu',
      brandSlug: brand,
      name,
      shortSpecs: `${socket} • ${cores} cores • ${series}`,
      price,
      originalPrice: i < 3 ? (BigInt(price) + 400000n).toString() : null,
      isFeatured: i < 2,
      ...stockProfile(i),
      storageKey: slug,
      accentHex: CATEGORY_COLORS.cpu,
      specs: [
        { code: 'socket', valueText: socket },
        { code: 'cores', valueNumber: String(cores) },
        { code: 'integrated_graphics', valueBoolean: igpu },
        { code: 'series', valueText: series },
      ],
    });
  });

  // 2. VGA (15) — includes budget < 5M and RTX 4060 for CP-15 chatbot tests
  const vgas: Array<[string, string, string, number, string, boolean, string]> = [
    ['msi', 'MSI GeForce GTX 1650 D6 Ventus XS 4GB', '3690000', 4, 'GDDR6', false, 'GTX 1650'],
    ['gigabyte', 'GIGABYTE GeForce GTX 1660 Super 6GB', '4590000', 6, 'GDDR6', false, 'GTX 1660 Super'],
    ['asus', 'ASUS Dual Radeon RX 6600 8GB', '4890000', 8, 'GDDR6', true, 'RX 6600'],
    ['asus', 'ASUS Dual GeForce RTX 3050 6GB', '4790000', 6, 'GDDR6', true, 'RTX 3050'],
    ['msi', 'MSI GeForce RTX 4060 Ventus 2X 8GB', '7990000', 8, 'GDDR6', true, 'RTX 4060'],
    ['gigabyte', 'GIGABYTE GeForce RTX 4060 Eagle 8GB', '8490000', 8, 'GDDR6', true, 'RTX 4060'],
    ['nvidia', 'NVIDIA GeForce RTX 4060 Ti Founders 8GB', '10990000', 8, 'GDDR6', true, 'RTX 4060 Ti'],
    ['asus', 'ASUS TUF GeForce RTX 4070 Super 12GB', '17990000', 12, 'GDDR6X', true, 'RTX 4070 Super'],
    ['msi', 'MSI Gaming X Slim RTX 4070 Ti Super 16GB', '23990000', 16, 'GDDR6X', true, 'RTX 4070 Ti Super'],
    ['gigabyte', 'GIGABYTE Windforce RTX 4080 Super 16GB', '28990000', 16, 'GDDR6X', true, 'RTX 4080 Super'],
    ['asus', 'ASUS ROG Strix RTX 4090 24GB', '45990000', 24, 'GDDR6X', true, 'RTX 4090'],
    ['msi', 'MSI Radeon RX 7600 Mech 2X 8GB', '6990000', 8, 'GDDR6', true, 'RX 7600'],
    ['gigabyte', 'GIGABYTE Radeon RX 7700 XT 12GB', '11990000', 12, 'GDDR6', true, 'RX 7700 XT'],
    ['asus', 'ASUS TUF Radeon RX 7800 XT 16GB', '14990000', 16, 'GDDR6', true, 'RX 7800 XT'],
    ['nvidia', 'NVIDIA GeForce RTX 5070 12GB', '18990000', 12, 'GDDR7', true, 'RTX 5070'],
  ];
  vgas.forEach(([brand, name, price, vram, memType, rt, chipset], i) => {
    const slug = makeSlug('vga', i);
    products.push({
      sku: makeSku('vga', i),
      slug,
      categorySlug: 'vga',
      brandSlug: brand,
      name,
      shortSpecs: `${vram}GB ${memType} • ${chipset}`,
      price,
      originalPrice: i === 4 ? '8690000' : null,
      isFeatured: i === 4 || i === 7,
      ...stockProfile(i),
      storageKey: slug,
      accentHex: CATEGORY_COLORS.vga,
      specs: [
        { code: 'vram_gb', valueNumber: String(vram) },
        { code: 'memory_type', valueText: memType },
        { code: 'ray_tracing', valueBoolean: rt },
        { code: 'chipset', valueText: chipset },
      ],
    });
  });

  // 3. Mainboard (15)
  const moboSockets = ['AM5', 'AM4', 'LGA1700', 'LGA1851'];
  const moboForms = ['ATX', 'mATX', 'ITX'];
  const moboBrands = ['asus', 'msi', 'gigabyte'];
  for (let i = 0; i < 15; i++) {
    const socket = moboSockets[i % moboSockets.length];
    const form = moboForms[i % moboForms.length];
    const brand = moboBrands[i % moboBrands.length];
    const chipset =
      socket === 'AM5' ? (i % 2 === 0 ? 'B650' : 'X670E') : socket === 'AM4' ? 'B550' : socket === 'LGA1700' ? 'B760' : 'Z890';
    const price = String(2490000 + i * 450000);
    const slug = makeSlug('mainboard', i);
    products.push({
      sku: makeSku('mainboard', i),
      slug,
      categorySlug: 'mainboard',
      brandSlug: brand,
      name: `${brand.toUpperCase()} ${chipset} ${form} Pro ${i + 1}`,
      shortSpecs: `${socket} • ${form} • ${chipset}`,
      price,
      originalPrice: null,
      isFeatured: i === 0,
      ...stockProfile(i),
      storageKey: slug,
      accentHex: CATEGORY_COLORS.mainboard,
      specs: [
        { code: 'socket', valueText: socket },
        { code: 'form_factor', valueText: form },
        { code: 'wifi_builtin', valueBoolean: i % 2 === 0 },
        { code: 'chipset', valueText: chipset },
      ],
    });
  }

  // 4. RAM (15) — includes DDR5 32GB for CP-15 chatbot tests
  const ramBrands = ['kingston', 'corsair', 'kingston'];
  for (let i = 0; i < 15; i++) {
    const memType = i < 9 ? 'DDR5' : 'DDR4';
    const cap = i % 3 === 0 ? 32 : i % 3 === 1 ? 16 : 64;
    const bus = memType === 'DDR5' ? '6000MHz' : '3200MHz';
    const brand = ramBrands[i % ramBrands.length];
    const price = String(memType === 'DDR5' ? cap * 95000 : cap * 55000);
    const slug = makeSlug('ram', i);
    products.push({
      sku: makeSku('ram', i),
      slug,
      categorySlug: 'ram',
      brandSlug: brand,
      name: `${brand === 'kingston' ? 'Kingston Fury Beast' : 'Corsair Vengeance'} ${memType} ${cap}GB ${bus} #${i + 1}`,
      shortSpecs: `${cap}GB ${memType} • ${bus}`,
      price,
      originalPrice: null,
      isFeatured: i === 0,
      ...stockProfile(i),
      storageKey: slug,
      accentHex: CATEGORY_COLORS.ram,
      specs: [
        { code: 'memory_type', valueText: memType },
        { code: 'capacity_gb', valueNumber: String(cap) },
        { code: 'rgb', valueBoolean: i % 2 === 0 },
        { code: 'bus_label', valueText: bus },
      ],
    });
  }

  // 5. SSD / HDD (15)
  const storageTypes = ['NVMe', 'SATA_SSD', 'HDD'];
  const storageBrands = ['samsung', 'wd', 'kingston'];
  for (let i = 0; i < 15; i++) {
    const sType = storageTypes[i % storageTypes.length];
    const cap = i % 3 === 0 ? 1000 : i % 3 === 1 ? 500 : 2000;
    const brand = storageBrands[i % storageBrands.length];
    const price = String(sType === 'NVMe' ? 1490000 + i * 180000 : 990000 + i * 120000);
    const slug = makeSlug('ssd-hdd', i);
    products.push({
      sku: makeSku('ssd-hdd', i),
      slug,
      categorySlug: 'ssd-hdd',
      brandSlug: brand,
      name: `${brand.toUpperCase()} ${sType} ${cap}GB Drive #${i + 1}`,
      shortSpecs: `${sType} • ${cap}GB`,
      price,
      originalPrice: null,
      isFeatured: i === 0,
      ...stockProfile(i),
      storageKey: slug,
      accentHex: CATEGORY_COLORS['ssd-hdd'],
      specs: [
        { code: 'storage_type', valueText: sType },
        { code: 'capacity_gb', valueNumber: String(cap) },
        { code: 'heatsink', valueBoolean: sType === 'NVMe' && i % 2 === 0 },
        { code: 'interface_label', valueText: sType === 'NVMe' ? 'PCIe 4.0 x4' : 'SATA III' },
      ],
    });
  }

  // 6. PSU (15)
  const psuWatts = [550, 650, 750, 850, 1000];
  const psuEffs = ['80+ Bronze', '80+ Gold', '80+ Platinum'];
  const psuBrands = ['corsair', 'cooler-master', 'msi'];
  for (let i = 0; i < 15; i++) {
    const watt = psuWatts[i % psuWatts.length];
    const eff = psuEffs[i % psuEffs.length];
    const brand = psuBrands[i % psuBrands.length];
    const slug = makeSlug('psu', i);
    products.push({
      sku: makeSku('psu', i),
      slug,
      categorySlug: 'psu',
      brandSlug: brand,
      name: `${brand.toUpperCase()} ${watt}W ${eff} PSU #${i + 1}`,
      shortSpecs: `${watt}W • ${eff}`,
      price: String(1190000 + i * 250000),
      originalPrice: null,
      isFeatured: i === 2,
      ...stockProfile(i),
      storageKey: slug,
      accentHex: CATEGORY_COLORS.psu,
      specs: [
        { code: 'wattage_w', valueNumber: String(watt) },
        { code: 'efficiency', valueText: eff },
        { code: 'modular', valueBoolean: eff !== '80+ Bronze' },
        { code: 'standard_label', valueText: watt >= 750 ? 'ATX 3.0' : 'ATX 2.4' },
      ],
    });
  }

  // 7. Case (15)
  const caseForms = ['ATX', 'mATX', 'ITX', 'E-ATX'];
  const caseBrands = ['corsair', 'cooler-master', 'msi'];
  for (let i = 0; i < 15; i++) {
    const form = caseForms[i % caseForms.length];
    const brand = caseBrands[i % caseBrands.length];
    const maxGpu = 300 + (i % 5) * 25;
    const slug = makeSlug('case', i);
    products.push({
      sku: makeSku('case', i),
      slug,
      categorySlug: 'case',
      brandSlug: brand,
      name: `${brand.toUpperCase()} Airflow ${form} Case #${i + 1}`,
      shortSpecs: `${form} • Max GPU ${maxGpu}mm`,
      price: String(990000 + i * 190000),
      originalPrice: null,
      isFeatured: i === 0,
      ...stockProfile(i),
      storageKey: slug,
      accentHex: CATEGORY_COLORS.case,
      specs: [
        { code: 'form_factor', valueText: form },
        { code: 'max_gpu_mm', valueNumber: String(maxGpu) },
        { code: 'tempered_glass', valueBoolean: i % 3 !== 2 },
        { code: 'color_label', valueText: i % 2 === 0 ? 'Black' : 'White' },
      ],
    });
  }

  // 8. Cooler (15)
  const coolerTypes = ['AIR', 'AIO_240', 'AIO_360'];
  const coolerBrands = ['cooler-master', 'corsair', 'asus'];
  for (let i = 0; i < 15; i++) {
    const cType = coolerTypes[i % coolerTypes.length];
    const tdp = cType === 'AIR' ? 180 : cType === 'AIO_240' ? 240 : 300;
    const brand = coolerBrands[i % coolerBrands.length];
    const slug = makeSlug('cooler', i);
    products.push({
      sku: makeSku('cooler', i),
      slug,
      categorySlug: 'cooler',
      brandSlug: brand,
      name: `${brand.toUpperCase()} ${cType} Cooler #${i + 1}`,
      shortSpecs: `${cType} • ${tdp}W TDP`,
      price: String(cType === 'AIR' ? 690000 + i * 50000 : 1990000 + i * 150000),
      originalPrice: null,
      isFeatured: i === 1,
      ...stockProfile(i),
      storageKey: slug,
      accentHex: CATEGORY_COLORS.cooler,
      specs: [
        { code: 'cooler_type', valueText: cType },
        { code: 'tdp_w', valueNumber: String(tdp) },
        { code: 'rgb', valueBoolean: i % 2 === 0 },
        { code: 'socket_support', valueText: 'AM5 / AM4 / LGA1700' },
      ],
    });
  }

  // 9. Peripherals (15)
  const pTypes = ['Keyboard', 'Mouse', 'Headset'];
  const pBrands = ['logitech', 'corsair', 'asus'];
  for (let i = 0; i < 15; i++) {
    const pType = pTypes[i % pTypes.length];
    const brand = pBrands[i % pBrands.length];
    const polling = pType === 'Mouse' ? 4000 : 1000;
    const slug = makeSlug('peripherals', i);
    products.push({
      sku: makeSku('peripherals', i),
      slug,
      categorySlug: 'peripherals',
      brandSlug: brand,
      name: `${brand.toUpperCase()} Pro ${pType} #${i + 1}`,
      shortSpecs: `${pType} • ${polling}Hz`,
      price: String(590000 + i * 140000),
      originalPrice: null,
      isFeatured: i === 0,
      ...stockProfile(i),
      storageKey: slug,
      accentHex: CATEGORY_COLORS.peripherals,
      specs: [
        { code: 'peripheral_type', valueText: pType },
        { code: 'polling_hz', valueNumber: String(polling) },
        { code: 'wireless', valueBoolean: i % 2 === 0 },
        { code: 'connection_label', valueText: i % 2 === 0 ? '2.4GHz / USB-C' : 'USB Wired' },
      ],
    });
  }

  return products;
}

/** Seeds 135 deterministic products idempotently with WebP bundles, specs, and inventory. */
export async function seedProducts(
  prisma: PrismaClient,
  categoryIdBySlug: Map<string, bigint>,
  brandIdBySlug: Map<string, bigint>,
  specDefMap: Map<string, bigint>,
  uploadDir: string,
  mediaBaseUrl: string,
  storageDriver?: MediaStorageDriver,
): Promise<GroupSeedStats> {
  const stats = createGroupStats();
  const blueprints = buildSeedProducts();

  for (const bp of blueprints) {
    const categoryId = categoryIdBySlug.get(bp.categorySlug);
    const brandId = brandIdBySlug.get(bp.brandSlug);
    if (!categoryId || !brandId) {
      stats.conflicts.push(`Product ${bp.sku}: missing category (${bp.categorySlug}) or brand (${bp.brandSlug})`);
      continue;
    }

    const bySku = await prisma.product.findUnique({ where: { sku: bp.sku } });
    const bySlug = await prisma.product.findUnique({ where: { slug: bp.slug } });

    if (bySku || bySlug) {
      if (bySku && bySlug && bySku.id === bySlug.id) {
        // Restore only missing WebP variants if the product still references the seed-managed storageKey.
        const seedImageRef = await prisma.productImage.findFirst({
          where: { productId: bySku.id, storageKey: bp.storageKey },
          select: { id: true },
        });
        if (seedImageRef) {
          await ensurePlaceholderWebpBundle(
            uploadDir,
            mediaBaseUrl,
            bp.storageKey,
            bp.accentHex,
            storageDriver,
          );
        }
        stats.existing += 1;
      } else {
        stats.conflicts.push(
          `Product ${bp.sku}/${bp.slug}: SKU/slug collision with existing record`,
        );
      }
      continue;
    }

    // Verify all spec definitions for this product exist and match compatible metadata
    const expectedDefs = SPEC_DEFINITIONS_BY_CATEGORY[bp.categorySlug] ?? [];
    const resolvedSpecs: Array<{ specDefinitionId: bigint; valueText: string | null; valueNumber: string | null; valueBoolean: boolean | null }> = [];
    let specConflict = false;

    for (const sv of bp.specs) {
      const defMeta = expectedDefs.find((d) => d.code === sv.code);
      const specDefId = specDefMap.get(`${bp.categorySlug}:${sv.code}`);
      if (!defMeta || !specDefId) {
        stats.conflicts.push(`Product ${bp.sku}: missing/incompatible spec definition ${bp.categorySlug}:${sv.code}`);
        specConflict = true;
        break;
      }
      resolvedSpecs.push({
        specDefinitionId: specDefId,
        valueText: sv.valueText ?? null,
        valueNumber: sv.valueNumber ?? null,
        valueBoolean: sv.valueBoolean ?? null,
      });
    }
    if (specConflict) {
      continue;
    }

    const asset = await ensurePlaceholderWebpBundle(
      uploadDir,
      mediaBaseUrl,
      bp.storageKey,
      bp.accentHex,
      storageDriver,
    );

    await prisma.$transaction(async (tx) => {
      const product = await tx.product.create({
        data: {
          sku: bp.sku,
          slug: bp.slug,
          categoryId,
          brandId,
          name: bp.name,
          shortSpecs: bp.shortSpecs,
          description: `${bp.name} — seeded MVP catalog item (${bp.shortSpecs}).`,
          price: bp.price,
          originalPrice: bp.originalPrice,
          status: ProductStatus.ACTIVE,
          isFeatured: bp.isFeatured,
        },
      });

      await tx.productImage.create({
        data: {
          productId: product.id,
          storageKey: asset.storageKey,
          urlThumb: asset.urlThumb,
          urlMedium: asset.urlMedium,
          urlLarge: asset.urlLarge,
          altText: bp.name,
          isPrimary: true,
          sortOrder: 0,
        },
      });

      for (const spec of resolvedSpecs) {
        await tx.productSpec.create({
          data: {
            productId: product.id,
            specDefinitionId: spec.specDefinitionId,
            valueText: spec.valueText,
            valueNumber: spec.valueNumber,
            valueBoolean: spec.valueBoolean,
          },
        });
      }

      await tx.inventory.create({
        data: {
          productId: product.id,
          stockQuantity: bp.stockQuantity,
          reservedQuantity: bp.reservedQuantity,
          lowStockThreshold: 5,
        },
      });
    });

    stats.created += 1;
  }

  return stats;
}
