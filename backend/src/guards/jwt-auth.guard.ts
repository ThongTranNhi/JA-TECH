import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { RequestWithUser } from '../common/decorators/current-user.decorator';
import { parseBigIntId } from '../common/utils/parse-bigint-id.util';
import { AccessTokenPayload, JWT_ALGORITHM } from '../modules/auth/auth.constants';
import { UsersService } from '../modules/users/users.service';

/**
 * Authentication guard verifying HS256 Bearer access JWTs per RFC 8725 §3
 * and resolving live role/status from the database so locked or soft-deleted
 * users and role changes take effect immediately.
 */
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly usersService: UsersService,
  ) {}

  /** Validates the Bearer access token and attaches the live AuthenticatedUser to the request. */
  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<RequestWithUser>();
    const authHeader = request.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new UnauthorizedException({
        code: 'UNAUTHORIZED',
        message: 'Missing or invalid authorization header',
      });
    }

    const token = authHeader.slice('Bearer '.length).trim();
    if (!token) {
      throw new UnauthorizedException({
        code: 'UNAUTHORIZED',
        message: 'Missing or invalid authorization header',
      });
    }

    const secret = this.configService.get<string>('jwtAccessSecret') ?? '';
    const issuer = this.configService.get<string>('jwtIssuer') ?? 'ja-tech-api';
    const audience = this.configService.get<string>('jwtAudience') ?? 'ja-tech-clients';

    let payload: AccessTokenPayload;
    try {
      payload = await this.jwtService.verifyAsync<AccessTokenPayload>(token, {
        secret,
        algorithms: [JWT_ALGORITHM],
        issuer,
        audience,
      });
    } catch {
      throw new UnauthorizedException({
        code: 'INVALID_ACCESS_TOKEN',
        message: 'Invalid or expired access token',
      });
    }

    if (payload.typ !== 'access' || typeof payload.sub !== 'string') {
      throw new UnauthorizedException({
        code: 'INVALID_ACCESS_TOKEN',
        message: 'Invalid or expired access token',
      });
    }

    let validSub: string;
    try {
      validSub = parseBigIntId(payload.sub, 'sub').toString();
    } catch {
      throw new UnauthorizedException({
        code: 'INVALID_ACCESS_TOKEN',
        message: 'Invalid or expired access token',
      });
    }

    const liveUser = await this.usersService.findActiveAuthPrincipal(validSub);
    if (!liveUser || !liveUser.isActive) {
      throw new UnauthorizedException({
        code: 'ACCOUNT_UNAVAILABLE',
        message: 'Account is inactive or unavailable',
      });
    }

    request.user = {
      userId: liveUser.id,
      email: liveUser.email,
      role: liveUser.role.code,
    };
    return true;
  }
}
