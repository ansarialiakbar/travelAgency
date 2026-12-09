import { Router } from "express";
import { validateRequest } from "../../middleware/validate.middleware";
import {
  getSiteSettingsHandler,
  updateSiteSettingsHandler,
} from "./settings.controller";
import { updateSiteSettingsBodySchema } from "./settings.schema";

export const publicSettingsRouter = Router();
publicSettingsRouter.get("/", getSiteSettingsHandler);

export const adminSettingsRouter = Router();
adminSettingsRouter.get("/", getSiteSettingsHandler);
adminSettingsRouter.patch(
  "/",
  validateRequest({ body: updateSiteSettingsBodySchema }),
  updateSiteSettingsHandler
);
