export type JournalErrorCode =
  | 'EMPTY_LABEL'
  | 'LABEL_TOO_LONG'
  | 'HINT_TOO_LONG'
  | 'TOO_FEW_OPTIONS'
  | 'FUTURE_DATE'
  | 'INVALID_VALUE'
  | 'FIELD_ARCHIVED'
  | 'NOT_FOUND'
  | 'INVALID_EMAIL'
  | 'RATE_LIMITED'
  | 'SESSION_EXPIRED'
  | 'NETWORK'
  | 'UNKNOWN';

const MESSAGES: Record<JournalErrorCode, string> = {
  EMPTY_LABEL: 'Please give this field a name.',
  LABEL_TOO_LONG: 'That name is too long.',
  HINT_TOO_LONG: 'The hint can be at most 200 characters.',
  TOO_FEW_OPTIONS: 'Choice fields need at least 2 options.',
  FUTURE_DATE: "You can't fill in days that haven't happened yet.",
  INVALID_VALUE: "That answer doesn't fit this field.",
  FIELD_ARCHIVED: 'This field has been removed.',
  NOT_FOUND: "We couldn't find that.",
  INVALID_EMAIL: 'Please enter a valid email address.',
  RATE_LIMITED: 'Too many requests. Please wait a moment and try again.',
  SESSION_EXPIRED: 'Your session has ended. Please sign in again.',
  NETWORK: "You're offline or the server can't be reached.",
  UNKNOWN: 'Something went wrong. Please try again.',
};

export class JournalError extends Error {
  readonly code: JournalErrorCode;
  /** For RATE_LIMITED: seconds to wait, when known. */
  readonly retryAfter?: number;

  constructor(code: JournalErrorCode, message?: string, retryAfter?: number) {
    super(message ?? MESSAGES[code]);
    this.name = 'JournalError';
    this.code = code;
    this.retryAfter = retryAfter;
  }
}

export function errorMessage(error: unknown): string {
  if (error instanceof JournalError) return error.message;
  return MESSAGES.UNKNOWN;
}
