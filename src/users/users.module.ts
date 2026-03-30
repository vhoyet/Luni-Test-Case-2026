import { forwardRef, Module } from '@nestjs/common';
import { PricingModule } from '../pricing/pricing.module';
import { SeriesModule } from '../series/series.module';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';
import { UsersStore } from './users.store';

@Module({
  imports: [forwardRef(() => SeriesModule), PricingModule],
  controllers: [UsersController],
  providers: [UsersStore, UsersService],
  exports: [UsersStore, UsersService],
})
export class UsersModule {}
