import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class ReceiptsService {
  constructor(private readonly prisma: PrismaService) {}

  async createForApplication(applicationId: string, paidAt: Date) {
    const application = await this.prisma.application.findUnique({
      where: { id: applicationId },
      include: { invoice: true, receipt: true },
    });

    if (!application) throw new NotFoundException('申込が見つかりません');
    if (!application.invoice) throw new BadRequestException('請求書が存在しません');
    if (application.receipt) throw new BadRequestException('既に領収書が存在します');

    const receiptNumber = await this.generateReceiptNumber(application.tenantId);

    return this.prisma.receipt.create({
      data: {
        applicationId,
        tenantId: application.tenantId,
        receiptNumber,
        amount: application.invoice.totalAmount,
        paidAt,
      },
    });
  }

  async findOne(id: string) {
    const receipt = await this.prisma.receipt.findUnique({
      where: { id },
      include: { application: true, tenant: true },
    });
    if (!receipt) throw new NotFoundException('領収書が見つかりません');
    return receipt;
  }

  async updatePdfUrl(id: string, pdfUrl: string) {
    return this.prisma.receipt.update({ where: { id }, data: { pdfUrl, sentAt: new Date() } });
  }

  private async generateReceiptNumber(tenantId: string): Promise<string> {
    const count = await this.prisma.receipt.count({ where: { tenantId } });
    const prefix = tenantId.substring(0, 4).toUpperCase();
    const date = new Date().toISOString().slice(0, 7).replace('-', '');
    return `RCP-${prefix}-${date}-${String(count + 1).padStart(4, '0')}`;
  }
}
