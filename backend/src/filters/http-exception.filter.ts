import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus, Logger } from '@nestjs/common';
import { Request, Response } from 'express';
import { ApiErrorResponse } from '../common/interfaces/api-response.interface';

const STATUS_ERROR_CODES: Readonly<Record<number, string>> = {
  [HttpStatus.BAD_REQUEST]: 'BAD_REQUEST',
  [HttpStatus.UNAUTHORIZED]: 'UNAUTHORIZED',
  [HttpStatus.FORBIDDEN]: 'FORBIDDEN',
  [HttpStatus.NOT_FOUND]: 'NOT_FOUND',
  [HttpStatus.METHOD_NOT_ALLOWED]: 'METHOD_NOT_ALLOWED',
  [HttpStatus.CONFLICT]: 'CONFLICT',
  [HttpStatus.UNPROCESSABLE_ENTITY]: 'UNPROCESSABLE_ENTITY',
  [HttpStatus.TOO_MANY_REQUESTS]: 'TOO_MANY_REQUESTS',
  [HttpStatus.INTERNAL_SERVER_ERROR]: 'INTERNAL_SERVER_ERROR',
};

/** Maps an HTTP status code to a stable UPPER_SNAKE_CASE error code. */
function codeForStatus(status: number): string {
  return STATUS_ERROR_CODES[status] ?? 'HTTP_ERROR';
}

/** Global exception filter enforcing the standard ApiErrorResponse envelope without leaking internal details. */
@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  /** Handles both HttpException and unexpected errors consistently. */
  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let code = 'INTERNAL_SERVER_ERROR';
    let message = 'Internal server error';
    let details: unknown[] | undefined;

    const pathname = request.path || request.url.split('?')[0] || '/';
    const routePattern =
      typeof request.route === 'object' && request.route !== null && typeof (request.route as { path?: unknown }).path === 'string'
        ? (request.route as { path: string }).path
        : pathname;
    const safeLogRoute = routePattern.slice(0, 256);

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      if (status >= HttpStatus.INTERNAL_SERVER_ERROR) {
        this.logger.error(
          JSON.stringify({
            method: request.method,
            route: safeLogRoute,
            status,
            code,
          }),
        );
      } else {
        code = codeForStatus(status);
        const exceptionResponse = exception.getResponse();

        if (typeof exceptionResponse === 'string') {
          message = exceptionResponse;
        } else if (typeof exceptionResponse === 'object' && exceptionResponse !== null) {
          const body = exceptionResponse as Record<string, unknown>;
          if (Array.isArray(body.message)) {
            code = 'VALIDATION_ERROR';
            message = 'Validation failed';
            details = body.message;
          } else if (typeof body.message === 'string') {
            message = body.message;
          }
          if (typeof body.code === 'string') {
            code = body.code;
          }
          if (Array.isArray(body.details)) {
            details = body.details;
          }
        }
      }
    } else {
      this.logger.error(
        JSON.stringify({
          method: request.method,
          route: safeLogRoute,
          status,
          code,
        }),
      );
    }

    const errorPayload: ApiErrorResponse = {
      success: false,
      error: details ? { code, message, details } : { code, message },
      timestamp: new Date().toISOString(),
      path: pathname,
    };

    response.status(status).json(errorPayload);
  }
}
