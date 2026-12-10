import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { BindPhoneDto, PhoneLoginDto } from './dto/phone-login.dto';
import { AuthGuard } from '../../common/guards/auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@ApiTags('登录')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('phone-login')
  @ApiOperation({ summary: '微信手机号一键登录（phoneCode 换手机号 + code 换 openid）' })
  phoneLogin(@Body() dto: PhoneLoginDto) {
    return this.authService.loginByPhone(dto.code, dto.phoneCode, dto.mockPhone);
  }

  @Post('bind-phone')
  @UseGuards(AuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: '已登录用户补充绑定手机号' })
  bindPhone(@CurrentUser() userId: number, @Body() dto: BindPhoneDto) {
    return this.authService.bindPhone(userId, dto.phoneCode, dto.mockPhone);
  }

  @Post('login')
  @ApiOperation({ summary: '静默登录（仅 code，兼容旧版本）' })
  login(@Body() dto: LoginDto) {
    return this.authService.login(dto.code);
  }
}