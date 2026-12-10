import { createParamDecorator, ExecutionContext } from '@nestjs/common';

/** 从请求上下文取当前管理员 id（配合 AdminGuard 使用） */
export const CurrentAdmin = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): number => {
    const req = ctx.switchToHttp().getRequest();
    return req.adminId as number;
  },
);