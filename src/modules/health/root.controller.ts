import { Controller, Get } from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';

/** 根路由：访问 /api 时返回服务信息与接口索引，避免直接看到 404 */
@ApiExcludeController()
@Controller()
export class RootController {
  @Get()
  index() {
    return {
      service: 'lvji-api',
      name: '旅迹 · 全国旅游景点推荐',
      version: '1.0.0',
      docs: '/api/docs',
      health: '/api/health',
      endpoints: {
        城市: ['GET /api/cities', 'GET /api/cities/hot', 'GET /api/cities/nearest'],
        景点: [
          'GET /api/spots',
          'GET /api/spots/recommend',
          'GET /api/spots/hot',
          'GET /api/spots/:id',
        ],
        分享: [
          'GET /api/shares',
          'GET /api/shares/mine',
          'POST /api/shares',
          'POST /api/shares/:id/like',
          'DELETE /api/shares/:id',
        ],
        用户: ['POST /api/auth/login', 'GET /api/users/me', 'PATCH /api/users/me'],
        上传: ['POST /api/uploads/images'],
      },
    };
  }
}
