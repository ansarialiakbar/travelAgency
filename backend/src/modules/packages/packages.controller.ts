import type { NextFunction, Request, Response } from "express";
import { sendSuccess } from "../../utils/api-response";
import type {
  CreateItineraryDayBody,
  CreatePackageBody,
  ListAdminPackagesQuery,
  ListPublicPackagesQuery,
  ReorderItineraryBody,
  UpdateItineraryDayBody,
  UpdatePackageBody,
  UpdatePackageStatusBody,
} from "./packages.schema";
import {
  createPackage,
  createPackageItineraryDay,
  deletePackage,
  deletePackageItineraryDay,
  getAdminPackageById,
  getPublicPackageBySlug,
  listAdminPackages,
  listPackageItineraryDays,
  listPublicPackages,
  reorderPackageItineraryDays,
  updatePackage,
  updatePackageItineraryDay,
  updatePackageStatus,
} from "./packages.service";

export async function listPublicPackagesHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const query = req.query as unknown as ListPublicPackagesQuery;
    const { packages, meta } = await listPublicPackages(query);
    sendSuccess(res, {
      message: "Packages fetched successfully",
      data: packages,
      meta,
    });
  } catch (err) {
    next(err);
  }
}

export async function getPublicPackageBySlugHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const tourPackage = await getPublicPackageBySlug(req.params.slug);
    sendSuccess(res, {
      message: "Package fetched successfully",
      data: tourPackage,
    });
  } catch (err) {
    next(err);
  }
}

export async function listAdminPackagesHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const query = req.query as unknown as ListAdminPackagesQuery;
    const { packages, meta } = await listAdminPackages(query);
    res.status(200).json({ status: "ok", success: true, packages, meta });
  } catch (err) {
    next(err);
  }
}

export async function getAdminPackageByIdHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const tourPackage = await getAdminPackageById(req.params.id);
    res.status(200).json({ status: "ok", success: true, package: tourPackage });
  } catch (err) {
    next(err);
  }
}

export async function createPackageHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const tourPackage = await createPackage(req.body as CreatePackageBody);
    res.status(201).json({ status: "ok", success: true, package: tourPackage });
  } catch (err) {
    next(err);
  }
}

export async function updatePackageHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const tourPackage = await updatePackage(
      req.params.id,
      req.body as UpdatePackageBody
    );
    res.status(200).json({ status: "ok", success: true, package: tourPackage });
  } catch (err) {
    next(err);
  }
}

export async function updatePackageStatusHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const tourPackage = await updatePackageStatus(
      req.params.id,
      req.body as UpdatePackageStatusBody
    );
    res.status(200).json({ status: "ok", success: true, package: tourPackage });
  } catch (err) {
    next(err);
  }
}

export async function deletePackageHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const result = await deletePackage(req.params.id);
    res.status(200).json({
      status: "ok",
      success: true,
      archived: result.archived,
      ...(result.package ? { package: result.package } : {}),
      message: result.archived
        ? "Package is referenced by existing bookings and has been archived (unpublished) instead of permanently deleted."
        : "Tour package deleted successfully",
    });
  } catch (err) {
    next(err);
  }
}

export async function listPackageItineraryHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const result = await listPackageItineraryDays(req.params.id);
    res.status(200).json({ status: "ok", success: true, ...result });
  } catch (err) {
    next(err);
  }
}

export async function createPackageItineraryDayHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const days = await createPackageItineraryDay(
      req.params.id,
      req.body as CreateItineraryDayBody
    );
    res.status(201).json({ status: "ok", success: true, days });
  } catch (err) {
    next(err);
  }
}

export async function updatePackageItineraryDayHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const days = await updatePackageItineraryDay(
      req.params.id,
      req.params.dayId,
      req.body as UpdateItineraryDayBody
    );
    res.status(200).json({ status: "ok", success: true, days });
  } catch (err) {
    next(err);
  }
}

export async function deletePackageItineraryDayHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const days = await deletePackageItineraryDay(req.params.id, req.params.dayId);
    res.status(200).json({ status: "ok", success: true, days });
  } catch (err) {
    next(err);
  }
}

export async function reorderPackageItineraryHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { orderedDayIds } = req.body as ReorderItineraryBody;
    const days = await reorderPackageItineraryDays(req.params.id, orderedDayIds);
    res.status(200).json({ status: "ok", success: true, days });
  } catch (err) {
    next(err);
  }
}
