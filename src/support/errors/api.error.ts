import { HttpException, HttpStatus } from '@nestjs/common';
import { API_ERROR_DEFINITIONS } from './error-definitions';
import { ApiErrorCode } from './error-codes';

export interface ApiErrorContext {
  userId?: string;
  seriesId?: string;
  episodeId?: string;
}

export class ApiError extends HttpException {
  constructor(
    code: ApiErrorCode,
    message: string,
    context?: ApiErrorContext,
    status: HttpStatus = HttpStatus.BAD_REQUEST,
  ) {
    super({ code, message, context }, status);
  }
}

export function createApiError(
  code: ApiErrorCode,
  overrides?: {
    message?: string;
    status?: HttpStatus;
    context?: ApiErrorContext;
  },
): ApiError {
  const definition = API_ERROR_DEFINITIONS[code];

  return new ApiError(
    code,
    overrides?.message ?? definition.defaultMessage,
    overrides?.context,
    overrides?.status ?? definition.status,
  );
}
