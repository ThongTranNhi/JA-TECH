import { PrismaClient, RoleCode } from '@prisma/client';
import { GroupSeedStats, createGroupStats } from './seed-guard';

export const DEFAULT_ROLES: ReadonlyArray<{ code: RoleCode; name: string; description: string }> = [
  {
    code: RoleCode.CUSTOMER,
    name: 'Customer',
    description: 'Standard customer account for browsing and ordering',
  },
  {
    code: RoleCode.STAFF,
    name: 'Staff',
    description: 'Store staff account for catalog, inventory, and order operations',
  },
  {
    code: RoleCode.ADMIN,
    name: 'Administrator',
    description: 'Full administrative access including user roles and audit logs',
  },
];

export const DEFAULT_CATEGORIES: ReadonlyArray<{
  slug: string;
  name: string;
  description: string;
  sortOrder: number;
}> = [
  { slug: 'cpu', name: 'CPU', description: 'Vi xử lý máy tính', sortOrder: 1 },
  { slug: 'vga', name: 'VGA / GPU', description: 'Card đồ họa rời', sortOrder: 2 },
  { slug: 'mainboard', name: 'Mainboard', description: 'Bo mạch chủ', sortOrder: 3 },
  { slug: 'ram', name: 'RAM', description: 'Bộ nhớ trong', sortOrder: 4 },
  { slug: 'ssd-hdd', name: 'SSD / HDD', description: 'Ổ cứng lưu trữ', sortOrder: 5 },
  { slug: 'psu', name: 'PSU', description: 'Nguồn máy tính', sortOrder: 6 },
  { slug: 'case', name: 'Case', description: 'Vỏ máy tính', sortOrder: 7 },
  { slug: 'cooler', name: 'Tản nhiệt', description: 'Tản nhiệt khí và nước AIO', sortOrder: 8 },
  {
    slug: 'peripherals',
    name: 'Thiết bị ngoại vi',
    description: 'Bàn phím, chuột, tai nghe và phụ kiện',
    sortOrder: 9,
  },
];

export const DEFAULT_BRANDS: ReadonlyArray<{ slug: string; name: string }> = [
  { slug: 'amd', name: 'AMD' },
  { slug: 'intel', name: 'Intel' },
  { slug: 'nvidia', name: 'NVIDIA' },
  { slug: 'asus', name: 'ASUS' },
  { slug: 'msi', name: 'MSI' },
  { slug: 'gigabyte', name: 'GIGABYTE' },
  { slug: 'kingston', name: 'Kingston' },
  { slug: 'corsair', name: 'Corsair' },
  { slug: 'samsung', name: 'Samsung' },
  { slug: 'wd', name: 'Western Digital' },
  { slug: 'cooler-master', name: 'Cooler Master' },
  { slug: 'logitech', name: 'Logitech' },
];

export interface BaseSeedResult {
  roles: GroupSeedStats;
  categories: GroupSeedStats;
  brands: GroupSeedStats;
}

/** Seeds default roles, 9 hardware categories, and 12 brands idempotently. */
export async function seedBaseData(prisma: PrismaClient): Promise<BaseSeedResult> {
  const roles = createGroupStats();
  const categories = createGroupStats();
  const brands = createGroupStats();

  for (const role of DEFAULT_ROLES) {
    const existing = await prisma.role.findUnique({ where: { code: role.code } });
    if (existing) {
      await prisma.role.update({
        where: { code: role.code },
        data: { name: role.name, description: role.description },
      });
      roles.existing += 1;
    } else {
      await prisma.role.create({ data: role });
      roles.created += 1;
    }
  }

  for (const category of DEFAULT_CATEGORIES) {
    const existing = await prisma.category.findUnique({ where: { slug: category.slug } });
    if (existing) {
      categories.existing += 1;
    } else {
      await prisma.category.create({ data: category });
      categories.created += 1;
    }
  }

  for (const brand of DEFAULT_BRANDS) {
    const existing = await prisma.brand.findUnique({ where: { slug: brand.slug } });
    if (existing) {
      brands.existing += 1;
    } else {
      await prisma.brand.create({ data: brand });
      brands.created += 1;
    }
  }

  return { roles, categories, brands };
}
