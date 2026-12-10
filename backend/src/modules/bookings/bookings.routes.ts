import { Router } from "express";
import { validateRequest } from "../../middleware/validate.middleware";
import { uuidParamSchema } from "../../utils/schemas";
import {
  addBookingPaymentHandler,
  createBookingHandler,
  downloadBookingConfirmationPdfHandler,
  getAdminBookingByIdHandler,
  getAdminBookingStatsHandler,
  listAdminBookingsHandler,
  listBookingPaymentsHandler,
  updateAdminBookingHandler,
  updateAdminBookingStatusHandler,
} from "./bookings.controller";
import {
  createBookingBodySchema,
  createBookingPaymentBodySchema,
  listAdminBookingsQuerySchema,
  updateBookingBodySchema,
  updateBookingStatusBodySchema,
} from "./bookings.schema";

export const adminBookingsRouter = Router();

adminBookingsRouter.get("/stats", getAdminBookingStatsHandler);

adminBookingsRouter.get(
  "/",
  validateRequest({ query: listAdminBookingsQuerySchema }),
  listAdminBookingsHandler
);

adminBookingsRouter.post(
  "/",
  validateRequest({ body: createBookingBodySchema }),
  createBookingHandler
);

adminBookingsRouter.get(
  "/:id",
  validateRequest({ params: uuidParamSchema }),
  getAdminBookingByIdHandler
);

adminBookingsRouter.patch(
  "/:id",
  validateRequest({
    params: uuidParamSchema,
    body: updateBookingBodySchema,
  }),
  updateAdminBookingHandler
);

adminBookingsRouter.patch(
  "/:id/status",
  validateRequest({
    params: uuidParamSchema,
    body: updateBookingStatusBodySchema,
  }),
  updateAdminBookingStatusHandler
);

adminBookingsRouter.get(
  "/:id/payments",
  validateRequest({ params: uuidParamSchema }),
  listBookingPaymentsHandler
);

adminBookingsRouter.post(
  "/:id/payments",
  validateRequest({
    params: uuidParamSchema,
    body: createBookingPaymentBodySchema,
  }),
  addBookingPaymentHandler
);

adminBookingsRouter.get(
  "/:id/pdf",
  validateRequest({ params: uuidParamSchema }),
  downloadBookingConfirmationPdfHandler
);
