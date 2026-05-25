import { Injectable, NotFoundException, ForbiddenException, ConflictException } from '@nestjs/common';
import * as admin from 'firebase-admin';
import { PrismaService } from '../prisma/prisma.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UserRole } from '@prisma/client';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  // テナント内の担当者一覧
  async findByTenant(tenantId: string) {
    return this.prisma.user.findMany({
      where: { tenantId },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        isActive: true,
        createdAt: true,
        _count: { select: { urlKeys: true, applications: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  // 担当者を招待・作成
  async create(tenantId: string, dto: CreateUserDto) {
    const existing = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (existing) throw new ConflictException('このメールアドレスは既に登録されています');

    // Firebase ユーザー作成
    const firebaseUser = await admin.auth().createUser({
      email: dto.email,
      displayName: dto.name,
      password: dto.password || this.generateTempPassword(),
    });

    // パスワード再設定メールを送信
    await admin.auth().generatePasswordResetLink(dto.email);

    return this.prisma.user.create({
      data: {
        firebaseUid: firebaseUser.uid,
        email: dto.email,
        name: dto.name,
        role: dto.role,
        tenantId,
      },
    });
  }

  async updateRole(id: string, role: UserRole, requestUser: any) {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) throw new NotFoundException('ユーザーが見つかりません');
    if (user.tenantId !== requestUser.tenantId) throw new ForbiddenException('権限がありません');
    // SYSTEM_ADMINへの変更は不可
    if (role === UserRole.SYSTEM_ADMIN) throw new ForbiddenException('システム管理者への変更は不可です');

    return this.prisma.user.update({ where: { id }, data: { role } });
  }

  async deactivate(id: string, requestUser: any) {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) throw new NotFoundException('ユーザーが見つかりません');
    if (user.tenantId !== requestUser.tenantId) throw new ForbiddenException('権限がありません');

    // Firebase でも無効化
    await admin.auth().updateUser(user.firebaseUid, { disabled: true });

    return this.prisma.user.update({ where: { id }, data: { isActive: false } });
  }

  async reactivate(id: string, requestUser: any) {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) throw new NotFoundException('ユーザーが見つかりません');
    if (user.tenantId !== requestUser.tenantId) throw new ForbiddenException('権限がありません');

    await admin.auth().updateUser(user.firebaseUid, { disabled: false });

    return this.prisma.user.update({ where: { id }, data: { isActive: true } });
  }

  // プロフィール更新（本人のみ）
  async updateProfile(id: string, name: string, requestUser: any) {
    if (requestUser.id !== id) throw new ForbiddenException('他のユーザーは更新できません');
    return this.prisma.user.update({ where: { id }, data: { name } });
  }

  private generateTempPassword(): string {
    return Math.random().toString(36).slice(-8) + 'Aa1!';
  }
}
