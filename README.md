# MiniSeries Backend Test

NestJS backend implementation for the MiniSeries technical test.

## Stack

- TypeScript
- NestJS
- In-memory storage loaded from `data/catalog.json` and `data/users.json`

## Run

```bash
npm install
npm run start:dev
```

The API starts on `http://localhost:3000`.

## Architecture

The code lives under `src/` and is split between business modules and support modules:

- `src/business/users`
  - `users.controller.ts`
  - `users.service.ts`
  - `users.store.ts`
  - `dto/*`
- `src/business/series`
  - `series.controller.ts`
  - `series.service.ts`
  - `series.store.ts`
- `src/business/pricing`
  - pricing rules and happy-hour logic
- `src/support/entities`
  - shared entity and business types
- `src/support/data-access`
  - JSON seed loading for the in-memory stores
- `src/support/errors`
  - reusable cross-cutting helpers like API errors

### Design choices

- I chose NestJS for its clear module/controller/service structure, built-in dependency injection, and because it matches my most recent backend experience, which let me stay focused on code quality and maintainability.
- The JSON files are treated as startup seed data, and runtime mutations stay in memory only to match the exercise constraints.
- File loading is centralized in a dedicated data-access service so stores manage runtime state rather than filesystem concerns.
- The `controller / service / store` split keeps HTTP handling, business rules, and in-memory state access separated and easier to test.
- The `business` versus `support` folder split makes the boundary explicit between domain behavior and technical infrastructure.
- Pricing logic is centralized in `PricingService` because it is a reusable business rule shared by multiple flows.
- Business errors are typed and centralized so the API contract stays consistent and easier to validate.
- Most test coverage is unit-focused on business logic, with a few HTTP integration tests to validate Nest routing, request validation, and response serialization.

## Business rules covered

- Free episodes are always accessible.
- Premium episodes require coins.
- Single unlock respects sequential prerequisites.
- Batch unlock unlocks all remaining premium episodes in a series.
- Happy Hour applies only to single unlock pricing between `18:00` and `20:00` UTC.
- Feed responses expose the current unlock cost.

## Endpoints

### `GET /users/:userId/series/:seriesId/feed`

Returns the ordered series feed for a user.

Example response:

```json
{
  "seriesId": "series-1",
  "seriesTitle": "Le Piège",
  "episodes": [
    {
      "episodeId": "ep-101",
      "number": 1,
      "title": "L'appel",
      "durationSec": 120,
      "status": "free",
      "completedPercent": 100,
      "unlockCost": null
    }
  ],
  "batchUnlockCost": 14
}
```

### `POST /users/:userId/unlock`

Body:

```json
{
  "episodeId": "ep-104"
}
```

Example response:

```json
{
  "unlockedEpisode": "ep-104",
  "cost": 10,
  "newBalance": 40
}
```

Possible error codes:

- `EPISODE_NOT_FOUND`
- `ALREADY_UNLOCKED`
- `INSUFFICIENT_BALANCE`
- `PREREQUISITE_NOT_MET`
- `USER_NOT_FOUND`

### `POST /users/:userId/unlock-batch`

Body:

```json
{
  "seriesId": "series-1"
}
```

Example response:

```json
{
  "unlockedEpisodes": ["ep-104", "ep-105"],
  "costPerEpisode": 7,
  "totalCost": 14,
  "newBalance": 36
}
```

Possible error codes:

- `SERIES_NOT_FOUND`
- `NO_EPISODES_TO_UNLOCK`
- `INSUFFICIENT_BALANCE`
- `USER_NOT_FOUND`

### `GET /users/:userId/next`

Returns the next not-yet-completed episode for each series with user activity.

Example response:

```json
{
  "nextEpisodes": [
    {
      "seriesId": "series-1",
      "seriesTitle": "Le Piège",
      "episode": {
        "episodeId": "ep-103",
        "number": 3,
        "title": "Le doute",
        "status": "unlocked",
        "completedPercent": 45
      }
    }
  ]
}
```

## Scripts

- `npm run start:dev`: run the Nest app in watch mode
- `npm run build`: compile TypeScript to `dist/`
- `npm run test`: run the unit and integration test suite

## Status

This pass includes the API implementation, project structure, unit tests, and HTTP integration tests.
