import { ArgumentsHost, InternalServerErrorException, Logger } from '@nestjs/common';
import { HttpExceptionFilter } from '../../src/filters/http-exception.filter';

describe('HttpExceptionFilter allowlisted 500 logging', () => {
  const filter = new HttpExceptionFilter();

  const createMockHost = (url: string, routePath?: string) => {
    const json = jest.fn();
    const status = jest.fn().mockReturnValue({ json });
    const req = {
      method: 'POST',
      url,
      path: url.split('?')[0],
      route: routePath ? { path: routePath } : undefined,
    };
    const host = {
      switchToHttp: () => ({
        getRequest: () => req,
        getResponse: () => ({ status }),
      }),
    } as unknown as ArgumentsHost;
    return { host, status, json };
  };

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('logs only allowlisted fields for HttpException 500 and hides token/PII/SQL from response and log', () => {
    const errorSpy = jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    const { host, status, json } = createMockHost('/api/v1/orders?token=FAKE_JWT_123', '/api/v1/orders');

    filter.catch(
      new InternalServerErrorException('SELECT * FROM users WHERE email="victim@example.com" token=FAKE_SECRET'),
      host,
    );

    expect(status).toHaveBeenCalledWith(500);
    const responseBody = json.mock.calls[0][0] as {
      success: boolean;
      error: { code: string; message: string };
      path: string;
    };
    expect(responseBody.success).toBe(false);
    expect(responseBody.error.code).toBe('INTERNAL_SERVER_ERROR');
    expect(responseBody.error.message).toBe('Internal server error');
    expect(responseBody.path).toBe('/api/v1/orders');
    expect(JSON.stringify(responseBody)).not.toContain('FAKE_JWT_123');
    expect(JSON.stringify(responseBody)).not.toContain('FAKE_SECRET');
    expect(JSON.stringify(responseBody)).not.toContain('victim@example.com');

    expect(errorSpy).toHaveBeenCalledTimes(1);
    const logged = String(errorSpy.mock.calls[0][0]);
    expect(JSON.parse(logged)).toEqual({
      method: 'POST',
      route: '/api/v1/orders',
      status: 500,
      code: 'INTERNAL_SERVER_ERROR',
    });
    expect(logged).not.toContain('FAKE_JWT_123');
    expect(logged).not.toContain('FAKE_SECRET');
    expect(logged).not.toContain('victim@example.com');
  });

  it('logs only allowlisted fields for unexpected non-HttpException errors', () => {
    const errorSpy = jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    const { host, status, json } = createMockHost('/api/v1/auth/login?secret=TOP_SECRET', '/api/v1/auth/login');

    filter.catch(new Error('password=FAKE_PASSWORD cookie=FAKE_COOKIE'), host);

    expect(status).toHaveBeenCalledWith(500);
    const responseBody = json.mock.calls[0][0] as { path: string };
    expect(responseBody.path).toBe('/api/v1/auth/login');
    expect(JSON.stringify(responseBody)).not.toContain('TOP_SECRET');
    expect(JSON.stringify(responseBody)).not.toContain('FAKE_PASSWORD');
    expect(errorSpy).toHaveBeenCalledTimes(1);
    const logged = String(errorSpy.mock.calls[0][0]);
    expect(JSON.parse(logged)).toEqual({
      method: 'POST',
      route: '/api/v1/auth/login',
      status: 500,
      code: 'INTERNAL_SERVER_ERROR',
    });
    expect(logged).not.toContain('FAKE_PASSWORD');
    expect(logged).not.toContain('FAKE_COOKIE');
    expect(logged).not.toContain('TOP_SECRET');
  });
});
