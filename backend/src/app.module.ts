import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import * as admin from 'firebase-admin';

import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { TenantsModule } from './tenants/tenants.module';
import { UrlKeysModule } from './url-keys/url-keys.module';
import { ApplicationsModule } from './applications/applications.module';
import { DiagnosesModule } from './diagnoses/diagnoses.module';
import { InvoicesModule } from './invoices/invoices.module';
import { ReceiptsModule } from './receipts/receipts.module';
import { PdfModule } from './pdf/pdf.module';
import { MailModule } from './mail/mail.module';
import { UsersModule } from './users/users.module';
import { FirebaseAuthGuard } from './auth/firebase-auth.guard';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    AuthModule,
    TenantsModule,
    UrlKeysModule,
    ApplicationsModule,
    DiagnosesModule,
    InvoicesModule,
    ReceiptsModule,
    PdfModule,
    MailModule,
    UsersModule,
  ],
  providers: [
    // 全ルートにFirebase認証を適用（@Public()で除外可能）
    {
      provide: APP_GUARD,
      useClass: FirebaseAuthGuard,
    },
  ],
})
export class AppModule {
  constructor() {
    // Firebase Admin SDK 初期化
    if (!admin.apps.length) {
      admin.initializeApp({
        credential: admin.credential.cert({
          projectId: process.env.FIREBASE_PROJECT_ID,
          privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
          clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
        }),
      });
    }
  }
}
