import { BannerPosition, PrismaClient } from '@prisma/client';
import { MediaStorageDriver } from '../../src/modules/storage/media-storage.interface';
import { ensurePlaceholderWebpBundle } from './assets.seed';
import { GroupSeedStats, createGroupStats } from './seed-guard';

const SAMPLE_BANNERS: ReadonlyArray<{
  title: string;
  subtitle: string;
  storageKey: string;
  accentHex: string;
  linkUrl: string;
  position: BannerPosition;
  sortOrder: number;
}> = [
  {
    title: 'JA-TECH Hero: RTX 40 Series',
    subtitle: 'Upgrade your build with RTX 4060 / 4070 Super',
    storageKey: 'jtseed-banner-hero-1',
    accentHex: '#1d4ed8',
    linkUrl: '/products?categorySlug=vga',
    position: BannerPosition.HOME_HERO,
    sortOrder: 1,
  },
  {
    title: 'JA-TECH Hero: AMD Ryzen AM5',
    subtitle: 'Next-gen performance for gaming & creators',
    storageKey: 'jtseed-banner-hero-2',
    accentHex: '#7c3aed',
    linkUrl: '/products?categorySlug=cpu',
    position: BannerPosition.HOME_HERO,
    sortOrder: 2,
  },
  {
    title: 'JA-TECH Promo: DDR5 Memory Deals',
    subtitle: 'Fast 32GB DDR5 kits in stock now',
    storageKey: 'jtseed-banner-promo-1',
    accentHex: '#059669',
    linkUrl: '/products?categorySlug=ram',
    position: BannerPosition.HOME_PROMO,
    sortOrder: 1,
  },
];

/** Seeds sample homepage banners idempotently using stable storageKey identity inside imageUrl. */
export async function seedBanners(
  prisma: PrismaClient,
  uploadDir: string,
  mediaBaseUrl: string,
  storageDriver?: MediaStorageDriver,
): Promise<GroupSeedStats> {
  const stats = createGroupStats();

  for (const banner of SAMPLE_BANNERS) {
    const suffix = `/${banner.storageKey}/banner.webp`;
    const byStorageKey = await prisma.banner.findMany({
      where: { imageUrl: { endsWith: suffix } },
      select: { id: true, title: true, position: true, imageUrl: true },
    });

    if (byStorageKey.length === 1) {
      // Restore only missing WebP variants for seed-managed assets; never overwrite existing files or DB edits.
      await ensurePlaceholderWebpBundle(
        uploadDir,
        mediaBaseUrl,
        banner.storageKey,
        banner.accentHex,
        storageDriver,
      );
      stats.existing += 1;
      continue;
    }

    if (byStorageKey.length > 1) {
      stats.conflicts.push(
        `Banner storageKey "${banner.storageKey}" matches ${byStorageKey.length} existing records`,
      );
      continue;
    }

    const byTitlePosition = await prisma.banner.findFirst({
      where: { title: banner.title, position: banner.position },
      select: { id: true, imageUrl: true },
    });
    if (byTitlePosition) {
      stats.conflicts.push(
        `Banner "${banner.title}" (${banner.position}) already exists with a different imageUrl (${byTitlePosition.imageUrl})`,
      );
      continue;
    }

    const asset = await ensurePlaceholderWebpBundle(
      uploadDir,
      mediaBaseUrl,
      banner.storageKey,
      banner.accentHex,
      storageDriver,
    );

    await prisma.banner.create({
      data: {
        title: banner.title,
        subtitle: banner.subtitle,
        imageUrl: asset.urlBanner,
        linkUrl: banner.linkUrl,
        position: banner.position,
        sortOrder: banner.sortOrder,
        isActive: true,
        startsAt: null,
        endsAt: null,
      },
    });
    stats.created += 1;
  }

  return stats;
}
