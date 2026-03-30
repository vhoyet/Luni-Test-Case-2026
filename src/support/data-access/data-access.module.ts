import { Module } from '@nestjs/common';
import { JsonDataService } from './json-data.service';

@Module({
  providers: [JsonDataService],
  exports: [JsonDataService],
})
export class DataAccessModule {}
