import { Router } from "express";
import { validateRequest } from "../../middleware/validate.middleware";
import {
  getPublicSiteSettingsHandler,
  getSiteSettingsHandler,
  updateSiteSettingsHandler,
} from "./settings.controller";
import { updateSiteSettingsBodySchema } from "./settings.schema";

export const publicSettingsRouter = Router();
publicSettingsRouter.get("/", getPublicSiteSettingsHandler);
publicSettingsRouter.get("/public", getPublicSiteSettingsHandler);

export const adminSettingsRouter = Router();
adminSettingsRouter.get("/", getSiteSettingsHandler);
adminSettingsRouter.patch(
  "/",
  validateRequest({ body: updateSiteSettingsBodySchema }),
  updateSiteSettingsHandler
);
