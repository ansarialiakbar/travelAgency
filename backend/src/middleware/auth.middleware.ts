import type { NextFunction, Request, Response } from "express";
import { getActiveUserById } from "../modules/auth/auth.service";

export async function requireAuth(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const userId = req.session?.userId;
    if (!userId) {
      res.status(401).json({
        success: false,
        message: "Authentication required",
        errors: {},
      });
      return;
    }

    const user = await getActiveUserById(userId);
    if (!user) {
      req.session.destroy(() => undefined);
      res.status(401).json({
        success: false,
        message: "Session is invalid or user is inactive",
        errors: {},
      });
      return;
    }

    req.currentUser = user;
    next();
  } catch (err) {
    next(err);
  }
}

export function requireRole(...allowedRoles: string[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.currentUser) {
      res.status(401).json({
        success: false,
        message: "Authentication required",
        errors: {},
      });
      return;
    }

    if (!allowedRoles.includes(req.currentUser.role)) {
      res.status(403).json({
        success: false,
        message: "Insufficient role permissions",
        errors: {},
      });
      return;
    }

    next();
  };
}

export const requireAdmin = requireRole("admin");
