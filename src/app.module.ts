import { Module } from '@nestjs/common';
import { PricingModule } from './pricing/pricing.module';
import { SeriesModule } from './series/series.module';
import { UsersModule } from './users/users.module';

@Module({
  imports: [PricingModule, SeriesModule, UsersModule],
})
export class AppModule {}
