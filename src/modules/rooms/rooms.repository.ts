import { Db, Filter, ObjectId, WithId } from "mongodb";
import { RoomDoc, RoomType, getTenantCollections } from "../../database/collections";
import { escapeRegex } from "../../utils/escapeRegex";

export interface RoomListFilter {
  type?: RoomType;
  isActive?: boolean;
  search?: string;
}

export async function listRooms(
  db: Db,
  filterParams: RoomListFilter,
  pagination: { page: number; limit: number }
): Promise<{ items: WithId<RoomDoc>[]; total: number }> {
  const { rooms } = getTenantCollections(db);
  const filter: Filter<RoomDoc> = {};

  if (filterParams.type) filter.type = filterParams.type;
  if (typeof filterParams.isActive === "boolean") filter.isActive = filterParams.isActive;
  if (filterParams.search) {
    const safe = escapeRegex(filterParams.search);
    const regex = { $regex: safe, $options: "i" };
    filter.$or = [{ name: regex }, { code: regex }];
  }

  const skip = (pagination.page - 1) * pagination.limit;
  const [items, total] = await Promise.all([
    rooms.find(filter).sort({ name: 1 }).skip(skip).limit(pagination.limit).toArray(),
    rooms.countDocuments(filter),
  ]);

  return { items, total };
}

export async function findRoomById(
  db: Db,
  id: ObjectId
): Promise<WithId<RoomDoc> | null> {
  const { rooms } = getTenantCollections(db);
  return rooms.findOne({ _id: id });
}

export async function findRoomByName(
  db: Db,
  name: string,
  excludeId?: ObjectId
): Promise<WithId<RoomDoc> | null> {
  const { rooms } = getTenantCollections(db);
  const filter: Filter<RoomDoc> = {
    name: { $regex: `^${escapeRegex(name)}$`, $options: "i" },
  };
  if (excludeId) filter._id = { $ne: excludeId };
  return rooms.findOne(filter);
}

export async function createRoom(
  db: Db,
  doc: Omit<RoomDoc, "_id">
): Promise<WithId<RoomDoc>> {
  const { rooms } = getTenantCollections(db);
  const result = await rooms.insertOne(doc);
  return { _id: result.insertedId, ...doc };
}

export async function updateRoomById(
  db: Db,
  id: ObjectId,
  setFields: Partial<RoomDoc>
): Promise<WithId<RoomDoc> | null> {
  const { rooms } = getTenantCollections(db);
  return rooms.findOneAndUpdate(
    { _id: id },
    { $set: { ...setFields, updatedAt: new Date() } },
    { returnDocument: "after" }
  );
}

export async function deleteRoomById(db: Db, id: ObjectId): Promise<boolean> {
  const { rooms } = getTenantCollections(db);
  const result = await rooms.deleteOne({ _id: id });
  return result.deletedCount > 0;
}
