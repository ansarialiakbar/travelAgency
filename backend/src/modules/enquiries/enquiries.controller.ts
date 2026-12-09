import type { NextFunction, Request, Response } from "express";
import type {
  CreateEnquiryBody,
  ListAdminEnquiriesQuery,
  UpdateEnquiryBody,
} from "./enquiries.schema";
import {
  createEnquiry,
  deleteAdminEnquiry,
  getAdminEnquiryById,
  getAdminEnquiryStats,
  listAdminEnquiries,
  updateAdminEnquiry,
} from "./enquiries.service";

export async function createEnquiryHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const enquiry = await createEnquiry(req.body as CreateEnquiryBody);
    res.status(201).json({ status: "ok", enquiry });
  } catch (err) {
    next(err);
  }
}

export async function listAdminEnquiriesHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const query = req.query as unknown as ListAdminEnquiriesQuery;
    const enquiries = await listAdminEnquiries(query);
    res.status(200).json({ status: "ok", enquiries });
  } catch (err) {
    next(err);
  }
}

export async function getAdminEnquiryStatsHandler(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const stats = await getAdminEnquiryStats();
    res.status(200).json({ status: "ok", stats });
  } catch (err) {
    next(err);
  }
}

export async function getAdminEnquiryByIdHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const enquiry = await getAdminEnquiryById(req.params.id);
    res.status(200).json({ status: "ok", enquiry });
  } catch (err) {
    next(err);
  }
}

export async function updateAdminEnquiryHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const enquiry = await updateAdminEnquiry(
      req.params.id,
      req.body as UpdateEnquiryBody
    );
    res.status(200).json({ status: "ok", enquiry });
  } catch (err) {
    next(err);
  }
}

export async function deleteAdminEnquiryHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    await deleteAdminEnquiry(req.params.id);
    res.status(200).json({
      status: "ok",
      message: "Enquiry deleted successfully",
    });
  } catch (err) {
    next(err);
  }
}
