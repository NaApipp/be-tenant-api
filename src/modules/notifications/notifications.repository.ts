import { Db, Filter, ObjectId, WithId } from "mongodb";
import { NotificationDoc, getTenantCollections } from "../../database/collections";

export async function listUserNotifications(
  db: Db,
  params: {
    recipientUserId: ObjectId;
    page: number;
    limit: number;
    unreadOnly?: boolean;
  }
): Promise<{ items: WithId<NotificationDoc>[]; total: number }> {
  const { notifications } = getTenantCollections(db);
  const filter: Filter<NotificationDoc> = {
    recipientUserId: params.recipientUserId,
  };
  if (params.unreadOnly) {
    filter.isRead = false;
  }

  const skip = (params.page - 1) * params.limit;
  const [items, total] = await Promise.all([
    notifications
      .find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(params.limit)
      .toArray(),
    notifications.countDocuments(filter),
  ]);

  return { items, total };
}

export async function countUnreadNotifications(
  db: Db,
  recipientUserId: ObjectId
): Promise<number> {
  const { notifications } = getTenantCollections(db);
  return notifications.countDocuments({ recipientUserId, isRead: false });
}

export async function markNotificationAsRead(
  db: Db,
  id: ObjectId,
  recipientUserId: ObjectId
): Promise<WithId<NotificationDoc> | null> {
  const { notifications } = getTenantCollections(db);
  const now = new Date();
  return notifications.findOneAndUpdate(
    { _id: id, recipientUserId },
    { $set: { isRead: true, readAt: now } },
    { returnDocument: "after" }
  );
}

export async function markAllNotificationsAsRead(
  db: Db,
  recipientUserId: ObjectId
): Promise<number> {
  const { notifications } = getTenantCollections(db);
  const now = new Date();
  const result = await notifications.updateMany(
    { recipientUserId, isRead: false },
    { $set: { isRead: true, readAt: now } }
  );
  return result.modifiedCount;
}
