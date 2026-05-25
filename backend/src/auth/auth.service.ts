import { Injectable, UnauthorizedException, ConflictException } from '@nestjs/common';
import * as admin from 'firebase-admin';
import { PrismaService } from '../prisma/prisma.service';
import { UserRole } from '@prisma/client';

@Injectable()
export class AuthService {
  constructor(private readonly prisma: PrismaService) {}

  // Firebase UIDでユーザーを作成・登録
  async registerUser(firebaseUid: string, email: string, name: string, role: UserRole, tenantId?: string) {
    const existing = await this.prisma.user.findUnique({ where: { firebaseUid } });
    if (existing) throw new ConflictException('既に登録済みのユーザーです');

    return this.prisma.user.create({
      data: { firebaseUid, email, name, role, tenantId },
      include: { tenant: true },
    });
  }

  // Firebaseトークン検証してDBユーザー取得
  async verifyAndGetUser(token: string) {
    try {
      const decoded = await admin.auth().verifyIdToken(token);
      const user = await this.prisma.user.findUnique({
        where: { firebaseUid: decoded.uid },
        include: { tenant: true },
      });
      if (!user) throw new UnauthorizedException('ユーザーが見つかりません');
      return user;
    } catch {
      throw new UnauthorizedException('無効なトークンです');
    }
  }
}
