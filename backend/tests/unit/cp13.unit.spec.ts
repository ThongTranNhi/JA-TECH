import { BadRequestException } from '@nestjs/common';
import {
  parseStrictBannerTimestamp,
  validateBannerLinkUrl,
  validateBannerWindow,
} from '../../src/modules/banners/banners.service';
import { parseStrictUtcDate } from '../../src/modules/reports/reports.service';

describe('CP-13 pure validation helpers', () => {
  describe('validateBannerLinkUrl', () => {
    it('accepts null, empty, internal paths, and http/https URLs', () => {
      expect(validateBannerLinkUrl(null)).toBeNull();
      expect(validateBannerLinkUrl('   ')).toBeNull();
      expect(validateBannerLinkUrl('/products?categorySlug=vga')).toBe('/products?categorySlug=vga');
      expect(validateBannerLinkUrl('https://ja-tech.example/promo')).toBe('https://ja-tech.example/promo');
      expect(validateBannerLinkUrl('http://localhost:3000/sale')).toBe('http://localhost:3000/sale');
    });

    it('rejects protocol-relative, backslash, javascript:, and malformed URLs', () => {
      expect(() => validateBannerLinkUrl('//evil.com')).toThrow(BadRequestException);
      expect(() => validateBannerLinkUrl('/\\evil.com')).toThrow(BadRequestException);
      expect(() => validateBannerLinkUrl('javascript:alert(1)')).toThrow(BadRequestException);
      expect(() => validateBannerLinkUrl('not-a-url')).toThrow(BadRequestException);
    });
  });

  describe('parseStrictBannerTimestamp', () => {
    it('accepts ISO timestamps with explicit timezone offsets', () => {
      expect(parseStrictBannerTimestamp(null, 'startsAt')).toBeNull();
      expect(parseStrictBannerTimestamp('2026-12-24T10:00:00Z', 'startsAt')?.toISOString()).toBe(
        '2026-12-24T10:00:00.000Z',
      );
      expect(
        parseStrictBannerTimestamp('2026-12-24T10:00:00+07:00', 'startsAt')?.toISOString(),
      ).toBe('2026-12-24T03:00:00.000Z');
    });

    it('rejects naive timestamps without timezone and impossible calendar dates', () => {
      expect(() => parseStrictBannerTimestamp('2026-12-24T10:00:00', 'startsAt')).toThrow(
        BadRequestException,
      );
      expect(() => parseStrictBannerTimestamp('2026-02-30T00:00:00Z', 'startsAt')).toThrow(
        BadRequestException,
      );
      expect(() => parseStrictBannerTimestamp('2026-12-24T25:00:00Z', 'startsAt')).toThrow(
        BadRequestException,
      );
    });
  });

  describe('validateBannerWindow', () => {
    it('allows unbounded or strictly ascending windows', () => {
      expect(() => validateBannerWindow(null, null)).not.toThrow();
      expect(() => validateBannerWindow(new Date('2026-12-01T00:00:00Z'), null)).not.toThrow();
      expect(() =>
        validateBannerWindow(
          new Date('2026-12-01T00:00:00Z'),
          new Date('2026-12-02T00:00:00Z'),
        ),
      ).not.toThrow();
    });

    it('rejects equal or reversed windows', () => {
      const same = new Date('2026-12-01T00:00:00Z');
      expect(() => validateBannerWindow(same, same)).toThrow(BadRequestException);
      expect(() =>
        validateBannerWindow(
          new Date('2026-12-03T00:00:00Z'),
          new Date('2026-12-02T00:00:00Z'),
        ),
      ).toThrow(BadRequestException);
    });
  });

  describe('parseStrictUtcDate', () => {
    it('parses valid YYYY-MM-DD dates as UTC midnight', () => {
      const d = parseStrictUtcDate('2026-12-24', 'from');
      expect(d.toISOString()).toBe('2026-12-24T00:00:00.000Z');
    });

    it('rejects malformed or impossible calendar dates', () => {
      expect(() => parseStrictUtcDate('2026-2-01', 'from')).toThrow(BadRequestException);
      expect(() => parseStrictUtcDate('2026-02-30', 'from')).toThrow(BadRequestException);
      expect(() => parseStrictUtcDate('2026-13-01', 'from')).toThrow(BadRequestException);
    });
  });
});
