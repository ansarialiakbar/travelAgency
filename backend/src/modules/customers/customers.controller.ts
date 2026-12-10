import type { NextFunction, Request, Response } from "express";
import type { ListCustomersQuery, UpdateCustomerBody } from "./customers.schema";
import {
  getAdminCustomerById,
  getCustomerHistory,
  listAdminCustomers,
  updateAdminCustomer,
} from "./customers.service";

export async function listAdminCustomersHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const query = req.query as unknown as ListCustomersQuery;
    const { customers, meta } = await listAdminCustomers(query, req.currentUser);
    res.status(200).json({ status: "ok", customers, meta });
  } catch (err) {
    next(err);
  }
}

export async function getAdminCustomerByIdHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const detail = await getAdminCustomerById(req.params.id, req.currentUser);
    res.status(200).json({ status: "ok", ...detail });
  } catch (err) {
    next(err);
  }
}

export async function getAdminCustomerHistoryHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const history = await getCustomerHistory(req.params.id, req.currentUser);
    res.status(200).json({ status: "ok", ...history });
  } catch (err) {
    next(err);
  }
}

export async function updateAdminCustomerHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const customer = await updateAdminCustomer(
      req.params.id,
      req.body as UpdateCustomerBody
    );
    res.status(200).json({ status: "ok", customer });
  } catch (err) {
    next(err);
  }
}
