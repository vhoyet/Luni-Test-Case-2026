import { HttpStatus } from '@nestjs/common';
import { API_ERROR_CODES, ApiErrorCode } from './error-codes';

export interface ApiErrorDefinition {
  status: HttpStatus;
  defaultMessage: string;
}

export const API_ERROR_DEFINITIONS: Record<ApiErrorCode, ApiErrorDefinition> = {
  [API_ERROR_CODES.ALREADY_UNLOCKED]: {
    status: HttpStatus.BAD_REQUEST,
    defaultMessage: 'The episode is already unlocked or free.',
  },
  [API_ERROR_CODES.EPISODE_NOT_FOUND]: {
    status: HttpStatus.NOT_FOUND,
    defaultMessage: 'The episode does not exist.',
  },
  [API_ERROR_CODES.INSUFFICIENT_BALANCE]: {
    status: HttpStatus.BAD_REQUEST,
    defaultMessage: 'Insufficient coin balance.',
  },
  [API_ERROR_CODES.NO_EPISODES_TO_UNLOCK]: {
    status: HttpStatus.BAD_REQUEST,
    defaultMessage: 'All premium episodes are already unlocked.',
  },
  [API_ERROR_CODES.PREREQUISITE_NOT_MET]: {
    status: HttpStatus.BAD_REQUEST,
    defaultMessage: 'Previous episodes have not been completed or unlocked.',
  },
  [API_ERROR_CODES.SERIES_NOT_FOUND]: {
    status: HttpStatus.NOT_FOUND,
    defaultMessage: 'The series does not exist.',
  },
  [API_ERROR_CODES.USER_NOT_FOUND]: {
    status: HttpStatus.NOT_FOUND,
    defaultMessage: 'The user does not exist.',
  },
};
