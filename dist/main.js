"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const common_1 = require("@nestjs/common");
const core_1 = require("@nestjs/core");
const config_1 = require("@nestjs/config");
const swagger_1 = require("@nestjs/swagger");
const app_module_1 = require("./app.module");
const transform_interceptor_1 = require("./common/interceptors/transform.interceptor");
const all_exceptions_filter_1 = require("./common/filters/all-exceptions.filter");
async function bootstrap() {
    const app = await core_1.NestFactory.create(app_module_1.AppModule, { cors: true });
    const config = app.get(config_1.ConfigService);
    const prefix = config.get('API_PREFIX', 'api');
    const port = Number(config.get('PORT', '3000'));
    app.setGlobalPrefix(prefix);
    app.useGlobalPipes(new common_1.ValidationPipe({
        whitelist: true,
        transform: true,
        transformOptions: { enableImplicitConversion: true },
    }));
    app.useGlobalInterceptors(new transform_interceptor_1.TransformInterceptor());
    app.useGlobalFilters(new all_exceptions_filter_1.AllExceptionsFilter());
    const swaggerConfig = new swagger_1.DocumentBuilder()
        .setTitle('旅迹 API')
        .setDescription('全国旅游景点推荐 / 城市筛选 / 驴友分享')
        .setVersion('1.0')
        .addBearerAuth()
        .build();
    swagger_1.SwaggerModule.setup(`${prefix}/docs`, app, swagger_1.SwaggerModule.createDocument(app, swaggerConfig));
    await app.listen(port, '0.0.0.0');
    common_1.Logger.log(`🚀 旅迹服务已启动: http://localhost:${port}/${prefix}`, 'Bootstrap');
    common_1.Logger.log(`📘 接口文档: http://localhost:${port}/${prefix}/docs`, 'Bootstrap');
    common_1.Logger.log(`🛠️  管理后台: http://localhost:${port}/admin/`, 'Bootstrap');
}
bootstrap();
//# sourceMappingURL=main.js.map