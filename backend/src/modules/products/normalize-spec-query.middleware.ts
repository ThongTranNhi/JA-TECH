import { Injectable, NestMiddleware } from '@nestjs/common';
import { NextFunction, Request, Response } from 'express';

const SPEC_KEY_PATTERN = /^spec\[([a-z][a-z0-9_]*)\]$/;

/**
 * Normalizes flat `spec[code]=value` query keys into `req.query.spec` BEFORE
 * NestJS's global ValidationPipe runs with `forbidNonWhitelisted: true`.
 * Uses Object.defineProperty because Express 5 exposes `req.query` as a getter.
 */
@Injectable()
export class NormalizeSpecQueryMiddleware implements NestMiddleware {
  /** Moves flat `spec[...]` query entries into a nested `spec` object. */
  use(req: Request, _res: Response, next: NextFunction): void {
    const rawQuery = req.query as Record<string, unknown>;
    const normalized: Record<string, unknown> = {};
    let specObject: Record<string, string> | undefined;

    if (rawQuery.spec && typeof rawQuery.spec === 'object' && !Array.isArray(rawQuery.spec)) {
      specObject = { ...(rawQuery.spec as Record<string, string>) };
    }

    let movedAny = false;
    for (const [key, value] of Object.entries(rawQuery)) {
      if (key === 'spec') {
        continue;
      }
      const match = SPEC_KEY_PATTERN.exec(key);
      if (match && typeof value === 'string') {
        if (!specObject) {
          specObject = {};
        }
        specObject[match[1]] = value;
        movedAny = true;
      } else {
        normalized[key] = value;
      }
    }

    if (movedAny && specObject) {
      normalized.spec = specObject;
      Object.defineProperty(req, 'query', {
        value: normalized,
        writable: true,
        configurable: true,
        enumerable: true,
      });
    }

    next();
  }
}
