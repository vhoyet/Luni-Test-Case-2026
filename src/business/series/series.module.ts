import { forwardRef, Module } from '@nestjs/common';
import { PricingModule } from '../pricing/pricing.module';
import { DataAccessModule } from '../../support/data-access/data-access.module';
import { SeriesController } from './series.controller';
import { SeriesService } from './series.service';
import { SeriesStore } from './series.store';
import { UsersModule } from '../users/users.module';

@Module({
  imports: [DataAccessModule, PricingModule, forwardRef(() => UsersModule)],
  controllers: [SeriesController],
  providers: [SeriesStore, SeriesService],
  exports: [SeriesStore, SeriesService],
})
export class SeriesModule {}
