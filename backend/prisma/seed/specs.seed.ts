import { PrismaClient, SpecDataType } from '@prisma/client';
import { GroupSeedStats, createGroupStats } from './seed-guard';

export interface SeedSpecDefinition {
  code: string;
  label: string;
  dataType: SpecDataType;
  unit?: string;
  enumOptions?: readonly string[];
  isFilterable: boolean;
  sortOrder: number;
}

export const SPEC_DEFINITIONS_BY_CATEGORY: Record<string, readonly SeedSpecDefinition[]> = {
  cpu: [
    { code: 'socket', label: 'Socket', dataType: SpecDataType.ENUM, enumOptions: ['AM5', 'AM4', 'LGA1700', 'LGA1851'], isFilterable: true, sortOrder: 1 },
    { code: 'cores', label: 'Cores', dataType: SpecDataType.NUMBER, unit: 'cores', isFilterable: true, sortOrder: 2 },
    { code: 'integrated_graphics', label: 'Integrated Graphics', dataType: SpecDataType.BOOLEAN, isFilterable: true, sortOrder: 3 },
    { code: 'series', label: 'Series', dataType: SpecDataType.TEXT, isFilterable: true, sortOrder: 4 },
  ],
  vga: [
    { code: 'vram_gb', label: 'VRAM', dataType: SpecDataType.NUMBER, unit: 'GB', isFilterable: true, sortOrder: 1 },
    { code: 'memory_type', label: 'Memory Type', dataType: SpecDataType.ENUM, enumOptions: ['GDDR6', 'GDDR6X', 'GDDR7'], isFilterable: true, sortOrder: 2 },
    { code: 'ray_tracing', label: 'Ray Tracing', dataType: SpecDataType.BOOLEAN, isFilterable: true, sortOrder: 3 },
    { code: 'chipset', label: 'GPU Chipset', dataType: SpecDataType.TEXT, isFilterable: true, sortOrder: 4 },
  ],
  mainboard: [
    { code: 'socket', label: 'Socket', dataType: SpecDataType.ENUM, enumOptions: ['AM5', 'AM4', 'LGA1700', 'LGA1851'], isFilterable: true, sortOrder: 1 },
    { code: 'form_factor', label: 'Form Factor', dataType: SpecDataType.ENUM, enumOptions: ['ATX', 'mATX', 'ITX'], isFilterable: true, sortOrder: 2 },
    { code: 'wifi_builtin', label: 'Built-in Wi-Fi', dataType: SpecDataType.BOOLEAN, isFilterable: true, sortOrder: 3 },
    { code: 'chipset', label: 'Chipset', dataType: SpecDataType.TEXT, isFilterable: true, sortOrder: 4 },
  ],
  ram: [
    { code: 'memory_type', label: 'Memory Type', dataType: SpecDataType.ENUM, enumOptions: ['DDR4', 'DDR5'], isFilterable: true, sortOrder: 1 },
    { code: 'capacity_gb', label: 'Capacity', dataType: SpecDataType.NUMBER, unit: 'GB', isFilterable: true, sortOrder: 2 },
    { code: 'rgb', label: 'RGB Lighting', dataType: SpecDataType.BOOLEAN, isFilterable: true, sortOrder: 3 },
    { code: 'bus_label', label: 'Bus Speed', dataType: SpecDataType.TEXT, isFilterable: true, sortOrder: 4 },
  ],
  'ssd-hdd': [
    { code: 'storage_type', label: 'Storage Type', dataType: SpecDataType.ENUM, enumOptions: ['NVMe', 'SATA_SSD', 'HDD'], isFilterable: true, sortOrder: 1 },
    { code: 'capacity_gb', label: 'Capacity', dataType: SpecDataType.NUMBER, unit: 'GB', isFilterable: true, sortOrder: 2 },
    { code: 'heatsink', label: 'Heatsink Included', dataType: SpecDataType.BOOLEAN, isFilterable: true, sortOrder: 3 },
    { code: 'interface_label', label: 'Interface', dataType: SpecDataType.TEXT, isFilterable: true, sortOrder: 4 },
  ],
  psu: [
    { code: 'wattage_w', label: 'Wattage', dataType: SpecDataType.NUMBER, unit: 'W', isFilterable: true, sortOrder: 1 },
    { code: 'efficiency', label: 'Efficiency', dataType: SpecDataType.ENUM, enumOptions: ['80+ Bronze', '80+ Gold', '80+ Platinum'], isFilterable: true, sortOrder: 2 },
    { code: 'modular', label: 'Full Modular', dataType: SpecDataType.BOOLEAN, isFilterable: true, sortOrder: 3 },
    { code: 'standard_label', label: 'Standard', dataType: SpecDataType.TEXT, isFilterable: true, sortOrder: 4 },
  ],
  case: [
    { code: 'form_factor', label: 'Form Factor', dataType: SpecDataType.ENUM, enumOptions: ['ATX', 'mATX', 'ITX', 'E-ATX'], isFilterable: true, sortOrder: 1 },
    { code: 'max_gpu_mm', label: 'Max GPU Length', dataType: SpecDataType.NUMBER, unit: 'mm', isFilterable: true, sortOrder: 2 },
    { code: 'tempered_glass', label: 'Tempered Glass', dataType: SpecDataType.BOOLEAN, isFilterable: true, sortOrder: 3 },
    { code: 'color_label', label: 'Color', dataType: SpecDataType.TEXT, isFilterable: true, sortOrder: 4 },
  ],
  cooler: [
    { code: 'cooler_type', label: 'Cooler Type', dataType: SpecDataType.ENUM, enumOptions: ['AIR', 'AIO_240', 'AIO_360'], isFilterable: true, sortOrder: 1 },
    { code: 'tdp_w', label: 'Rated TDP', dataType: SpecDataType.NUMBER, unit: 'W', isFilterable: true, sortOrder: 2 },
    { code: 'rgb', label: 'RGB Lighting', dataType: SpecDataType.BOOLEAN, isFilterable: true, sortOrder: 3 },
    { code: 'socket_support', label: 'Socket Support', dataType: SpecDataType.TEXT, isFilterable: true, sortOrder: 4 },
  ],
  peripherals: [
    { code: 'peripheral_type', label: 'Type', dataType: SpecDataType.ENUM, enumOptions: ['Keyboard', 'Mouse', 'Headset'], isFilterable: true, sortOrder: 1 },
    { code: 'polling_hz', label: 'Polling Rate', dataType: SpecDataType.NUMBER, unit: 'Hz', isFilterable: true, sortOrder: 2 },
    { code: 'wireless', label: 'Wireless', dataType: SpecDataType.BOOLEAN, isFilterable: true, sortOrder: 3 },
    { code: 'connection_label', label: 'Connection', dataType: SpecDataType.TEXT, isFilterable: true, sortOrder: 4 },
  ],
};

function sameEnumOptions(existing: unknown, expected: readonly string[] | undefined): boolean {
  if (!expected) {
    return existing === null || existing === undefined;
  }
  if (!Array.isArray(existing) || existing.length !== expected.length) {
    return false;
  }
  return expected.every((v, idx) => existing[idx] === v);
}

/** Seeds typed spec definitions per category and detects incompatible existing definitions. */
export async function seedSpecDefinitions(
  prisma: PrismaClient,
  categoryIdBySlug: Map<string, bigint>,
): Promise<{ stats: GroupSeedStats; specDefMap: Map<string, bigint> }> {
  const stats = createGroupStats();
  const specDefMap = new Map<string, bigint>();

  for (const [categorySlug, defs] of Object.entries(SPEC_DEFINITIONS_BY_CATEGORY)) {
    const categoryId = categoryIdBySlug.get(categorySlug);
    if (!categoryId) {
      stats.conflicts.push(`Missing category "${categorySlug}" for spec definitions`);
      continue;
    }

    for (const def of defs) {
      const existing = await prisma.specDefinition.findUnique({
        where: { categoryId_code: { categoryId, code: def.code } },
      });

      const key = `${categorySlug}:${def.code}`;
      if (existing) {
        const compatible =
          existing.dataType === def.dataType &&
          (existing.unit ?? null) === (def.unit ?? null) &&
          sameEnumOptions(existing.enumOptions, def.enumOptions);
        if (!compatible) {
          stats.conflicts.push(
            `Spec definition "${key}" exists with incompatible dataType/unit/enumOptions`,
          );
          continue;
        }
        stats.existing += 1;
        specDefMap.set(key, existing.id);
      } else {
        const created = await prisma.specDefinition.create({
          data: {
            categoryId,
            code: def.code,
            label: def.label,
            dataType: def.dataType,
            unit: def.unit ?? null,
            enumOptions: def.enumOptions ? [...def.enumOptions] : undefined,
            isFilterable: def.isFilterable,
            sortOrder: def.sortOrder,
          },
        });
        stats.created += 1;
        specDefMap.set(key, created.id);
      }
    }
  }

  return { stats, specDefMap };
}
