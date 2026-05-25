import { IsString, IsEmail, IsOptional, IsNotEmpty, IsInt, IsArray, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class AnswerDto {
  @ApiProperty({ description: '質問ID' })
  @IsString()
  questionId: string;

  @ApiPropertyOptional({ description: '段階評価値（1-5）' })
  @IsInt()
  @IsOptional()
  scaleValue?: number;

  @ApiPropertyOptional({ description: 'テキスト回答' })
  @IsString()
  @IsOptional()
  textValue?: string;

  @ApiPropertyOptional({ description: '複数選択回答' })
  @IsArray()
  @IsOptional()
  selectedOptions?: string[];
}

export class CreateApplicationDto {
  @ApiProperty({ description: 'フォームURL スラッグ' })
  @IsString()
  @IsNotEmpty()
  urlSlug: string;

  @ApiProperty({ description: '企業名' })
  @IsString()
  @IsNotEmpty()
  companyName: string;

  @ApiPropertyOptional({ description: '会社住所' })
  @IsString()
  @IsOptional()
  companyAddress?: string;

  @ApiProperty({ description: '担当者氏名' })
  @IsString()
  @IsNotEmpty()
  repName: string;

  @ApiPropertyOptional({ description: '役職' })
  @IsString()
  @IsOptional()
  repTitle?: string;

  @ApiProperty({ description: 'メールアドレス' })
  @IsEmail()
  email: string;

  @ApiProperty({ description: '電話番号' })
  @IsString()
  @IsNotEmpty()
  phone: string;

  @ApiPropertyOptional({ description: '従業員数' })
  @IsInt()
  @IsOptional()
  employeeCount?: number;

  @ApiPropertyOptional({ description: '業種' })
  @IsString()
  @IsOptional()
  industry?: string;

  @ApiProperty({ description: '診断回答リスト', type: [AnswerDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => AnswerDto)
  answers: AnswerDto[];
}
