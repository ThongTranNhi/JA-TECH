import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { Request } from 'express';
import { AuthenticatedUser } from '../../modules/auth/auth.constants';

/** Express Request extended with the verified authenticated principal. */
export interface RequestWithUser extends Request {
  user?: AuthenticatedUser;
}

/** Extracts the verified AuthenticatedUser attached by JwtAuthGuard. */
export const CurrentUser = createParamDecorator((_data: unknown, ctx: ExecutionContext): AuthenticatedUser => {
  const request = ctx.switchToHttp().getRequest<RequestWithUser>();
  if (!request.user) {
    throw new Error('CurrentUser decorator requires JwtAuthGuard to run first');
  }
  return request.user;
});
