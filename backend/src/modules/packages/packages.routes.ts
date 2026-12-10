import { Router } from "express";
import { validateRequest } from "../../middleware/validate.middleware";
import { slugParamSchema, uuidParamSchema } from "../../utils/schemas";
import {
  createPackageHandler,
  deletePackageHandler,
  getAdminPackageByIdHandler,
  getPublicPackageBySlugHandler,
  listAdminPackagesHandler,
  listPublicPackagesHandler,
  updatePackageHandler,
  updatePackageStatusHandler,
} from "./packages.controller";
import {
  createPackageBodySchema,
  listAdminPackagesQuerySchema,
  listPublicPackagesQuerySchema,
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
