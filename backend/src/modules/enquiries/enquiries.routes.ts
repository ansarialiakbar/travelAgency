import { Router } from "express";
import rateLimit from "express-rate-limit";
import { requireOwner } from "../../middleware/auth.middleware";
import { validateRequest } from "../../middleware/validate.middleware";
import { uuidParamSchema } from "../../utils/schemas";
import {
  addEnquiryNoteHandler,
  createEnquiryHandler,
  deleteAdminEnquiryHandler,
  getAdminEnquiryByIdHandler,
  getAdminEnquiryStatsHandler,
  listAdminEnquiriesHandler,
  listAssignableAdminsHandler,
  listEnquiryNotesHandler,
  updateAdminEnquiryHandler,
} from "./enquiries.controller";
import {
  createEnquiryBodySchema,
  createEnquiryNoteBodySchema,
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
adminEnquiriesRouter.get("/assignees", requireOwner, listAssignableAdminsHandler);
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
  requireOwner,
  validateRequest({ params: uuidParamSchema }),
  deleteAdminEnquiryHandler
);
adminEnquiriesRouter.get(
  "/:id/notes",
  validateRequest({ params: uuidParamSchema }),
  listEnquiryNotesHandler
);
adminEnquiriesRouter.post(
  "/:id/notes",
  validateRequest({
    params: uuidParamSchema,
    body: createEnquiryNoteBodySchema,
  }),
  addEnquiryNoteHandler
);
