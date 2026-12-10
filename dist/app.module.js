"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AppModule = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const serve_static_1 = require("@nestjs/serve-static");
const path_1 = require("path");
const prisma_module_1 = require("./prisma/prisma.module");
const wechat_module_1 = require("./common/wechat/wechat.module");
const storage_module_1 = require("./common/storage/storage.module");
const auth_module_1 = require("./modules/auth/auth.module");
const city_module_1 = require("./modules/cities/city.module");
const spot_module_1 = require("./modules/spots/spot.module");
const share_module_1 = require("./modules/shares/share.module");
const user_module_1 = require("./modules/users/user.module");
const upload_module_1 = require("./modules/upload/upload.module");
const admin_module_1 = require("./modules/admin/admin.module");
const health_controller_1 = require("./modules/health/health.controller");
const root_controller_1 = require("./modules/health/root.controller");
let AppModule = class AppModule {
};
exports.AppModule = AppModule;
exports.AppModule = AppModule = __decorate([
    (0, common_1.Module)({
        imports: [
            config_1.ConfigModule.forRoot({ isGlobal: true }),
            serve_static_1.ServeStaticModule.forRoot({ rootPath: (0, path_1.join)(__dirname, '..', 'public'), serveRoot: '/static' }, { rootPath: (0, path_1.join)(__dirname, '..', 'uploads'), serveRoot: '/uploads' }, { rootPath: (0, path_1.join)(__dirname, '..', 'public', 'admin'), serveRoot: '/admin' }),
            prisma_module_1.PrismaModule,
            wechat_module_1.WechatModule,
            storage_module_1.StorageModule,
            auth_module_1.AuthModule,
            city_module_1.CityModule,
            spot_module_1.SpotModule,
            share_module_1.ShareModule,
            user_module_1.UserModule,
            upload_module_1.UploadModule,
            admin_module_1.AdminModule,
        ],
        controllers: [root_controller_1.RootController, health_controller_1.HealthController],
    })
], AppModule);
//# sourceMappingURL=app.module.js.map