import type { NextFunction, Request, Response } from "express";
import type {
  CreateEnquiryBody,
  CreateEnquiryNoteBody,
  ListAdminEnquiriesQuery,
  UpdateEnquiryBody,
} from "./enquiries.schema";
import {
  addEnquiryNote,
  createEnquiry,
  deleteAdminEnquiry,
  getAdminEnquiryById,
  getAdminEnquiryStats,
  listAdminEnquiries,
  listAssignableAdmins,
  listEnquiryNotes,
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
    const { enquiries, meta } = await listAdminEnquiries(query, req.currentUser);
    res.status(200).json({ status: "ok", enquiries, meta });
  } catch (err) {
    next(err);
  }
}

export async function getAdminEnquiryStatsHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const stats = await getAdminEnquiryStats(req.currentUser);
    res.status(200).json({ status: "ok", stats });
  } catch (err) {
    next(err);
  }
}

export async function listAssignableAdminsHandler(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const admins = await listAssignableAdmins();
    res.status(200).json({ status: "ok", admins });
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
    const enquiry = await getAdminEnquiryById(req.params.id, req.currentUser);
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
      req.body as UpdateEnquiryBody,
      req.currentUser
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

export async function listEnquiryNotesHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const notes = await listEnquiryNotes(req.params.id, req.currentUser);
    res.status(200).json({ status: "ok", notes });
  } catch (err) {
    next(err);
  }
}

export async function addEnquiryNoteHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const note = await addEnquiryNote(
      req.params.id,
      req.currentUser!,
      req.body as CreateEnquiryNoteBody
    );
    res.status(201).json({ status: "ok", note });
  } catch (err) {
    next(err);
  }
}
