import { Module } from '@nestjs/common';
import { UrlKeysController } from './url-keys.controller';
import { UrlKeysService } from './url-keys.service';

@Module({
  controllers: [UrlKeysController],
  providers: [UrlKeysService],
  exports: [UrlKeysService],
})
export class UrlKeysModule {}
