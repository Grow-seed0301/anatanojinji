import { Controller, Get, Post, Body, Param, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { ReceiptsService } from './receipts.service';
import { CurrentUser } from '../auth/current-user.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { UserRole } from '@prisma/client';

@ApiTags('領収書管理')
@ApiBearerAuth()
@Controller('receipts')
@UseGuards(RolesGuard)
export class ReceiptsController {
  constructor(private readonly receiptsService: ReceiptsService) {}

  @Post('application/:applicationId')
  @Roles(UserRole.OEM_ADMIN, UserRole.SYSTEM_ADMIN)
  @ApiOperation({ summary: '領収書を発行' })
  create(
    @Param('applicationId') applicationId: string,
    @Body('paidAt') paidAt: string,
  ) {
    return this.receiptsService.createForApplication(applicationId, new Date(paidAt));
  }

  @Get(':id')
  @ApiOperation({ summary: '領収書詳細' })
  findOne(@Param('id') id: string) {
    return this.receiptsService.findOne(id);
  }
}
