import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Request } from 'express';
import { verifyToken } from '../auth/token.util';

declare module 'express' {
  interface Request {
    userId?: number;
  }
}

/** 必须登录：Authorization: Bearer <token> */
@Injectable()
export class AuthGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<Request>();
    const authorization = req.headers.authorization || '';
    const token = authorization.startsWith('Bearer ')
      ? authorization.slice(7)
      : (req.headers['x-token'] as string | undefined);

    const uid = verifyToken(token);
    if (!uid) throw new UnauthorizedException('登录已失效，请重新登录');
    req.userId = uid;
    return true;
  }
}
