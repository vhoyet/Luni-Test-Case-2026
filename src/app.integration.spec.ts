import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from './app.module';

describe('HTTP integration', () => {
  let app: INestApplication;

  beforeEach(async () => {
    jest.useFakeTimers();

    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        transform: true,
        forbidNonWhitelisted: true,
      }),
    );

    await app.init();
  });

  afterEach(async () => {
    jest.useRealTimers();
    await app.close();
  });

  it('returns the personalized feed contract for a user and series', async () => {
    jest.setSystemTime(new Date('2025-03-05T10:00:00Z'));

    const response = await request(app.getHttpServer())
      .get('/users/user-1/series/series-1/feed')
      .expect(200);

    expect(response.body).toMatchObject({
      seriesId: 'series-1',
      seriesTitle: 'Le Piège',
      batchUnlockCost: 14,
    });
    expect(response.body.episodes).toHaveLength(5);
    expect(response.body.episodes.map((episode: { episodeId: string }) => episode.episodeId)).toEqual([
      'ep-101',
      'ep-102',
      'ep-103',
      'ep-104',
      'ep-105',
    ]);
    expect(response.body.episodes[3]).toMatchObject({
      episodeId: 'ep-104',
      status: 'locked',
      unlockCost: 10,
    });
  });

  it('returns a validation error when the unlock payload is invalid', async () => {
    const response = await request(app.getHttpServer())
      .post('/users/user-1/unlock')
      .send({})
      .expect(400);

    expect(response.body.message).toContain('episodeId must be a string');
  });

  it('returns the business error contract when the user does not exist', async () => {
    const response = await request(app.getHttpServer())
      .post('/users/missing-user/unlock')
      .send({ episodeId: 'ep-202' })
      .expect(404);

    expect(response.body).toMatchObject({
      code: 'USER_NOT_FOUND',
      message: 'The user does not exist.',
      context: {
        userId: 'missing-user',
      },
    });
  });
});
