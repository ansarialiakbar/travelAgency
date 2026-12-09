import { Router } from "express";
import { validateRequest } from "../../middleware/validate.middleware";
import { uuidParamSchema } from "../../utils/schemas";
import {
  createTestimonialHandler,
  deleteTestimonialHandler,
  listAdminTestimonialsHandler,
  listPublicTestimonialsHandler,
  updateTestimonialHandler,
} from "./testimonials.controller";
import {
  createTestimonialBodySchema,
  listTestimonialsQuerySchema,
  updateTestimonialBodySchema,
} from "./testimonials.schema";

export const publicTestimonialsRouter = Router();
publicTestimonialsRouter.get(
  "/",
  validateRequest({ query: listTestimonialsQuerySchema }),
  listPublicTestimonialsHandler
);

export const adminTestimonialsRouter = Router();
adminTestimonialsRouter.get("/", listAdminTestimonialsHandler);
adminTestimonialsRouter.post(
  "/",
  validateRequest({ body: createTestimonialBodySchema }),
  createTestimonialHandler
);
adminTestimonialsRouter.patch(
  "/:id",
  validateRequest({
    params: uuidParamSchema,
    body: updateTestimonialBodySchema,
  }),
  updateTestimonialHandler
);
adminTestimonialsRouter.delete(
  "/:id",
  validateRequest({ params: uuidParamSchema }),
  deleteTestimonialHandler
);
