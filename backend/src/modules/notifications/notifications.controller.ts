import type { NextFunction, Request, Response } from "express";
import {
  listUserNotifications,
  markAllNotificationsAsRead,
  markNotificationAsRead,
} from "./notifications.service";

export async function listNotificationsHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const limit = Number(req.query.limit ?? 20);
    const result = await listUserNotifications(req.currentUser!, limit);
    res.status(200).json({ status: "ok", ...result });
  } catch (err) {
    next(err);
  }
}

export async function markNotificationReadHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const notification = await markNotificationAsRead(
      req.params.id,
      req.currentUser!
    );
    res.status(200).json({ status: "ok", notification });
  } catch (err) {
    next(err);
  }
}

export async function markAllNotificationsReadHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    await markAllNotificationsAsRead(req.currentUser!);
    res.status(200).json({ status: "ok" });
  } catch (err) {
    next(err);
  }
}
