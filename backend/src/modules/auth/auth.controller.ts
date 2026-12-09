import type { NextFunction, Request, Response } from "express";
import { SESSION_COOKIE_NAME } from "../../config/session";
import { env } from "../../config/env";
import type { LoginBody } from "./auth.schema";
import { verifyUserCredentials } from "./auth.service";

export async function loginHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { email, password } = req.body as LoginBody;
    const user = await verifyUserCredentials(email, password);

    req.session.regenerate((regenerateErr) => {
      if (regenerateErr) {
        next(regenerateErr);
        return;
      }

      req.session.userId = user.id;
      req.session.role = user.role;

      req.session.save((saveErr) => {
        if (saveErr) {
          next(saveErr);
          return;
        }

        res.status(200).json({
          status: "ok",
          user,
        });
      });
    });
  } catch (err) {
    next(err);
  }
}

export function logoutHandler(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const clearOptions = {
    httpOnly: true,
    secure: env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
  };

  if (!req.session) {
    res.clearCookie(SESSION_COOKIE_NAME, clearOptions);
    res.status(200).json({
      status: "ok",
      message: "Logged out successfully",
    });
    return;
  }

  req.session.destroy((destroyErr) => {
    if (destroyErr) {
      next(destroyErr);
      return;
    }

    res.clearCookie(SESSION_COOKIE_NAME, clearOptions);
    res.status(200).json({
      status: "ok",
      message: "Logged out successfully",
    });
  });
}

export function meHandler(req: Request, res: Response): void {
  res.status(200).json({
    status: "ok",
    user: req.currentUser,
  });
}
