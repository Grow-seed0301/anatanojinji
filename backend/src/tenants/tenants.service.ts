import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateTenantDto } from './dto/create-tenant.dto';
import { UpdateTenantDto } from './dto/update-tenant.dto';
import { UserRole } from '@prisma/client';

@Injectable()
export class TenantsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateTenantDto) {
    return this.prisma.tenant.create({ data: dto });
  }

  // システム管理者用：全テナント取得
  async findAll() {
    return this.prisma.tenant.findMany({
      include: { _count: { select: { users: true, applications: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  // テナントIDで1件取得（権限チェック付き）
  async findOne(id: string, requestUser: any) {
    if (requestUser.role !== UserRole.SYSTEM_ADMIN && requestUser.tenantId !== id) {
      throw new ForbiddenException('このテナントへのアクセス権限がありません');
    }

    const tenant = await this.prisma.tenant.findUnique({
      where: { id },
      include: {
        users: { select: { id: true, name: true, email: true, role: true, isActive: true } },
        pricePlans: true,
        _count: { select: { applications: true, invoices: true } },
      },
    });

    if (!tenant) throw new NotFoundException('テナントが見つかりません');
    return tenant;
  }

  async update(id: string, dto: UpdateTenantDto, requestUser: any) {
    if (requestUser.role !== UserRole.SYSTEM_ADMIN && requestUser.tenantId !== id) {
      throw new ForbiddenException('更新権限がありません');
    }

    return this.prisma.tenant.update({ where: { id }, data: dto });
  }

  async deactivate(id: string) {
    return this.prisma.tenant.update({ where: { id }, data: { isActive: false } });
  }
}
