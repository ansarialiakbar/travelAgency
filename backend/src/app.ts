import cors from "cors";
import express from "express";
import helmet from "helmet";
import { testDatabaseConnection } from "./config/db";
import { env } from "./config/env";
import { sessionMiddleware } from "./config/session";
import { csrfProtection } from "./middleware/csrf.middleware";
import { errorHandler, notFoundHandler } from "./middleware/error.middleware";
import { v1Router } from "./routes/v1.routes";

export const app = express();

if (env.NODE_ENV === "production") {
  app.set("trust proxy", 1);
}

const allowedCorsOrigins = env.FRONTEND_URL.split(",")
  .map((item) => item.trim())
  .filter(Boolean);

app.use(helmet());
app.use(
  cors({
    origin: allowedCorsOrigins.length === 1 ? allowedCorsOrigins[0] : allowedCorsOrigins,
    credentials: true,
  })
);
app.use(express.json({ limit: "1mb" }));

// Health check runs before session middleware so probes avoid session table lookups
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

app.use(sessionMiddleware);
app.use(csrfProtection);
app.use("/api/v1", v1Router);

app.use(notFoundHandler);
app.use(errorHandler);
