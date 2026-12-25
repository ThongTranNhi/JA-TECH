import { validateSeedInvocation } from './seed-guard';

/**
 * Development/test seed entry point (CP-03 + CP-05 + CP-14).
 * - Default mode: seeds roles, categories, and brands only.
 * - `--catalog` mode: also seeds typed specs, 135 ACTIVE products (15/category), WebP placeholders, and sample banners.
 *
 * IMPORTANT: validateSeedInvocation() executes BEFORE dynamically importing PrismaClient
 * so missing NODE_ENV, production, or invalid flags fail immediately without loading .env,
 * connecting to any database, or writing any files.
 */
async function runSeed(): Promise<void> {
  const options = validateSeedInvocation(process.env.NODE_ENV, process.argv.slice(2));

  const [
    { PrismaClient },
    { LocalMediaStorageService },
    { R2MediaStorageService },
    { seedBaseData },
    { seedSpecDefinitions },
    { seedProducts },
    { seedBanners },
  ] = await Promise.all([
    import('@prisma/client'),
    import('../../src/modules/storage/local-media-storage.service'),
    import('../../src/modules/storage/r2-media-storage.service'),
    import('./roles-catalog.seed'),
    import('./specs.seed'),
    import('./products.seed'),
    import('./banners.seed'),
  ]);

  const uploadDir = process.env.UPLOAD_DIR ?? './storage/uploads';
  const mediaBaseUrl = process.env.MEDIA_BASE_URL ?? 'http://localhost:4000/media';

  // For --catalog, validate and instantiate the storage driver BEFORE creating PrismaClient or seeding base data.
  let storageDriver:
    | import('../../src/modules/storage/media-storage.interface').MediaStorageDriver
    | undefined;
  if (options.includeCatalog) {
    const rawDriver = (process.env.MEDIA_STORAGE_DRIVER ?? 'local').trim().toLowerCase() || 'local';
    if (rawDriver === 'local') {
      storageDriver = new LocalMediaStorageService(uploadDir);
    } else if (rawDriver === 'r2') {
      storageDriver = new R2MediaStorageService({
        endpoint: process.env.R2_ENDPOINT ?? '',
        bucket: process.env.R2_BUCKET ?? '',
        accessKeyId: process.env.R2_ACCESS_KEY_ID ?? '',
        secretAccessKey: process.env.R2_SECRET_ACCESS_KEY ?? '',
      });
    } else {
      throw new Error(`Unsupported MEDIA_STORAGE_DRIVER "${rawDriver}". Expected "local" or "r2".`);
    }
  }

  const prisma = new PrismaClient();
  try {
    const base = await seedBaseData(prisma);

    if (!options.includeCatalog) {
      const [totalRoles, totalCategories, totalBrands] = await Promise.all([
        prisma.role.count(),
        prisma.category.count(),
        prisma.brand.count(),
      ]);
      console.log(
        `Seed completed: ${totalRoles} roles, ${totalCategories} categories, ${totalBrands} brands present.`,
      );
      return;
    }

    const activeStorageDriver = storageDriver!;

    const [categories, brands] = await Promise.all([
      prisma.category.findMany({ select: { id: true, slug: true } }),
      prisma.brand.findMany({ select: { id: true, slug: true } }),
    ]);

    const categoryIdBySlug = new Map(categories.map((c) => [c.slug, c.id]));
    const brandIdBySlug = new Map(brands.map((b) => [b.slug, b.id]));

    const { stats: specStats, specDefMap } = await seedSpecDefinitions(prisma, categoryIdBySlug);
    const productStats = await seedProducts(
      prisma,
      categoryIdBySlug,
      brandIdBySlug,
      specDefMap,
      uploadDir,
      mediaBaseUrl,
      activeStorageDriver,
    );
    const bannerStats = await seedBanners(prisma, uploadDir, mediaBaseUrl, activeStorageDriver);

    console.log(
      JSON.stringify(
        {
          mode: 'catalog',
          storageDriver: activeStorageDriver.driverName,
          roles: base.roles,
          categories: base.categories,
          brands: base.brands,
          specs: specStats,
          products: productStats,
          banners: bannerStats,
        },
        null,
        2,
      ),
    );
  } finally {
    await prisma.$disconnect();
  }
}

runSeed().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
