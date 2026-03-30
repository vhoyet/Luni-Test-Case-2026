import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { UnlockBatchDto } from './dto/unlock-batch.dto';
import { UnlockEpisodeDto } from './dto/unlock-episode.dto';
import { UsersService } from './users.service';

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Post(':userId/unlock')
  unlockEpisode(
    @Param('userId') userId: string,
    @Body() body: UnlockEpisodeDto,
  ) {
    return this.usersService.unlockEpisode(userId, body.episodeId);
  }

  @Post(':userId/unlock-batch')
  unlockBatch(
    @Param('userId') userId: string,
    @Body() body: UnlockBatchDto,
  ) {
    return this.usersService.unlockBatch(userId, body.seriesId);
  }

  @Get(':userId/next')
  getNextEpisodes(@Param('userId') userId: string) {
    return this.usersService.getNextEpisodes(userId);
  }
}
