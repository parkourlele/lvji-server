import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ServeStaticModule } from '@nestjs/serve-static';
import { join } from 'path';
import { PrismaModule } from './prisma/prisma.module';
import { WechatModule } from './common/wechat/wechat.module';
import { StorageModule } from './common/storage/storage.module';
import { AuthModule } from './modules/auth/auth.module';
import { CityModule } from './modules/cities/city.module';
import { SpotModule } from './modules/spots/spot.module';
import { ShareModule } from './modules/shares/share.module';
import { UserModule } from './modules/users/user.module';
import { UploadModule } from './modules/upload/upload.module';
import { AdminModule } from './modules/admin/admin.module';
import { HealthController } from './modules/health/health.controller';
import { RootController } from './modules/health/root.controller';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ServeStaticModule.forRoot(
      { rootPath: join(__dirname, '..', 'public'), serveRoot: '/static' },
      { rootPath: join(__dirname, '..', 'uploads'), serveRoot: '/uploads' },
      { rootPath: join(__dirname, '..', 'public', 'admin'), serveRoot: '/admin' },
    ),
    PrismaModule,
    WechatModule,
    StorageModule,
    AuthModule,
    CityModule,
    SpotModule,
    ShareModule,
    UserModule,
    UploadModule,
    AdminModule,
  ],
  controllers: [RootController, HealthController],
})
export class AppModule {}
