import { Body, Controller, HttpCode, HttpStatus, Post, Req, Res, UseGuards } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiCreatedResponse, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import { Request, Response } from 'express';
import { REFRESH_TOKEN_COOKIE_NAME, REFRESH_TOKEN_COOKIE_PATH } from './auth.constants';
import { AuthService, SessionMetadata } from './auth.service';
import { assertAllowedOrigin } from './csrf.util';
import { AuthResponseDto } from './dto/auth-response.dto';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';

/** Extracts minimal request metadata stored with a refresh token session. */
function extractSessionMeta(request: Request): SessionMetadata {
  const userAgent = typeof request.headers['user-agent'] === 'string' ? request.headers['user-agent'].slice(0, 255) : null;
  const ipAddress = request.ip ? request.ip.slice(0, 45) : null;
  return { userAgent, ipAddress };
}

/** Reads the opaque refresh token safely from parsed cookies. */
function readRefreshCookie(request: Request): string | undefined {
  const cookies = request.cookies as Record<string, unknown> | undefined;
  const value = cookies?.[REFRESH_TOKEN_COOKIE_NAME];
  return typeof value === 'string' && value.length > 0 ? value : undefined;
}

/** Public authentication endpoints using Bearer access JWT and HttpOnly refresh cookies. */
@ApiTags('auth')
@UseGuards(ThrottlerGuard)
@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly configService: ConfigService,
  ) {}

  /** Registers a new CUSTOMER account and sets the HttpOnly refresh cookie. */
  @Post('register')
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @ApiOperation({ summary: 'Register a new CUSTOMER account' })
  @ApiCreatedResponse({ type: AuthResponseDto, description: 'Account created (refresh token set in HttpOnly cookie)' })
  async register(
    @Body() dto: RegisterDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<AuthResponseDto> {
    const session = await this.authService.register(dto, extractSessionMeta(req));
    this.setRefreshCookie(res, session.refreshToken, session.refreshTokenMaxAgeMs);
    return session.response;
  }

  /** Authenticates with email/password and sets the HttpOnly refresh cookie. */
  @Post('login')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @ApiOperation({ summary: 'Login with email and password' })
  @ApiOkResponse({ type: AuthResponseDto, description: 'Authenticated (refresh token set in HttpOnly cookie)' })
  async login(
    @Body() dto: LoginDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<AuthResponseDto> {
    const session = await this.authService.login(dto, extractSessionMeta(req));
    this.setRefreshCookie(res, session.refreshToken, session.refreshTokenMaxAgeMs);
    return session.response;
  }

  /** Rotates the HttpOnly refresh token atomically (CSRF Origin-checked). */
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @ApiOperation({ summary: 'Rotate refresh token cookie and issue new access JWT' })
  @ApiOkResponse({ type: AuthResponseDto, description: 'Session refreshed' })
  async refresh(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<AuthResponseDto> {
    const allowedOrigins = this.configService.get<string[]>('corsOrigins') ?? [];
    assertAllowedOrigin(req, allowedOrigins);
    const session = await this.authService.refresh(readRefreshCookie(req), extractSessionMeta(req));
    this.setRefreshCookie(res, session.refreshToken, session.refreshTokenMaxAgeMs);
    return session.response;
  }

  /** Revokes the current refresh token and clears the HttpOnly cookie (CSRF Origin-checked). */
  @Post('logout')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @ApiOperation({ summary: 'Revoke refresh token and clear auth cookie' })
  @ApiOkResponse({ description: 'Logged out (access JWT expires naturally within 15m)' })
  async logout(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ loggedOut: true }> {
    const allowedOrigins = this.configService.get<string[]>('corsOrigins') ?? [];
    assertAllowedOrigin(req, allowedOrigins);
    const result = await this.authService.logout(readRefreshCookie(req));
    this.clearRefreshCookie(res);
    return result;
  }

  /** Sets the refresh token cookie with HttpOnly, SameSite=Lax, restricted path, and prod Secure flag. */
  private setRefreshCookie(res: Response, token: string, maxAgeMs: number): void {
    const isProduction = this.configService.get<string>('nodeEnv') === 'production';
    res.cookie(REFRESH_TOKEN_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: isProduction,
      path: REFRESH_TOKEN_COOKIE_PATH,
      maxAge: maxAgeMs,
    });
  }

  /** Clears the refresh token cookie using matching path and security flags. */
  private clearRefreshCookie(res: Response): void {
    const isProduction = this.configService.get<string>('nodeEnv') === 'production';
    res.clearCookie(REFRESH_TOKEN_COOKIE_NAME, {
      httpOnly: true,
      sameSite: 'lax',
      secure: isProduction,
      path: REFRESH_TOKEN_COOKIE_PATH,
    });
  }
}
