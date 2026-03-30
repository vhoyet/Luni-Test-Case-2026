import { Controller, Get, Inject, Param, forwardRef } from '@nestjs/common';
import { SeriesService, SeriesFeedView } from './series.service';
import { UsersService } from '../users/users.service';

@Controller('users/:userId/series')
export class SeriesController {
  constructor(
    @Inject(forwardRef(() => UsersService))
    private readonly usersService: UsersService,
    private readonly seriesService: SeriesService,
  ) {}

  @Get(':seriesId/feed')
  getFeed(
    @Param('userId') userId: string,
    @Param('seriesId') seriesId: string,
  ): SeriesFeedView {
    const user = this.usersService.getUserOrFail(userId);
    return this.seriesService.getFeedForUser(user, seriesId);
  }
}
