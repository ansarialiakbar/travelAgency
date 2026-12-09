import { Router } from "express";
import rateLimit from "express-rate-limit";
import { validateRequest } from "../../middleware/validate.middleware";
import { uuidParamSchema } from "../../utils/schemas";
import {
  createEnquiryHandler,
  deleteAdminEnquiryHandler,
  getAdminEnquiryByIdHandler,
  getAdminEnquiryStatsHandler,
  listAdminEnquiriesHandler,
  updateAdminEnquiryHandler,
} from "./enquiries.controller";
import {
  createEnquiryBodySchema,
  listAdminEnquiriesQuerySchema,
  updateEnquiryBodySchema,
} from "./enquiries.schema";

const enquirySubmissionLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    status: "error",
    message:
      "Too many enquiry submissions from this device. Please try again later or chat with us on WhatsApp.",
  },
});

export const publicEnquiriesRouter = Router();
publicEnquiriesRouter.post(
  "/",
  enquirySubmissionLimiter,
  validateRequest({ body: createEnquiryBodySchema }),
  createEnquiryHandler
);

export const adminEnquiriesRouter = Router();
adminEnquiriesRouter.get("/stats", getAdminEnquiryStatsHandler);
adminEnquiriesRouter.get(
  "/",
  validateRequest({ query: listAdminEnquiriesQuerySchema }),
  listAdminEnquiriesHandler
);
adminEnquiriesRouter.get(
  "/:id",
  validateRequest({ params: uuidParamSchema }),
  getAdminEnquiryByIdHandler
);
adminEnquiriesRouter.patch(
  "/:id",
  validateRequest({
    params: uuidParamSchema,
    body: updateEnquiryBodySchema,
  }),
  updateAdminEnquiryHandler
);
adminEnquiriesRouter.delete(
  "/:id",
  validateRequest({ params: uuidParamSchema }),
  deleteAdminEnquiryHandler
);
