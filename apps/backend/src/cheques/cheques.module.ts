import { Module } from '@nestjs/common';
import { ChequesService } from './cheques.service';
import { ChequesController } from './cheques.controller';

@Module({
  controllers: [ChequesController],
  providers: [ChequesService],
})
export class ChequesModule {}
