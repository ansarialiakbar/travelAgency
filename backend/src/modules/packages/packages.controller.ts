import type { NextFunction, Request, Response } from "express";
import { sendSuccess } from "../../utils/api-response";
import type {
  CreatePackageBody,
  ListAdminPackagesQuery,
  ListPublicPackagesQuery,
  UpdatePackageBody,
  UpdatePackageStatusBody,
} from "./packages.schema";
import {
  createPackage,
  deletePackage,
  getAdminPackageById,
  getPublicPackageBySlug,
  listAdminPackages,
  listPublicPackages,
  updatePackage,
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
