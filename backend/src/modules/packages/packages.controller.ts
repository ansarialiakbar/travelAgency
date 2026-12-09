import type { NextFunction, Request, Response } from "express";
import { sendSuccess } from "../../utils/api-response";
import type {
  CreatePackageBody,
  ListAdminPackagesQuery,
  ListPublicPackagesQuery,
  UpdatePackageBody,
} from "./packages.schema";
import {
  createPackage,
  deletePackage,
  getAdminPackageById,
  getPublicPackageBySlug,
  listAdminPackages,
  listPublicPackages,
  updatePackage,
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
    const packages = await listAdminPackages(query);
    res.status(200).json({ status: "ok", packages });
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
    res.status(200).json({ status: "ok", package: tourPackage });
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
    res.status(201).json({ status: "ok", package: tourPackage });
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
    res.status(200).json({ status: "ok", package: tourPackage });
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
    await deletePackage(req.params.id);
    res.status(200).json({
      status: "ok",
      message: "Tour package deleted successfully",
    });
  } catch (err) {
    next(err);
  }
}
