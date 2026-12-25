import { CallHandler, ExecutionContext, HttpStatus, Injectable, NestInterceptor } from '@nestjs/common';
import { Response } from 'express';
import { Observable, map } from 'rxjs';
import { ApiSuccessResponse, PaginationMeta } from '../common/interfaces/api-response.interface';
import { serializeBigInt } from '../common/utils/serialize-bigint.util';

/** Type guard detecting a `{ data, meta }` paginated payload returned by a controller. */
function isPaginatedPayload(value: unknown): value is { data: unknown; meta: PaginationMeta } {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return false;
  }
  const record = value as Record<string, unknown>;
  if (!('data' in record) || !('meta' in record)) {
    return false;
  }
  const meta = record.meta;
  if (typeof meta !== 'object' || meta === null) {
    return false;
  }
  const m = meta as Record<string, unknown>;
  return (
    typeof m.page === 'number' &&
    typeof m.pageSize === 'number' &&
    typeof m.total === 'number' &&
    typeof m.totalPages === 'number'
  );
}

/** Wraps successful responses in the standard ApiSuccessResponse envelope and serializes BigInt values. */
@Injectable()
export class TransformResponseInterceptor implements NestInterceptor<unknown, ApiSuccessResponse<unknown> | undefined> {
  /** Intercepts controller output and normalizes it to `{ success: true, data, meta? }`, preserving empty 204 responses. */
  intercept(context: ExecutionContext, next: CallHandler): Observable<ApiSuccessResponse<unknown> | undefined> {
    return next.handle().pipe(
      map((payload: unknown): ApiSuccessResponse<unknown> | undefined => {
        const response = context.switchToHttp().getResponse<Response>();
        if (response.statusCode === HttpStatus.NO_CONTENT) {
          return undefined;
        }
        if (isPaginatedPayload(payload)) {
          return {
            success: true,
            data: serializeBigInt(payload.data),
            meta: payload.meta,
          };
        }
        return {
          success: true,
          data: serializeBigInt(payload),
        };
      }),
    );
  }
}
