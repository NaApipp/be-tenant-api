import { Db, ObjectId, WithId } from "mongodb";
import { NotificationDoc } from "../../database/collections";
import { AppError } from "../../utils/errors";
import { parseObjectId } from "../../utils/objectId";
import {
  countUnreadNotifications,
  listUserNotifications,
  markAllNotificationsAsRead,
  markNotificationAsRead,
} from "./notifications.repository";
import { ListNotificationsQuery } from "./notifications.schema";

function formatNotification(doc: WithId<NotificationDoc>) {
  return {
    id: doc._id.toHexString(),
    recipientUserId: doc.recipientUserId.toHexString(),
    senderUserId: doc.senderUserId.toHexString(),
    type: doc.type,
    title: doc.title,
    message: doc.message,
    data: doc.data
      ? {
          classId: doc.data.classId?.toHexString() ?? null,
          className: doc.data.className ?? null,
          academicYearId: doc.data.academicYearId?.toHexString() ?? null,
          academicYear: doc.data.academicYear ?? null,
          semester: doc.data.semester ?? null,
          subjectId: doc.data.subjectId?.toHexString() ?? null,
          subjectName: doc.data.subjectName ?? null,
          announcementId: doc.data.announcementId?.toHexString() ?? null,
        }
      : null,
    isRead: doc.isRead,
    readAt: doc.readAt ?? null,
    createdAt: doc.createdAt,
  };
}

export async function getMyNotifications(
  db: Db,
  userIdHex: string,
  query: ListNotificationsQuery
) {
  const recipientUserId = new ObjectId(userIdHex);
  const { items, total } = await listUserNotifications(db, {
    recipientUserId,
    page: query.page,
    limit: query.limit,
    unreadOnly: query.unreadOnly,
  });

  return {
    items: items.map(formatNotification),
    meta: {
      page: query.page,
      limit: query.limit,
      total,
    },
  };
}

export async function getMyUnreadCount(db: Db, userIdHex: string) {
  const unreadCount = await countUnreadNotifications(db, new ObjectId(userIdHex));
  return { unreadCount };
}

export async function readNotification(
  db: Db,
  userIdHex: string,
  idParam: string
) {
  const id = parseObjectId(idParam, "id");
  const updated = await markNotificationAsRead(db, id, new ObjectId(userIdHex));
  if (!updated) {
    throw new AppError(404, "NOTIFICATION_NOT_FOUND", "Notifikasi tidak ditemukan.");
  }
  return formatNotification(updated);
}

export async function readAllNotifications(db: Db, userIdHex: string) {
  const updatedCount = await markAllNotificationsAsRead(db, new ObjectId(userIdHex));
  return { updatedCount };
}
