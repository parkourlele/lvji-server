import { createParamDecorator, ExecutionContext } from '@nestjs/common';

/** 从请求上下文取当前登录用户 id（配合 AuthGuard 使用） */
export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): number => {
    const req = ctx.switchToHttp().getRequest();
    return req.userId as number;
  },
);
