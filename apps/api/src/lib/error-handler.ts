import type { ErrorRequestHandler, RequestHandler } from "express";
import { ZodError } from "zod";
import { HttpError, codeFromStatus } from "./http-error.js";

export const notFoundHandler: RequestHandler = (_req, res) => {
  res.status(404).json({ error: "Route not found", code: "NOT_FOUND" });
};

// Phòng trường hợp schema ở package khác ném ZodError của một bản zod khác.
function isZodError(err: unknown): err is ZodError {
  return (
    err instanceof ZodError ||
    (typeof err === "object" && err !== null && (err as { name?: unknown }).name === "ZodError")
  );
}

// Lỗi do thư viện đọc body của Express (JSON sai cú pháp, body quá lớn...).
function bodyParserError(err: unknown): { status: number; message: string } | null {
  if (typeof err !== "object" || err === null) return null;
  const { status, type } = err as { status?: unknown; type?: unknown };
  if (typeof status !== "number" || status < 400 || status >= 500) return null;
  if (type === "entity.parse.failed") return { status, message: "Request body is not valid JSON" };
  if (type === "entity.too.large") return { status, message: "Request body is too large" };
  return { status, message: "Bad request" };
}

// Express nhận ra error handler nhờ có đủ 4 tham số, nên `_next` phải để đó dù không dùng.
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export const errorHandler: ErrorRequestHandler = (err, req, res, _next) => {
  if (isZodError(err)) {
    res.status(400).json({
      error: "Validation failed",
      code: "VALIDATION_ERROR",
      issues: err.issues.map((i) => ({ path: i.path.map(String).join("."), message: i.message })),
    });
    return;
  }

  if (err instanceof HttpError) {
    res.status(err.status).json({ error: err.message, code: err.code });
    return;
  }

  const clientError = bodyParserError(err);
  if (clientError) {
    res
      .status(clientError.status)
      .json({ error: clientError.message, code: codeFromStatus(clientError.status) });
    return;
  }

  console.error(`${req.method} ${req.originalUrl}`, err); // log kèm route để dễ tìm
  res.status(500).json({ error: "Internal server error", code: "INTERNAL_ERROR" });
};
