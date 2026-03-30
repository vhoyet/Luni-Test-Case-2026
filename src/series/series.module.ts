import { forwardRef, Module } from '@nestjs/common';
import { PricingModule } from '../pricing/pricing.module';
import { SeriesController } from './series.controller';
import { SeriesService } from './series.service';
import { SeriesStore } from './series.store';
import { UsersModule } from '../users/users.module';

@Module({
  imports: [PricingModule, forwardRef(() => UsersModule)],
  controllers: [SeriesController],
  providers: [SeriesStore, SeriesService],
  exports: [SeriesStore, SeriesService],
})
export class SeriesModule {}
