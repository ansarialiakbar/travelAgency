import { Router } from "express";
import { validateRequest } from "../../middleware/validate.middleware";
import { slugParamSchema, uuidParamSchema } from "../../utils/schemas";
import {
  createDestinationHandler,
  deleteDestinationHandler,
  getAdminDestinationByIdHandler,
  getPublicDestinationBySlugHandler,
  listAdminDestinationsHandler,
  listPublicDestinationsHandler,
  updateDestinationHandler,
} from "./destinations.controller";
import {
  createDestinationBodySchema,
  listDestinationsQuerySchema,
  updateDestinationBodySchema,
} from "./destinations.schema";

export const publicDestinationsRouter = Router();
publicDestinationsRouter.get(
  "/",
  validateRequest({ query: listDestinationsQuerySchema }),
  listPublicDestinationsHandler
);
publicDestinationsRouter.get(
  "/:slug",
  validateRequest({ params: slugParamSchema }),
  getPublicDestinationBySlugHandler
);

export const adminDestinationsRouter = Router();
adminDestinationsRouter.get("/", listAdminDestinationsHandler);
adminDestinationsRouter.get(
  "/:id",
  validateRequest({ params: uuidParamSchema }),
  getAdminDestinationByIdHandler
);
adminDestinationsRouter.post(
  "/",
  validateRequest({ body: createDestinationBodySchema }),
  createDestinationHandler
);
adminDestinationsRouter.patch(
  "/:id",
  validateRequest({
    params: uuidParamSchema,
    body: updateDestinationBodySchema,
  }),
  updateDestinationHandler
);
adminDestinationsRouter.delete(
  "/:id",
  validateRequest({ params: uuidParamSchema }),
  deleteDestinationHandler
);
