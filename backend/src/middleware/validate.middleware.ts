import type { NextFunction, Request, Response } from "express";
import type { AnyZodObject, ZodError } from "zod";

interface ValidationSchemas {
  body?: AnyZodObject;
  params?: AnyZodObject;
  query?: AnyZodObject;
}

function formatZodError(error: ZodError): Record<string, string[]> {
  const formatted: Record<string, string[]> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "_root";
    if (!formatted[key]) {
      formatted[key] = [];
    }
    formatted[key].push(issue.message);
  }
  return formatted;
}

export function validateRequest(schemas: ValidationSchemas) {
  return (req: Request, res: Response, next: NextFunction): void => {
    try {
      if (schemas.body) {
        const result = schemas.body.safeParse(req.body);
        if (!result.success) {
          res.status(400).json({
            status: "error",
            message: "Validation failed",
            errors: formatZodError(result.error),
          });
          return;
        }
        req.body = result.data;
      }

      if (schemas.params) {
        const result = schemas.params.safeParse(req.params);
        if (!result.success) {
          res.status(400).json({
            status: "error",
            message: "Invalid route parameters",
            errors: formatZodError(result.error),
          });
          return;
        }
        req.params = result.data;
      }

      if (schemas.query) {
        const result = schemas.query.safeParse(req.query);
        if (!result.success) {
          res.status(400).json({
            status: "error",
            message: "Invalid query parameters",
            errors: formatZodError(result.error),
          });
          return;
        }
        req.query = result.data;
      }

      next();
    } catch (err) {
      next(err);
    }
  };
}
