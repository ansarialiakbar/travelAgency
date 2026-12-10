import { db } from "../../config/db";
import { isOwnerRole } from "../../middleware/auth.middleware";
import { AppError } from "../../middleware/error.middleware";

export type NotificationType =
  | "new_enquiry"
  | "enquiry_assigned"
  | "booking_created";

export interface NotificationDto {
  id: string;
  recipientUserId: string | null;
  type: NotificationType;
  title: string;
  message: string;
  link: string | null;
  isRead: boolean;
  createdAt: Date;
}

function mapNotificationRow(row: Record<string, unknown>): NotificationDto {
  return {
    id: String(row.id),
    recipientUserId:
      row.recipient_user_id != null ? String(row.recipient_user_id) : null,
    type: row.type as NotificationType,
    title: String(row.title),
    message: String(row.message),
    link: row.link != null ? String(row.link) : null,
    isRead: Boolean(row.is_read),
    createdAt: row.created_at as Date,
  };
}

export async function createNotificationSafely(params: {
  recipientUserId?: string | null;
  type: NotificationType;
  title: string;
  message: string;
  link?: string | null;
}): Promise<void> {
  try {
    await db("notifications").insert({
      recipient_user_id: params.recipientUserId ?? null,
      type: params.type,
      title: params.title,
      message: params.message,
      link: params.link ?? null,
      is_read: false,
    });
  } catch (err) {
    console.warn(
      "[Notifications] Non-fatal insert error:",
      err instanceof Error ? err.message : err
    );
  }
}

export async function listUserNotifications(
  user: { id: string; role: string },
  limit = 20
): Promise<{ notifications: NotificationDto[]; unreadCount: number }> {
  const safeLimit = Math.min(50, Math.max(1, limit));
  const owner = isOwnerRole(user.role);

  const scopeQuery = db("notifications").where((qb) => {
    if (owner) {
      qb.whereNull("recipient_user_id").orWhere("recipient_user_id", user.id);
    } else {
      qb.where("recipient_user_id", user.id);
    }
  });

  const [rows, unreadRow] = await Promise.all([
    scopeQuery
      .clone()
      .orderBy("created_at", "desc")
      .limit(safeLimit),
    scopeQuery
      .clone()
      .andWhere({ is_read: false })
      .count<{ count: string }>("id as count")
      .first(),
  ]);

  return {
    notifications: rows.map(mapNotificationRow),
    unreadCount: Number(unreadRow?.count ?? 0),
  };
}

export async function markNotificationAsRead(
  notificationId: string,
  user: { id: string; role: string }
): Promise<NotificationDto> {
  const row = await db("notifications").where({ id: notificationId }).first();
  if (!row) {
    throw new AppError("Notification not found", 404);
  }

  const owner = isOwnerRole(user.role);
  const allowed =
    row.recipient_user_id === user.id ||
    (owner && row.recipient_user_id === null);

  if (!allowed) {
    throw new AppError("You do not have access to this notification", 403);
  }

  const [updated] = await db("notifications")
    .where({ id: notificationId })
    .update({ is_read: true })
    .returning("*");

  return mapNotificationRow(updated);
}

export async function markAllNotificationsAsRead(user: {
  id: string;
  role: string;
}): Promise<void> {
  const owner = isOwnerRole(user.role);

  await db("notifications")
    .where((qb) => {
      if (owner) {
        qb.whereNull("recipient_user_id").orWhere("recipient_user_id", user.id);
      } else {
        qb.where("recipient_user_id", user.id);
      }
    })
    .andWhere({ is_read: false })
    .update({ is_read: true });
}
