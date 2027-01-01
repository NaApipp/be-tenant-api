import { Db, WithId } from "mongodb";
import { RoomDoc } from "../../database/collections";
import { AppError } from "../../utils/errors";
import { parseObjectId } from "../../utils/objectId";
import {
  createRoom,
  deleteRoomById,
  findRoomById,
  findRoomByName,
  listRooms,
  updateRoomById,
} from "./rooms.repository";
import { CreateRoomInput, ListRoomsQuery, UpdateRoomInput } from "./rooms.schema";

function formatRoom(doc: WithId<RoomDoc>) {
  return {
    id: doc._id.toHexString(),
    name: doc.name,
    code: doc.code ?? null,
    capacity: doc.capacity ?? null,
    type: doc.type,
    isActive: doc.isActive,
    createdAt: doc.createdAt ?? null,
    updatedAt: doc.updatedAt ?? null,
  };
}

export async function getAllRooms(db: Db, query: ListRoomsQuery) {
  const { items, total } = await listRooms(
    db,
    {
      type: query.type,
      isActive: query.isActive,
      search: query.search,
    },
    { page: query.page, limit: query.limit }
  );

  return {
    items: items.map(formatRoom),
    meta: { page: query.page, limit: query.limit, total },
  };
}

export async function addRoom(db: Db, input: CreateRoomInput) {
  const existing = await findRoomByName(db, input.name);
  if (existing) {
    throw new AppError(409, "ROOM_ALREADY_EXISTS", `Ruang "${input.name}" sudah terdaftar.`);
  }

  const now = new Date();
  const created = await createRoom(db, {
    name: input.name,
    ...(input.code ? { code: input.code } : {}),
    ...(input.capacity !== undefined ? { capacity: input.capacity } : {}),
    type: input.type,
    isActive: input.isActive,
    createdAt: now,
    updatedAt: now,
  });

  return formatRoom(created);
}

export async function editRoom(db: Db, idParam: string, input: UpdateRoomInput) {
  const id = parseObjectId(idParam, "id");
  const existing = await findRoomById(db, id);
  if (!existing) {
    throw new AppError(404, "ROOM_NOT_FOUND", "Ruang tidak ditemukan.");
  }

  if (input.name) {
    const duplicate = await findRoomByName(db, input.name, id);
    if (duplicate) {
      throw new AppError(409, "ROOM_ALREADY_EXISTS", `Ruang "${input.name}" sudah terdaftar.`);
    }
  }

  const setFields: Partial<RoomDoc> = {};
  if (input.name !== undefined) setFields.name = input.name;
  if (input.code !== undefined) setFields.code = input.code ?? undefined;
  if (input.capacity !== undefined) setFields.capacity = input.capacity ?? undefined;
  if (input.type !== undefined) setFields.type = input.type;
  if (input.isActive !== undefined) setFields.isActive = input.isActive;

  const updated = await updateRoomById(db, id, setFields);
  if (!updated) {
    throw new AppError(404, "ROOM_NOT_FOUND", "Ruang tidak ditemukan.");
  }

  return formatRoom(updated);
}

export async function removeRoom(db: Db, idParam: string) {
  const id = parseObjectId(idParam, "id");
  const deleted = await deleteRoomById(db, id);
  if (!deleted) {
    throw new AppError(404, "ROOM_NOT_FOUND", "Ruang tidak ditemukan.");
  }
  return { deleted: true, id: idParam };
}
