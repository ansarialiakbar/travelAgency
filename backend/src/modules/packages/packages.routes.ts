import { Router } from "express";
import { validateRequest } from "../../middleware/validate.middleware";
import { slugParamSchema, uuidParamSchema } from "../../utils/schemas";
import {
  createPackageHandler,
  createPackageItineraryDayHandler,
  deletePackageHandler,
  deletePackageItineraryDayHandler,
  getAdminPackageByIdHandler,
  getPublicPackageBySlugHandler,
  listAdminPackagesHandler,
  listPackageItineraryHandler,
  listPublicPackagesHandler,
  reorderPackageItineraryHandler,
  updatePackageHandler,
  updatePackageItineraryDayHandler,
  updatePackageStatusHandler,
} from "./packages.controller";
import {
  createItineraryDayBodySchema,
  createPackageBodySchema,
  listAdminPackagesQuerySchema,
  listPublicPackagesQuerySchema,
  packageDayParamSchema,
  reorderItineraryBodySchema,
  updateItineraryDayBodySchema,
  updatePackageBodySchema,
  updatePackageStatusBodySchema,
} from "./packages.schema";

export const publicPackagesRouter = Router();
publicPackagesRouter.get(
  "/",
  validateRequest({ query: listPublicPackagesQuerySchema }),
  listPublicPackagesHandler
);
publicPackagesRouter.get(
  "/:slug",
  validateRequest({ params: slugParamSchema }),
  getPublicPackageBySlugHandler
);

export const adminPackagesRouter = Router();
adminPackagesRouter.get(
  "/",
  validateRequest({ query: listAdminPackagesQuerySchema }),
  listAdminPackagesHandler
);
adminPackagesRouter.get(
  "/:id",
  validateRequest({ params: uuidParamSchema }),
  getAdminPackageByIdHandler
);
adminPackagesRouter.post(
  "/",
  validateRequest({ body: createPackageBodySchema }),
  createPackageHandler
);
adminPackagesRouter.patch(
  "/:id",
  validateRequest({
    params: uuidParamSchema,
    body: updatePackageBodySchema,
  }),
  updatePackageHandler
);
adminPackagesRouter.patch(
  "/:id/status",
  validateRequest({
    params: uuidParamSchema,
    body: updatePackageStatusBodySchema,
  }),
  updatePackageStatusHandler
);
adminPackagesRouter.delete(
  "/:id",
  validateRequest({ params: uuidParamSchema }),
  deletePackageHandler
);
adminPackagesRouter.get(
  "/:id/itinerary",
  validateRequest({ params: uuidParamSchema }),
  listPackageItineraryHandler
);
adminPackagesRouter.post(
  "/:id/itinerary",
  validateRequest({
    params: uuidParamSchema,
    body: createItineraryDayBodySchema,
  }),
  createPackageItineraryDayHandler
);
adminPackagesRouter.put(
  "/:id/itinerary/reorder",
  validateRequest({
    params: uuidParamSchema,
    body: reorderItineraryBodySchema,
  }),
  reorderPackageItineraryHandler
);
adminPackagesRouter.patch(
  "/:id/itinerary/:dayId",
  validateRequest({
    params: packageDayParamSchema,
    body: updateItineraryDayBodySchema,
  }),
  updatePackageItineraryDayHandler
);
adminPackagesRouter.delete(
  "/:id/itinerary/:dayId",
  validateRequest({ params: packageDayParamSchema }),
  deletePackageItineraryDayHandler
);
