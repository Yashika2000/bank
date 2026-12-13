import type { NotificationsResponse, NotificationType } from "@bank/shared";
import type { Db } from "../../db/connection.js";
import { nowIso, toJst } from "../../lib/time.js";
import { AppError } from "../../lib/errors.js";

export function insertNotification(
  db: Db,
  n: {
    userId: number;
    type: NotificationType;
    message: string;
    amountYen: number;
    transferId: number | null;
    createdAt: string;
  },
): void {
  db.prepare(
    `INSERT INTO notifications (user_id, type, message, amount_yen, transfer_id, created_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
  ).run(n.userId, n.type, n.message, n.amountYen, n.transferId, n.createdAt);
}

interface NotificationRow {
  id: number;
  type: NotificationType;
  message: string;
  created_at: string;
  read_at: string | null;
}

export function listNotifications(db: Db, userId: number): NotificationsResponse {
  const rows = db
    .prepare(
      `SELECT id, type, message, created_at, read_at FROM notifications
       WHERE user_id = ? ORDER BY created_at DESC, id DESC LIMIT 20`,
    )
    .all(userId) as NotificationRow[];
  const unread = db
    .prepare(`SELECT COUNT(*) AS n FROM notifications WHERE user_id = ? AND read_at IS NULL`)
    .get(userId) as { n: number };
  return {
    unreadCount: unread.n,
    items: rows.map((r) => ({
      id: r.id,
      type: r.type,
      message: r.message,
      createdAt: toJst(r.created_at),
      read: r.read_at !== null,
    })),
  };
}

export function markAllRead(db: Db, userId: number): void {
  db.prepare(`UPDATE notifications SET read_at = ? WHERE user_id = ? AND read_at IS NULL`).run(
    nowIso(),
    userId,
  );
}

export function setNotificationRead(db: Db, userId: number, notificationId: number, read: boolean): void {
  const result = db.prepare(`UPDATE notifications SET read_at = ? WHERE id = ? AND user_id = ?`)
    .run(read ? nowIso() : null, notificationId, userId);
  if (result.changes === 0) throw new AppError("NOT_FOUND");
}
