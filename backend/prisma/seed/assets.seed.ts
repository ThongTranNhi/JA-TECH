import sharp from 'sharp';
import { LocalMediaStorageService } from '../../src/modules/storage/local-media-storage.service';
import { MediaStorageDriver, buildMediaObjectKey } from '../../src/modules/storage/media-storage.interface';
import { IMAGE_VARIANTS, WEBP_QUALITY } from '../../src/modules/uploads/uploads.constants';

export interface SeedAssetUrls {
  storageKey: string;
  urlThumb: string;
  urlMedium: string;
  urlLarge: string;
  urlBanner: string;
}

/**
 * Ensures all four CP-07 WebP variants exist for a deterministic storageKey using Sharp.
 * Restores only missing objects and never overwrites existing assets.
 */
export async function ensurePlaceholderWebpBundle(
  uploadDir: string,
  mediaBaseUrl: string,
  storageKey: string,
  accentHex: string,
  storageDriver?: MediaStorageDriver,
): Promise<SeedAssetUrls> {
  const driver = storageDriver ?? new LocalMediaStorageService(uploadDir);
  const rgb = parseHexRgb(accentHex);

  for (const variant of IMAGE_VARIANTS) {
    const objectKey = buildMediaObjectKey(storageKey, variant.key);
    const exists = await driver.exists(objectKey);
    if (exists) {
      continue;
    }
    const width = Math.min(variant.width, 640);
    const height = variant.key === 'banner' ? Math.min(variant.height, 240) : Math.min(variant.height, 480);
    const buffer = await sharp({
      create: {
        width,
        height,
        channels: 3,
        background: rgb,
      },
    })
      .webp({ quality: WEBP_QUALITY })
      .toBuffer();

    await driver.putObject(objectKey, buffer, 'image/webp');
  }

  const base = mediaBaseUrl.replace(/\/+$/, '');
  return {
    storageKey,
    urlThumb: `${base}/${storageKey}/thumb.webp`,
    urlMedium: `${base}/${storageKey}/medium.webp`,
    urlLarge: `${base}/${storageKey}/large.webp`,
    urlBanner: `${base}/${storageKey}/banner.webp`,
  };
}

function parseHexRgb(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace('#', '');
  return {
    r: Number.parseInt(clean.slice(0, 2), 16),
    g: Number.parseInt(clean.slice(2, 4), 16),
    b: Number.parseInt(clean.slice(4, 6), 16),
  };
}
