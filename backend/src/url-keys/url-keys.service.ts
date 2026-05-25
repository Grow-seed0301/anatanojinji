import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateUrlKeyDto } from './dto/create-url-key.dto';
import { UrlKeyType } from '@prisma/client';
import { v4 as uuidv4 } from 'uuid';

@Injectable()
export class UrlKeysService {
  constructor(private readonly prisma: PrismaService) {}

  async create(tenantId: string, dto: CreateUrlKeyDto) {
    const slug = dto.slug || this.generateSlug(tenantId, dto.userId);

    const existing = await this.prisma.urlKey.findUnique({ where: { slug } });
    if (existing) throw new ConflictException('このスラッグは既に使用されています');

    return this.prisma.urlKey.create({
      data: { tenantId, userId: dto.userId, slug, type: dto.type },
      include: { tenant: true, user: true },
    });
  }

  async findByTenant(tenantId: string) {
    return this.prisma.urlKey.findMany({
      where: { tenantId },
      include: {
        user: { select: { id: true, name: true, email: true } },
        _count: { select: { applications: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  // 公開フォーム用：スラッグからテナント情報を取得
  async findBySlug(slug: string) {
    const urlKey = await this.prisma.urlKey.findUnique({
      where: { slug, isActive: true },
      include: {
        tenant: {
          select: {
            id: true,
            name: true,
            logoUrl: true,
            calendarUrl: true,
            bankName: true,
            bankBranch: true,
            bankAccountType: true,
            bankAccountNumber: true,
            bankAccountName: true,
          },
        },
        user: { select: { id: true, name: true } },
      },
    });

    if (!urlKey) throw new NotFoundException('フォームが見つかりません');
    return urlKey;
  }

  async deactivate(id: string, tenantId: string) {
    return this.prisma.urlKey.update({
      where: { id, tenantId },
      data: { isActive: false },
    });
  }

  private generateSlug(tenantId: string, userId?: string): string {
    // テナントIDの先頭8文字 + ランダム6文字
    const prefix = tenantId.substring(0, 8);
    const random = uuidv4().replace(/-/g, '').substring(0, 6);
    return userId ? `${prefix}-${userId.substring(0, 4)}-${random}` : `${prefix}-${random}`;
  }
}
