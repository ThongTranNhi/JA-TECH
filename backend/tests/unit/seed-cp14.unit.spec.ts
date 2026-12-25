import { SpecDataType } from '@prisma/client';
import { spawnSync } from 'node:child_process';
import * as path from 'node:path';
import { buildSeedProducts } from '../../prisma/seed/products.seed';
import { validateSeedInvocation } from '../../prisma/seed/seed-guard';
import { SPEC_DEFINITIONS_BY_CATEGORY } from '../../prisma/seed/specs.seed';

describe('CP-14 Seed guards and catalog blueprint integrity', () => {
  describe('validateSeedInvocation', () => {
    it('allows development and test with no args or --catalog', () => {
      expect(validateSeedInvocation('development', [])).toEqual({
        nodeEnv: 'development',
        includeCatalog: false,
      });
      expect(validateSeedInvocation('test', ['--catalog'])).toEqual({
        nodeEnv: 'test',
        includeCatalog: true,
      });
    });

    it('rejects missing NODE_ENV, production, and unsupported flags', () => {
      expect(() => validateSeedInvocation(undefined, [])).toThrow();
      expect(() => validateSeedInvocation('', ['--catalog'])).toThrow();
      expect(() => validateSeedInvocation('production', [])).toThrow();
      expect(() => validateSeedInvocation('production', ['--catalog'])).toThrow();
      expect(() => validateSeedInvocation('development', ['--unknown'])).toThrow();
    });
  });

  describe('buildSeedProducts', () => {
    const products = buildSeedProducts();

    it('contains exactly 135 products with 15 per each of the 9 categories', () => {
      expect(products).toHaveLength(135);
      const counts = new Map<string, number>();
      for (const p of products) {
        counts.set(p.categorySlug, (counts.get(p.categorySlug) ?? 0) + 1);
      }
      expect(counts.size).toBe(9);
      for (const slug of [
        'cpu',
        'vga',
        'mainboard',
        'ram',
        'ssd-hdd',
        'psu',
        'case',
        'cooler',
        'peripherals',
      ]) {
        expect(counts.get(slug)).toBe(15);
      }
    });

    it('has unique SKUs, slugs, and storageKeys with valid stock invariants', () => {
      const skus = new Set<string>();
      const slugs = new Set<string>();
      const keys = new Set<string>();
      let inStockCount = 0;
      let outOfStockCount = 0;
      let reservedZeroCount = 0;

      for (const p of products) {
        expect(skus.has(p.sku)).toBe(false);
        expect(slugs.has(p.slug)).toBe(false);
        expect(keys.has(p.storageKey)).toBe(false);
        skus.add(p.sku);
        slugs.add(p.slug);
        keys.add(p.storageKey);

        expect(p.reservedQuantity).toBeGreaterThanOrEqual(0);
        expect(p.reservedQuantity).toBeLessThanOrEqual(p.stockQuantity);
        const available = p.stockQuantity - p.reservedQuantity;
        if (p.stockQuantity === 0) outOfStockCount += 1;
        else if (available === 0) reservedZeroCount += 1;
        else inStockCount += 1;
      }

      expect(inStockCount).toBeGreaterThan(0);
      expect(outOfStockCount).toBeGreaterThan(0);
      expect(reservedZeroCount).toBeGreaterThan(0);
    });

    it('uses only valid typed spec columns and declared ENUM values', () => {
      const seenTypes = new Set<SpecDataType>();
      for (const p of products) {
        const defs = SPEC_DEFINITIONS_BY_CATEGORY[p.categorySlug];
        for (const s of p.specs) {
          const def = defs.find((d) => d.code === s.code);
          expect(def).toBeDefined();
          seenTypes.add(def!.dataType);

          if (def!.dataType === SpecDataType.ENUM) {
            expect(typeof s.valueText).toBe('string');
            expect(def!.enumOptions).toContain(s.valueText);
            expect(s.valueNumber).toBeUndefined();
            expect(s.valueBoolean).toBeUndefined();
          } else if (def!.dataType === SpecDataType.TEXT) {
            expect(typeof s.valueText).toBe('string');
            expect(s.valueNumber).toBeUndefined();
            expect(s.valueBoolean).toBeUndefined();
          } else if (def!.dataType === SpecDataType.NUMBER) {
            expect(typeof s.valueNumber).toBe('string');
            expect(s.valueText).toBeUndefined();
            expect(s.valueBoolean).toBeUndefined();
          } else if (def!.dataType === SpecDataType.BOOLEAN) {
            expect(typeof s.valueBoolean).toBe('boolean');
            expect(s.valueText).toBeUndefined();
            expect(s.valueNumber).toBeUndefined();
          }
        }
      }
      expect(seenTypes.size).toBe(4);
    });
  });

  describe('seed CLI storage driver guard (before PrismaClient)', () => {
    const seedEntry = path.resolve(__dirname, '../../prisma/seed/seed.ts');
    const tsNodeBin = path.resolve(__dirname, '../../node_modules/.bin/ts-node');

    const runSeedCli = (args: string[], extraEnv: Record<string, string>) =>
      spawnSync(tsNodeBin, [seedEntry, ...args], {
        cwd: path.resolve(__dirname, '../..'),
        env: {
          ...process.env,
          NODE_ENV: 'test',
          DATABASE_URL: 'mysql://invalid:invalid@127.0.0.1:1/never_connected',
          ...extraEnv,
        },
        encoding: 'utf8',
        shell: process.platform === 'win32',
      });

    it('fails fast before PrismaClient when --catalog uses r2 with missing secret', () => {
      const res = runSeedCli(['--catalog'], {
        MEDIA_STORAGE_DRIVER: 'r2',
        R2_ENDPOINT: 'https://account-id.r2.cloudflarestorage.com',
        R2_BUCKET: 'ja-tech-staging-media',
        R2_ACCESS_KEY_ID: 'fake-ak',
        R2_SECRET_ACCESS_KEY: '',
      });
      expect(res.status).not.toBe(0);
      expect(`${res.stdout}\n${res.stderr}`).toContain('R2_SECRET_ACCESS_KEY');
    });

    it('fails fast before PrismaClient when --catalog uses an unsupported driver', () => {
      const res = runSeedCli(['--catalog'], {
        MEDIA_STORAGE_DRIVER: 'invalid-driver',
      });
      expect(res.status).not.toBe(0);
      expect(`${res.stdout}\n${res.stderr}`).toContain('Unsupported MEDIA_STORAGE_DRIVER');
    });
  });
});
