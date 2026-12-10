import { Router } from "express";
import { requireAdmin, requireAuth } from "../middleware/auth.middleware";
import { authRouter } from "../modules/auth/auth.routes";
import { adminBookingsRouter } from "../modules/bookings/bookings.routes";
import { adminCustomersRouter } from "../modules/customers/customers.routes";
import {
  adminDestinationsRouter,
  publicDestinationsRouter,
} from "../modules/destinations/destinations.routes";
import {
  adminEnquiriesRouter,
  publicEnquiriesRouter,
} from "../modules/enquiries/enquiries.routes";
import {
  adminPackagesRouter,
  publicPackagesRouter,
} from "../modules/packages/packages.routes";
import {
  adminSettingsRouter,
  publicSettingsRouter,
} from "../modules/settings/settings.routes";
import {
  adminTestimonialsRouter,
  publicTestimonialsRouter,
} from "../modules/testimonials/testimonials.routes";
import { adminUploadsRouter } from "../modules/uploads/uploads.routes";

export const v1Router = Router();

// Auth routes
v1Router.use("/auth", authRouter);

// Public routes
v1Router.use("/destinations", publicDestinationsRouter);
v1Router.use("/packages", publicPackagesRouter);
v1Router.use("/testimonials", publicTestimonialsRouter);
v1Router.use("/settings", publicSettingsRouter);
v1Router.use("/enquiries", publicEnquiriesRouter);

// Admin protected routes
v1Router.use("/admin/destinations", requireAuth, requireAdmin, adminDestinationsRouter);
v1Router.use("/admin/packages", requireAuth, requireAdmin, adminPackagesRouter);
v1Router.use("/admin/testimonials", requireAuth, requireAdmin, adminTestimonialsRouter);
v1Router.use("/admin/settings", requireAuth, requireAdmin, adminSettingsRouter);
v1Router.use("/admin/uploads", requireAuth, requireAdmin, adminUploadsRouter);
v1Router.use("/admin/enquiries", requireAuth, requireAdmin, adminEnquiriesRouter);
v1Router.use("/admin/customers", requireAuth, requireAdmin, adminCustomersRouter);
v1Router.use("/admin/bookings", requireAuth, requireAdmin, adminBookingsRouter);
