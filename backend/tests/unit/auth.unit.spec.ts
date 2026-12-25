import { ExecutionContext, ForbiddenException, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { RoleCode } from '@prisma/client';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { Request } from 'express';
import { parseDurationToSeconds } from '../../src/config/app.config';
import { JwtAuthGuard } from '../../src/guards/jwt-auth.guard';
import { RolesGuard } from '../../src/guards/roles.guard';
import { AuthService, hashRefreshToken } from '../../src/modules/auth/auth.service';
import { assertAllowedOrigin } from '../../src/modules/auth/csrf.util';
import { LoginDto } from '../../src/modules/auth/dto/login.dto';
import { RegisterDto } from '../../src/modules/auth/dto/register.dto';
import { RefreshTokensRepository } from '../../src/modules/auth/refresh-tokens.repository';
import { UsersService } from '../../src/modules/users/users.service';

function mockHttpContext(req: Record<string, unknown>): ExecutionContext {
  return {
    switchToHttp: () => ({ getRequest: () => req }),
    getHandler: () => ({}),
    getClass: () => ({}),
  } as unknown as ExecutionContext;
}

describe('CP-04 auth helpers & guards (unit)', () => {
  it('parses duration strings and hashes refresh tokens with SHA-256', () => {
    expect(parseDurationToSeconds('15m', 0)).toBe(900);
    expect(parseDurationToSeconds('7d', 0)).toBe(604800);
    const raw = 'opaque-refresh-token-value';
    const hash = hashRefreshToken(raw);
    expect(hash).toMatch(/^[a-f0-9]{64}$/);
    expect(hash).not.toBe(raw);
  });

  it('enforces CSRF origin allowlist for cookie-authenticated endpoints', () => {
    const allowed = ['http://localhost:3000', 'http://localhost:5173'];
    expect(() => assertAllowedOrigin({ headers: { origin: 'http://localhost:3000' } } as Request, allowed)).not.toThrow();
    expect(() =>
      assertAllowedOrigin({ headers: { referer: 'http://localhost:5173/admin/users' } } as Request, allowed),
    ).not.toThrow();
    expect(() => assertAllowedOrigin({ headers: {} } as Request, allowed)).toThrow(ForbiddenException);
    expect(() => assertAllowedOrigin({ headers: { origin: 'https://evil.example' } } as Request, allowed)).toThrow(
      ForbiddenException,
    );
  });

  it('JwtAuthGuard enforces HS256, typ=access, live user status, and live role', async () => {
    const jwtService = new JwtService();
    const secret = 'unit-test-secret-key-32-chars-minimum!';
    const configService = new ConfigService({
      jwtAccessSecret: secret,
      jwtIssuer: 'ja-tech-api',
      jwtAudience: 'ja-tech-clients',
    });

    const usersService = {
      findActiveAuthPrincipal: jest.fn().mockResolvedValue({
        id: '42',
        email: 'live@example.local',
        isActive: true,
        role: { code: RoleCode.ADMIN },
      }),
    } as unknown as UsersService;

    const guard = new JwtAuthGuard(jwtService, configService, usersService);

    await expect(guard.canActivate(mockHttpContext({ headers: {} }))).rejects.toThrow(UnauthorizedException);

    const wrongType = await jwtService.signAsync(
      { sub: '42', typ: 'refresh', iss: 'ja-tech-api', aud: 'ja-tech-clients' },
      { secret, algorithm: 'HS256', expiresIn: 60 },
    );
    await expect(
      guard.canActivate(mockHttpContext({ headers: { authorization: `Bearer ${wrongType}` } })),
    ).rejects.toThrow(UnauthorizedException);

    const valid = await jwtService.signAsync(
      { sub: '42', typ: 'access', iss: 'ja-tech-api', aud: 'ja-tech-clients' },
      { secret, algorithm: 'HS256', expiresIn: 60 },
    );
    const req: Record<string, unknown> = { headers: { authorization: `Bearer ${valid}` } };
    expect(await guard.canActivate(mockHttpContext(req))).toBe(true);
    expect(req.user).toEqual({ userId: '42', email: 'live@example.local', role: RoleCode.ADMIN });

    (usersService.findActiveAuthPrincipal as jest.Mock).mockResolvedValueOnce({
      id: '42',
      email: 'live@example.local',
      isActive: false,
      role: { code: RoleCode.ADMIN },
    });
    await expect(
      guard.canActivate(mockHttpContext({ headers: { authorization: `Bearer ${valid}` } })),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('RolesGuard enforces required ADMIN role', () => {
    const reflector = {
      getAllAndOverride: jest.fn().mockReturnValue([RoleCode.ADMIN]),
    } as unknown as Reflector;
    const guard = new RolesGuard(reflector);

    expect(guard.canActivate(mockHttpContext({ user: { role: RoleCode.ADMIN } }))).toBe(true);
    expect(() => guard.canActivate(mockHttpContext({ user: { role: RoleCode.CUSTOMER } }))).toThrow(ForbiddenException);
    expect(() => guard.canActivate(mockHttpContext({ user: { role: RoleCode.STAFF } }))).toThrow(ForbiddenException);
  });

  it('enforces 72 UTF-8 byte password limit on RegisterDto and LoginDto including multi-byte chars', async () => {
    // 'ế' is 3 UTF-8 bytes; '🔒' is 4 UTF-8 bytes
    const exactly72BytesVietnamese = 'ế'.repeat(24);
    const over72BytesVietnamese = 'ế'.repeat(25); // 75 bytes, only 25 chars
    const exactly72BytesEmoji = '🔒'.repeat(18);
    const over72BytesEmoji = '🔒'.repeat(19); // 76 bytes, only 19 chars

    for (const password of ['a'.repeat(72), exactly72BytesVietnamese, exactly72BytesEmoji]) {
      const reg = plainToInstance(RegisterDto, { email: 'a@example.com', password, fullName: 'User' });
      const login = plainToInstance(LoginDto, { email: 'a@example.com', password });
      expect(await validate(reg)).toHaveLength(0);
      expect(await validate(login)).toHaveLength(0);
    }

    for (const password of ['a'.repeat(73), over72BytesVietnamese, over72BytesEmoji]) {
      const reg = plainToInstance(RegisterDto, { email: 'a@example.com', password, fullName: 'User' });
      const login = plainToInstance(LoginDto, { email: 'a@example.com', password });
      expect((await validate(reg)).length).toBeGreaterThan(0);
      expect((await validate(login)).length).toBeGreaterThan(0);
    }
  });

  it('AuthService.onModuleInit fails fast when JWT_ACCESS_SECRET is missing or blank', () => {
    const emptyConfig = new ConfigService({ jwtAccessSecret: '   ' });
    const service = new AuthService(
      {} as UsersService,
      {} as RefreshTokensRepository,
      new JwtService(),
      emptyConfig,
    );
    expect(() => service.onModuleInit()).toThrow(/JWT_ACCESS_SECRET is required/);

    const validConfig = new ConfigService({ jwtAccessSecret: 'configured-secret' });
    const validService = new AuthService(
      {} as UsersService,
      {} as RefreshTokensRepository,
      new JwtService(),
      validConfig,
    );
    expect(() => validService.onModuleInit()).not.toThrow();
  });
});
