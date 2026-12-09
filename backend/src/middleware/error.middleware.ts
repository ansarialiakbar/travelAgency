import type { NextFunction, Request, Response } from "express";
import { env } from "../config/env";

export class AppError extends Error {
  public readonly statusCode: number;

  constructor(message: string, statusCode = 500) {
    super(message);
    this.name = "AppError";
    this.statusCode = statusCode;
  }
}

interface PgErrorLike extends Error {
  code?: string;
  detail?: string;
}

export function notFoundHandler(req: Request, res: Response): void {
  res.status(404).json({
    status: "error",
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
}

export function errorHandler(
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err instanceof SyntaxError && "body" in err) {
    res.status(400).json({
      status: "error",
      message: "Invalid JSON request body",
    });
    return;
  }

  const pgErr = err as PgErrorLike;

  if (pgErr.code === "23505") {
    res.status(409).json({
      status: "error",
      message: "A record with this unique identifier already exists",
    });
    return;
  }

  if (pgErr.code === "23503") {
    res.status(400).json({
      status: "error",
      message: "Referenced record does not exist",
    });
    return;
  }

  const statusCode = err instanceof AppError ? err.statusCode : 500;
  const message =
    statusCode === 500 && env.NODE_ENV === "production"
      ? "Internal server error"
      : err.message || "Internal server error";

  if (statusCode >= 500) {
    console.error("[Server Error]", err);
  }

  res.status(statusCode).json({
    status: "error",
    message,
  });
}
