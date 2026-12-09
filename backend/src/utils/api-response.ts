import type { Response } from "express";

export interface SuccessEnvelope<T, M = Record<string, unknown>> {
  success: true;
  message: string;
  data: T;
  meta: M;
}

export function sendSuccess<T, M = Record<string, unknown>>(
  res: Response,
  options: {
    statusCode?: number;
    message: string;
    data: T;
    meta?: M;
  }
): void {
  const { statusCode = 200, message, data, meta = {} as M } = options;
  res.status(statusCode).json({
    success: true,
    message,
    data,
    meta,
  } satisfies SuccessEnvelope<T, M>);
}
