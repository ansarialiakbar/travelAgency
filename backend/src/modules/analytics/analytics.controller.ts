import type { NextFunction, Request, Response } from "express";
import type { GetAnalyticsQuery } from "./analytics.schema";
import { getDashboardAnalytics } from "./analytics.service";

export async function getDashboardAnalyticsHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const query = req.query as unknown as GetAnalyticsQuery;
    const analytics = await getDashboardAnalytics(query);
    res.status(200).json({ status: "ok", analytics });
  } catch (err) {
    next(err);
  }
}
