import { Router } from "express";
import { requireOwner } from "../../middleware/auth.middleware";
import { validateRequest } from "../../middleware/validate.middleware";
import { uuidParamSchema } from "../../utils/schemas";
import {
  getAdminCustomerByIdHandler,
  getAdminCustomerHistoryHandler,
  listAdminCustomersHandler,
  updateAdminCustomerHandler,
} from "./customers.controller";
import {
  listCustomersQuerySchema,
  updateCustomerBodySchema,
} from "./customers.schema";

export const adminCustomersRouter = Router();

adminCustomersRouter.get(
  "/",
  validateRequest({ query: listCustomersQuerySchema }),
  listAdminCustomersHandler
);

adminCustomersRouter.get(
  "/:id",
  validateRequest({ params: uuidParamSchema }),
  getAdminCustomerByIdHandler
);

adminCustomersRouter.get(
  "/:id/history",
  validateRequest({ params: uuidParamSchema }),
  getAdminCustomerHistoryHandler
);

adminCustomersRouter.patch(
  "/:id",
  requireOwner,
  validateRequest({
    params: uuidParamSchema,
    body: updateCustomerBodySchema,
  }),
  updateAdminCustomerHandler
);
