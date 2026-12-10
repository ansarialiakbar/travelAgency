import type { NextFunction, Request, Response } from "express";
import { generateBookingConfirmationPdf } from "../../services/pdf/booking-confirmation.pdf";
import { getSiteSettings } from "../settings/settings.service";
import type {
  CreateBookingBody,
  CreateBookingPaymentBody,
  ListAdminBookingsQuery,
  UpdateBookingBody,
  UpdateBookingStatusBody,
} from "./bookings.schema";
import {
  addBookingPayment,
  createBooking,
  getAdminBookingById,
  getAdminBookingStats,
  listAdminBookings,
  listBookingPayments,
  updateAdminBooking,
  updateAdminBookingStatus,
} from "./bookings.service";

export async function listAdminBookingsHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const query = req.query as unknown as ListAdminBookingsQuery;
    const { bookings, meta } = await listAdminBookings(query);
    res.status(200).json({ status: "ok", bookings, meta });
  } catch (err) {
    next(err);
  }
}

export async function getAdminBookingStatsHandler(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const stats = await getAdminBookingStats();
    res.status(200).json({ status: "ok", stats });
  } catch (err) {
    next(err);
  }
}

export async function createBookingHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const booking = await createBooking(req.body as CreateBookingBody);
    res.status(201).json({ status: "ok", booking });
  } catch (err) {
    next(err);
  }
}

export async function getAdminBookingByIdHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const booking = await getAdminBookingById(req.params.id);
    res.status(200).json({ status: "ok", booking });
  } catch (err) {
    next(err);
  }
}

export async function updateAdminBookingHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const booking = await updateAdminBooking(
      req.params.id,
      req.body as UpdateBookingBody
    );
    res.status(200).json({ status: "ok", booking });
  } catch (err) {
    next(err);
  }
}

export async function updateAdminBookingStatusHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { status } = req.body as UpdateBookingStatusBody;
    const booking = await updateAdminBookingStatus(req.params.id, status);
    res.status(200).json({ status: "ok", booking });
  } catch (err) {
    next(err);
  }
}

export async function listBookingPaymentsHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const payments = await listBookingPayments(req.params.id);
    res.status(200).json({ status: "ok", payments });
  } catch (err) {
    next(err);
  }
}

export async function addBookingPaymentHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const result = await addBookingPayment(
      req.params.id,
      req.body as CreateBookingPaymentBody
    );
    res.status(201).json({ status: "ok", ...result });
  } catch (err) {
    next(err);
  }
}

export async function downloadBookingConfirmationPdfHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const [booking, settings] = await Promise.all([
      getAdminBookingById(req.params.id),
      getSiteSettings(),
    ]);
    const pdfBuffer = await generateBookingConfirmationPdf(booking, settings);
    const safeFilename = `${booking.bookingReference.replace(/[^A-Za-z0-9-_]/g, "")}.pdf`;

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="Booking-${safeFilename}"`
    );
    res.status(200).send(pdfBuffer);
  } catch (err) {
    next(err);
  }
}
