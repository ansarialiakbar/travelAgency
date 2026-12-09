import { Router } from "express";
import rateLimit from "express-rate-limit";
import { requireAuth } from "../../middleware/auth.middleware";
import { validateRequest } from "../../middleware/validate.middleware";
import {
  changePasswordHandler,
  getCsrfTokenHandler,
  loginHandler,
  logoutHandler,
  meHandler,
} from "./auth.controller";
import { changePasswordBodySchema, loginBodySchema } from "./auth.schema";

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many login attempts. Please try again after 15 minutes.",
    errors: {},
  },
});

const passwordLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many password change attempts. Please try again later.",
    errors: {},
  },
});

export const authRouter = Router();

authRouter.post(
  "/login",
  loginLimiter,
  validateRequest({ body: loginBodySchema }),
  loginHandler
);
authRouter.post("/logout", logoutHandler);
authRouter.get("/me", requireAuth, meHandler);
authRouter.get("/csrf-token", requireAuth, getCsrfTokenHandler);
authRouter.post(
  "/change-password",
  requireAuth,
  passwordLimiter,
  validateRequest({ body: changePasswordBodySchema }),
  changePasswordHandler
);
