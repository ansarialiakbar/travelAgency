import crypto from "crypto";
import type { NextFunction, Request, Response } from "express";
import { env } from "../../config/env";
import { SESSION_COOKIE_NAME } from "../../config/session";
import type { ChangePasswordBody, LoginBody } from "./auth.schema";
import { changeUserPassword, verifyUserCredentials } from "./auth.service";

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
      req.session.csrfToken = crypto.randomBytes(32).toString("hex");

      req.session.save((saveErr) => {
        if (saveErr) {
          next(saveErr);
          return;
        }

        res.status(200).json({
          status: "ok",
          success: true,
          user,
          csrfToken: req.session.csrfToken,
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
      success: true,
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
      success: true,
      message: "Logged out successfully",
    });
  });
}

export function meHandler(req: Request, res: Response): void {
  res.status(200).json({
    status: "ok",
    success: true,
    user: req.currentUser,
  });
}

export function getCsrfTokenHandler(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  if (!req.session.csrfToken) {
    req.session.csrfToken = crypto.randomBytes(32).toString("hex");
    req.session.save((err) => {
      if (err) {
        next(err);
        return;
      }
      res.status(200).json({
        success: true,
        csrfToken: req.session.csrfToken,
      });
    });
    return;
  }

  res.status(200).json({
    success: true,
    csrfToken: req.session.csrfToken,
  });
}

export async function changePasswordHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const userId = req.currentUser!.id;
    const { currentPassword, newPassword } = req.body as ChangePasswordBody;

    await changeUserPassword(
      userId,
      currentPassword,
      newPassword,
      req.sessionID
    );

    req.session.regenerate((regenErr) => {
      if (regenErr) {
        next(regenErr);
        return;
      }

      req.session.userId = req.currentUser!.id;
      req.session.role = req.currentUser!.role;
      req.session.csrfToken = crypto.randomBytes(32).toString("hex");

      req.session.save((saveErr) => {
        if (saveErr) {
          next(saveErr);
          return;
        }

        res.status(200).json({
          success: true,
          message: "Password updated successfully",
          csrfToken: req.session.csrfToken,
        });
      });
    });
  } catch (err) {
    next(err);
  }
}
