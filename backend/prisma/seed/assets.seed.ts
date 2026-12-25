import { access, mkdir } from 'node:fs/promises';
import * as path from 'node:path';
import sharp from 'sharp';
import { IMAGE_VARIANTS, WEBP_QUALITY } from '../../src/modules/uploads/uploads.constants';

export interface SeedAssetUrls {
  storageKey: string;
  urlThumb: string;
  urlMedium: string;
  urlLarge: string;
  urlBanner: string;
}

/** Ensures all four CP-07 WebP variants exist for a deterministic storageKey using Sharp. */
export async function ensurePlaceholderWebpBundle(
  uploadDir: string,
  mediaBaseUrl: string,
  storageKey: string,
  accentHex: string,
): Promise<SeedAssetUrls> {
  const resolvedRoot = path.resolve(uploadDir);
  const targetDir = path.join(resolvedRoot, storageKey);
  await mkdir(targetDir, { recursive: true });

  const rgb = parseHexRgb(accentHex);

  for (const variant of IMAGE_VARIANTS) {
    const dest = path.join(targetDir, `${variant.key}.webp`);
    try {
      await access(dest);
    } catch {
      const width = Math.min(variant.width, 640);
      const height = variant.key === 'banner' ? Math.min(variant.height, 240) : Math.min(variant.height, 480);
      await sharp({
        create: {
          width,
          height,
          channels: 3,
          background: rgb,
        },
      })
        .webp({ quality: WEBP_QUALITY })
        .toFile(dest);
    }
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
