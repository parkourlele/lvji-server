import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Request } from 'express';
import { verifyAdminToken } from '../auth/token.util';

declare module 'express' {
  interface Request {
    adminId?: number;
  }
}

/** 后台鉴权：只接受 scope=admin 的 token，小程序 token 一律拒绝 */
@Injectable()
export class AdminGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<Request>();
    const authorization = req.headers.authorization || '';
    const token = authorization.startsWith('Bearer ')
      ? authorization.slice(7)
      : (req.headers['x-admin-token'] as string | undefined);

    if (!token) throw new ForbiddenException('请先登录后台');

    const adminId = verifyAdminToken(token);
    if (!adminId) throw new UnauthorizedException('登录已过期，请重新登录');

    req.adminId = adminId;
    return true;
  }
}