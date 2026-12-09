import { Router } from "express";
import rateLimit from "express-rate-limit";
import { requireAuth } from "../../middleware/auth.middleware";
import { validateRequest } from "../../middleware/validate.middleware";
import { loginHandler, logoutHandler, meHandler } from "./auth.controller";
import { loginBodySchema } from "./auth.schema";

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    status: "error",
    message: "Too many login attempts. Please try again after 15 minutes.",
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
