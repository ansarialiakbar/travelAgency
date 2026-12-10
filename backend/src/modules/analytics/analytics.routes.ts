import { Router } from "express";
import { validateRequest } from "../../middleware/validate.middleware";
import { getDashboardAnalyticsHandler } from "./analytics.controller";
import { getAnalyticsQuerySchema } from "./analytics.schema";

export const adminAnalyticsRouter = Router();

adminAnalyticsRouter.get(
  "/",
  validateRequest({ query: getAnalyticsQuerySchema }),
  getDashboardAnalyticsHandler
);
