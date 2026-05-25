import { IsString, IsOptional, IsEnum } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { UrlKeyType } from '@prisma/client';

export class CreateUrlKeyDto {
  @ApiPropertyOptional({ description: '担当者ID（担当者単位URLの場合）' })
  @IsString()
  @IsOptional()
  userId?: string;

  @ApiPropertyOptional({ description: 'カスタムスラッグ（省略時は自動生成）' })
  @IsString()
  @IsOptional()
  slug?: string;

  @ApiProperty({ enum: UrlKeyType, description: 'URL種別' })
  @IsEnum(UrlKeyType)
  type: UrlKeyType;
}
