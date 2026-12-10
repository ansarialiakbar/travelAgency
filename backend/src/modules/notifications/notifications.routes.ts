import { Router } from "express";
import { validateRequest } from "../../middleware/validate.middleware";
import { uuidParamSchema } from "../../utils/schemas";
import {
  listNotificationsHandler,
  markAllNotificationsReadHandler,
  markNotificationReadHandler,
} from "./notifications.controller";

export const adminNotificationsRouter = Router();

adminNotificationsRouter.get("/", listNotificationsHandler);
adminNotificationsRouter.post("/read-all", markAllNotificationsReadHandler);
adminNotificationsRouter.patch(
  "/:id/read",
  validateRequest({ params: uuidParamSchema }),
  markNotificationReadHandler
);
