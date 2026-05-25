import { IsString, IsEmail, IsEnum, IsOptional } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { UserRole } from '@prisma/client';

export class CreateUserDto {
  @ApiProperty()
  @IsEmail()
  email: string;

  @ApiProperty()
  @IsString()
  name: string;

  @ApiProperty({ enum: [UserRole.OEM_ADMIN, UserRole.OEM_STAFF] })
  @IsEnum([UserRole.OEM_ADMIN, UserRole.OEM_STAFF])
  role: UserRole;

  @ApiPropertyOptional({ description: '初期パスワード（Firebase側で設定）' })
  @IsString()
  @IsOptional()
  password?: string;
}
