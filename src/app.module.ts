import { Module } from '@nestjs/common';
import { PricingModule } from './business/pricing/pricing.module';
import { SeriesModule } from './business/series/series.module';
import { UsersModule } from './business/users/users.module';
import { DataAccessModule } from './support/data-access/data-access.module';

@Module({
  imports: [DataAccessModule, PricingModule, SeriesModule, UsersModule],
})
export class AppModule {}
