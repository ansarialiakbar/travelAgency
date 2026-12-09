import type { NextFunction, Request, Response } from "express";
import { sendSuccess } from "../../utils/api-response";
import type { UpdateSiteSettingsBody } from "./settings.schema";
import { getSiteSettings, updateSiteSettings } from "./settings.service";

export async function getPublicSiteSettingsHandler(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const settings = await getSiteSettings();
    sendSuccess(res, {
      message: "Public settings fetched successfully",
      data: settings,
    });
  } catch (err) {
    next(err);
  }
}

export async function getSiteSettingsHandler(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const settings = await getSiteSettings();
    res.status(200).json({ status: "ok", settings });
  } catch (err) {
    next(err);
  }
}

export async function updateSiteSettingsHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const settings = await updateSiteSettings(
      req.body as UpdateSiteSettingsBody
    );
    res.status(200).json({ status: "ok", settings });
  } catch (err) {
    next(err);
  }
}
