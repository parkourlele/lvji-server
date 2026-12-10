import { ValidationPipe, Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { TransformInterceptor } from './common/interceptors/transform.interceptor';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { cors: true });
  const config = app.get(ConfigService);
  const prefix = config.get<string>('API_PREFIX', 'api');
  const port = Number(config.get<string>('PORT', '3000'));

  app.setGlobalPrefix(prefix);
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );
  app.useGlobalInterceptors(new TransformInterceptor());
  app.useGlobalFilters(new AllExceptionsFilter());

  // Swagger：http://localhost:3000/api/docs
  const swaggerConfig = new DocumentBuilder()
    .setTitle('旅迹 API')
    .setDescription('全国旅游景点推荐 / 城市筛选 / 驴友分享')
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  SwaggerModule.setup(`${prefix}/docs`, app, SwaggerModule.createDocument(app, swaggerConfig));

  await app.listen(port, '0.0.0.0');
  Logger.log(`🚀 旅迹服务已启动: http://localhost:${port}/${prefix}`, 'Bootstrap');
  Logger.log(`📘 接口文档: http://localhost:${port}/${prefix}/docs`, 'Bootstrap');
  Logger.log(`🛠️  管理后台: http://localhost:${port}/admin/`, 'Bootstrap');
}
bootstrap();
