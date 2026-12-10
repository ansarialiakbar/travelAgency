import { Router } from "express";
import {
  requireAdminPanel,
  requireAuth,
  requireOwner,
} from "../middleware/auth.middleware";
import { adminAnalyticsRouter } from "../modules/analytics/analytics.routes";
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
import { adminNotificationsRouter } from "../modules/notifications/notifications.routes";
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
import { adminUsersRouter } from "../modules/users/users.routes";

export const v1Router = Router();

// Auth routes
v1Router.use("/auth", authRouter);

// Public routes
v1Router.use("/destinations", publicDestinationsRouter);
v1Router.use("/packages", publicPackagesRouter);
v1Router.use("/testimonials", publicTestimonialsRouter);
v1Router.use("/settings", publicSettingsRouter);
v1Router.use("/enquiries", publicEnquiriesRouter);

// Owner-only admin routes
v1Router.use("/admin/analytics", requireAuth, requireOwner, adminAnalyticsRouter);
v1Router.use("/admin/users", requireAuth, requireOwner, adminUsersRouter);
v1Router.use("/admin/destinations", requireAuth, requireOwner, adminDestinationsRouter);
v1Router.use("/admin/packages", requireAuth, requireOwner, adminPackagesRouter);
v1Router.use("/admin/testimonials", requireAuth, requireOwner, adminTestimonialsRouter);
v1Router.use("/admin/settings", requireAuth, requireOwner, adminSettingsRouter);
v1Router.use("/admin/uploads", requireAuth, requireOwner, adminUploadsRouter);
v1Router.use("/admin/bookings", requireAuth, requireOwner, adminBookingsRouter);

// Owner + Staff routes (service/route layer enforces staff-level scoping & restrictions)
v1Router.use("/admin/notifications", requireAuth, requireAdminPanel, adminNotificationsRouter);
v1Router.use("/admin/enquiries", requireAuth, requireAdminPanel, adminEnquiriesRouter);
v1Router.use("/admin/customers", requireAuth, requireAdminPanel, adminCustomersRouter);
