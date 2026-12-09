import cors from "cors";
import express from "express";
import helmet from "helmet";
import { testDatabaseConnection } from "./config/db";
import { env } from "./config/env";
import { sessionMiddleware } from "./config/session";
import { errorHandler, notFoundHandler } from "./middleware/error.middleware";
import { authRouter } from "./modules/auth/auth.routes";

export const app = express();

if (env.NODE_ENV === "production") {
  app.set("trust proxy", 1);
}

app.use(helmet());
app.use(
  cors({
    origin: env.FRONTEND_URL,
    credentials: true,
  })
);
app.use(express.json({ limit: "1mb" }));
app.use(sessionMiddleware);

app.get("/api/v1/health", async (_req, res) => {
  try {
    await testDatabaseConnection();
    res.status(200).json({
      status: "ok",
      service: "exploreworld-backend",
      environment: env.NODE_ENV,
      database: "connected",
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    console.error("[Health Check] Database error:", err);
    res.status(503).json({
      status: "error",
      service: "exploreworld-backend",
      environment: env.NODE_ENV,
      database: "disconnected",
      timestamp: new Date().toISOString(),
    });
  }
});

app.use("/api/v1/auth", authRouter);

app.use(notFoundHandler);
app.use(errorHandler);
