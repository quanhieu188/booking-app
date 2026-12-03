export type ErrorCode =
  | "BAD_REQUEST"
  | "UNAUTHORIZED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "CONFLICT"
  | "TOO_MANY_REQUESTS"
  | "VALIDATION_ERROR"
  | "INTERNAL_ERROR";

export function codeFromStatus(status: number): ErrorCode {
  switch (status) {
    case 400:
      return "BAD_REQUEST";
    case 401:
      return "UNAUTHORIZED";
    case 403:
      return "FORBIDDEN";
    case 404:
      return "NOT_FOUND";
    case 409:
      return "CONFLICT";
    case 429:
      return "TOO_MANY_REQUESTS";
    default:
      return status >= 500 ? "INTERNAL_ERROR" : "BAD_REQUEST";
  }
}

export class HttpError extends Error {
  status: number;
  code: ErrorCode;

  constructor(status: number, message: string, code: ErrorCode = codeFromStatus(status)) {
    super(message);
    this.status = status;
    this.code = code;
  }
}
