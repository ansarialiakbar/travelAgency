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
        status: "error",
        message: "Authentication required",
      });
      return;
    }

    const user = await getActiveUserById(userId);
    if (!user) {
      req.session.destroy(() => undefined);
      res.status(401).json({
        status: "error",
        message: "Session is invalid or user is inactive",
      });
      return;
    }

    req.currentUser = user;
    next();
  } catch (err) {
    next(err);
  }
}

export function requireAdmin(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  if (!req.currentUser) {
    res.status(401).json({
      status: "error",
      message: "Authentication required",
    });
    return;
  }

  if (req.currentUser.role !== "admin") {
    res.status(403).json({
      status: "error",
      message: "Admin privileges required",
    });
    return;
  }

  next();
}
