/** Pagination metadata returned by list endpoints (mirrors shared/contracts/api-response.contract.ts). */
export interface PaginationMeta {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

/** Standard successful API response envelope. */
export interface ApiSuccessResponse<TData> {
  success: true;
  data: TData;
  meta?: PaginationMeta;
}

/** Standard error API response envelope. */
export interface ApiErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
    details?: unknown[];
  };
  timestamp: string;
  path: string;
}

/** Service/controller return shape for paginated lists consumed by TransformResponseInterceptor. */
export interface PaginatedResult<TData> {
  data: TData;
  meta: PaginationMeta;
}
