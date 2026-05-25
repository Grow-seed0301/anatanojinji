import { IsString, IsEmail, IsOptional, IsNotEmpty } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateTenantDto {
  @ApiProperty({ description: '企業名' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({ description: '法人番号' })
  @IsString()
  @IsNotEmpty()
  legalNumber: string;

  @ApiProperty({ description: '所在地' })
  @IsString()
  @IsNotEmpty()
  address: string;

  @ApiProperty({ description: '代表者氏名' })
  @IsString()
  @IsNotEmpty()
  repName: string;

  @ApiProperty({ description: '電話番号' })
  @IsString()
  @IsNotEmpty()
  phone: string;

  @ApiProperty({ description: 'メールアドレス' })
  @IsEmail()
  email: string;

  @ApiPropertyOptional({ description: '日程調整ツールURL' })
  @IsString()
  @IsOptional()
  calendarUrl?: string;

  @ApiProperty({ description: '銀行名' })
  @IsString()
  @IsNotEmpty()
  bankName: string;

  @ApiProperty({ description: '支店名' })
  @IsString()
  @IsNotEmpty()
  bankBranch: string;

  @ApiProperty({ description: '口座種別（普通/当座）' })
  @IsString()
  @IsNotEmpty()
  bankAccountType: string;

  @ApiProperty({ description: '口座番号' })
  @IsString()
  @IsNotEmpty()
  bankAccountNumber: string;

  @ApiProperty({ description: '口座名義' })
  @IsString()
  @IsNotEmpty()
  bankAccountName: string;

  @ApiProperty({ description: '適格請求書番号' })
  @IsString()
  @IsNotEmpty()
  taxNumber: string;

  @ApiPropertyOptional({ description: 'ロゴURL' })
  @IsString()
  @IsOptional()
  logoUrl?: string;
}
