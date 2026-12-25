import { Injectable, OnModuleInit, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { createHash, randomBytes } from 'node:crypto';
import { parseDurationToSeconds } from '../../config/app.config';
import { UserResponseDto } from '../users/dto/user-response.dto';
import { UsersService } from '../users/users.service';
import { AccessTokenPayload, JWT_ALGORITHM } from './auth.constants';
import { AuthResponseDto } from './dto/auth-response.dto';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { RefreshTokensRepository } from './refresh-tokens.repository';

const BCRYPT_SALT_ROUNDS = 10;

/** Metadata captured alongside a refresh token session. */
export interface SessionMetadata {
  userAgent: string | null;
  ipAddress: string | null;
}

/** Internal result pairing the public AuthResponseDto with the raw cookie token (never serialized in JSON). */
export interface AuthSessionResult {
  response: AuthResponseDto;
  refreshToken: string;
  refreshTokenMaxAgeMs: number;
}

/** Hashes an opaque refresh token using SHA-256 prior to database persistence. */
export function hashRefreshToken(rawToken: string): string {
  return createHash('sha256').update(rawToken).digest('hex');
}

/** Generates a cryptographically strong opaque refresh token. */
function generateOpaqueRefreshToken(): string {
  return randomBytes(48).toString('base64url');
}

/**
 * Authentication service handling registration, login, HS256 JWT issuance
 * (RFC 8725 §3), atomic refresh-token rotation, and logout revocation.
 */
@Injectable()
export class AuthService implements OnModuleInit {
  constructor(
    private readonly usersService: UsersService,
    private readonly refreshTokensRepository: RefreshTokensRepository,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  /** Fails fast at startup if required JWT configuration is missing. */
  onModuleInit(): void {
    const secret = this.configService.get<string>('jwtAccessSecret')?.trim();
    if (!secret) {
      throw new Error('JWT_ACCESS_SECRET is required and must be configured before startup');
    }
  }

  /** Registers a new CUSTOMER account and starts an authenticated session. */
  async register(dto: RegisterDto, meta: SessionMetadata): Promise<AuthSessionResult> {
    const passwordHash = await bcrypt.hash(dto.password, BCRYPT_SALT_ROUNDS);
    const user = await this.usersService.createCustomer({
      email: dto.email,
      passwordHash,
      fullName: dto.fullName,
      phone: dto.phone ?? null,
    });
    return this.issueSession(user, meta);
  }

  /** Authenticates credentials against the live active user record. */
  async login(dto: LoginDto, meta: SessionMetadata): Promise<AuthSessionResult> {
    const credential = await this.usersService.findActiveCredentialByEmail(dto.email);
    if (!credential || !credential.isActive) {
      throw new UnauthorizedException({
        code: 'INVALID_CREDENTIALS',
        message: 'Invalid email or password',
      });
    }

    const matches = await bcrypt.compare(dto.password, credential.passwordHash);
    if (!matches) {
      throw new UnauthorizedException({
        code: 'INVALID_CREDENTIALS',
        message: 'Invalid email or password',
      });
    }

    const user: UserResponseDto = {
      id: credential.id.toString(),
      roleId: credential.roleId.toString(),
      email: credential.email,
      fullName: credential.fullName,
      phone: credential.phone,
      isActive: credential.isActive,
      role: {
        id: credential.role.id.toString(),
        code: credential.role.code,
        name: credential.role.name,
      },
      createdAt: credential.createdAt,
      updatedAt: credential.updatedAt,
    };
    return this.issueSession(user, meta);
  }

  /** Atomically rotates a valid refresh token and issues a fresh access JWT. */
  async refresh(rawRefreshToken: string | undefined, meta: SessionMetadata): Promise<AuthSessionResult> {
    if (!rawRefreshToken) {
      throw new UnauthorizedException({
        code: 'INVALID_REFRESH_TOKEN',
        message: 'Invalid or expired refresh token',
      });
    }

    const oldTokenHash = hashRefreshToken(rawRefreshToken);
    const newRawToken = generateOpaqueRefreshToken();
    const newTokenHash = hashRefreshToken(newRawToken);
    const refreshTtlSeconds = parseDurationToSeconds(
      this.configService.get<string>('jwtRefreshExpiresIn') ?? '7d',
      7 * 86400,
    );
    const newExpiresAt = new Date(Date.now() + refreshTtlSeconds * 1000);

    const userId = await this.refreshTokensRepository.rotateTokenAtomic({
      oldTokenHash,
      newTokenHash,
      newExpiresAt,
      userAgent: meta.userAgent,
      ipAddress: meta.ipAddress,
    });
    if (!userId) {
      throw new UnauthorizedException({
        code: 'INVALID_REFRESH_TOKEN',
        message: 'Invalid or expired refresh token',
      });
    }

    const user = await this.usersService.findActiveAuthPrincipal(userId);
    if (!user || !user.isActive) {
      throw new UnauthorizedException({
        code: 'ACCOUNT_UNAVAILABLE',
        message: 'Account is inactive or unavailable',
      });
    }

    const { accessToken, expiresIn } = await this.signAccessToken(user.id);
    return {
      response: { accessToken, expiresIn, user },
      refreshToken: newRawToken,
      refreshTokenMaxAgeMs: refreshTtlSeconds * 1000,
    };
  }

  /** Revokes the presented refresh token hash (stateless access token expires naturally in <=15m). */
  async logout(rawRefreshToken: string | undefined): Promise<{ loggedOut: true }> {
    if (rawRefreshToken) {
      await this.refreshTokensRepository.revokeByHash(hashRefreshToken(rawRefreshToken));
    }
    return { loggedOut: true };
  }

  /** Creates a new persisted refresh token + signed access JWT for a verified user. */
  private async issueSession(user: UserResponseDto, meta: SessionMetadata): Promise<AuthSessionResult> {
    const rawRefreshToken = generateOpaqueRefreshToken();
    const refreshTtlSeconds = parseDurationToSeconds(
      this.configService.get<string>('jwtRefreshExpiresIn') ?? '7d',
      7 * 86400,
    );
    const expiresAt = new Date(Date.now() + refreshTtlSeconds * 1000);

    await this.refreshTokensRepository.createToken({
      userId: BigInt(user.id),
      tokenHash: hashRefreshToken(rawRefreshToken),
      expiresAt,
      userAgent: meta.userAgent,
      ipAddress: meta.ipAddress,
    });

    const { accessToken, expiresIn } = await this.signAccessToken(user.id);
    return {
      response: { accessToken, expiresIn, user },
      refreshToken: rawRefreshToken,
      refreshTokenMaxAgeMs: refreshTtlSeconds * 1000,
    };
  }

  /** Signs an HS256 access token carrying minimal RFC 8725 claims (no role/email baked in). */
  private async signAccessToken(userId: string): Promise<{ accessToken: string; expiresIn: number }> {
    const secret = this.configService.get<string>('jwtAccessSecret') ?? '';
    if (!secret) {
      throw new Error('JWT_ACCESS_SECRET is not configured');
    }
    const expiresIn = parseDurationToSeconds(
      this.configService.get<string>('jwtAccessExpiresIn') ?? '15m',
      15 * 60,
    );
    const issuer = this.configService.get<string>('jwtIssuer') ?? 'ja-tech-api';
    const audience = this.configService.get<string>('jwtAudience') ?? 'ja-tech-clients';

    const payload: AccessTokenPayload = {
      sub: userId,
      typ: 'access',
      iss: issuer,
      aud: audience,
    };

    const accessToken = await this.jwtService.signAsync(payload, {
      secret,
      algorithm: JWT_ALGORITHM,
      expiresIn,
    });
    return { accessToken, expiresIn };
  }
}
