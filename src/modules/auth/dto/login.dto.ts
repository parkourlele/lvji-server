import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class LoginDto {
  @ApiProperty({ description: 'wx.login 拿到的 code' })
  @IsString()
  @IsNotEmpty({ message: 'code 不能为空' })
  @MaxLength(200)
  code: string;
}
