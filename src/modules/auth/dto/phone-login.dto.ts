import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString, Length, Matches, MaxLength } from 'class-validator';

export class PhoneLoginDto {
  @ApiProperty({ description: 'wx.login 拿到的 code，用于换 openid' })
  @IsString()
  @IsNotEmpty({ message: 'code 不能为空' })
  @MaxLength(200)
  code: string;

  @ApiProperty({ description: '手机号授权按钮 e.detail.code' })
  @IsString()
  @IsNotEmpty({ message: 'phoneCode 不能为空' })
  @MaxLength(200)
  phoneCode: string;

  @ApiPropertyOptional({ description: '仅 Mock 模式生效，指定模拟手机号，方便本地联调' })
  @IsOptional()
  @Matches(/^1[3-9]\d{9}$/, { message: '手机号格式不正确' })
  mockPhone?: string;
}

export class BindPhoneDto {
  @ApiProperty({ description: '手机号授权按钮 e.detail.code' })
  @IsString()
  @IsNotEmpty({ message: 'phoneCode 不能为空' })
  @MaxLength(200)
  phoneCode: string;

  @ApiPropertyOptional({ description: '仅 Mock 模式生效' })
  @IsOptional()
  @Matches(/^1[3-9]\d{9}$/, { message: '手机号格式不正确' })
  mockPhone?: string;
}