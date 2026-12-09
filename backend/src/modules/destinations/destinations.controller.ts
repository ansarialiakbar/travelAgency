import type { NextFunction, Request, Response } from "express";
import { sendSuccess } from "../../utils/api-response";
import type {
  CreateDestinationBody,
  ListDestinationsQuery,
  UpdateDestinationBody,
} from "./destinations.schema";
import {
  createDestination,
  deleteDestination,
  getAdminDestinationById,
  getPublicDestinationBySlug,
  listAdminDestinations,
  listPublicDestinations,
  updateDestination,
} from "./destinations.service";

export async function listPublicDestinationsHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const query = req.query as unknown as ListDestinationsQuery;
    const destinations = await listPublicDestinations({
      featured: query.featured,
    });
    sendSuccess(res, {
      message: "Destinations fetched successfully",
      data: destinations,
      meta: { total: destinations.length },
    });
  } catch (err) {
    next(err);
  }
}

export async function getPublicDestinationBySlugHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const result = await getPublicDestinationBySlug(req.params.slug);
    sendSuccess(res, {
      message: "Destination fetched successfully",
      data: result,
      meta: { packageCount: result.packages.length },
    });
  } catch (err) {
    next(err);
  }
}

export async function listAdminDestinationsHandler(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const destinations = await listAdminDestinations();
    res.status(200).json({ status: "ok", destinations });
  } catch (err) {
    next(err);
  }
}

export async function getAdminDestinationByIdHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const destination = await getAdminDestinationById(req.params.id);
    res.status(200).json({ status: "ok", destination });
  } catch (err) {
    next(err);
  }
}

export async function createDestinationHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const destination = await createDestination(
      req.body as CreateDestinationBody
    );
    res.status(201).json({ status: "ok", destination });
  } catch (err) {
    next(err);
  }
}

export async function updateDestinationHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const destination = await updateDestination(
      req.params.id,
      req.body as UpdateDestinationBody
    );
    res.status(200).json({ status: "ok", destination });
  } catch (err) {
    next(err);
  }
}

export async function deleteDestinationHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    await deleteDestination(req.params.id);
    res.status(200).json({
      status: "ok",
      message: "Destination deleted successfully",
    });
  } catch (err) {
    next(err);
  }
}
