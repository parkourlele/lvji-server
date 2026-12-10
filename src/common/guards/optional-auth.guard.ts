import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { Observable } from 'rxjs';
import { Request } from 'express';
import { verifyToken } from '../auth/token.util';

/** 可选登录：有合法 token 就把 userId 挂到请求上，没有也放行（用于"是否已点赞"这类场景） */
@Injectable()
export class OptionalAuthGuard {
  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<Request>();
    const authorization = req.headers.authorization || '';
    const token = authorization.startsWith('Bearer ')
      ? authorization.slice(7)
      : (req.headers['x-token'] as string | undefined);
    const uid = verifyToken(token);
    if (uid) req.userId = uid;
    return true;
  }
}
