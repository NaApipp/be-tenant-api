import { Db, ObjectId, WithId } from "mongodb";
import { AnnouncementDoc, UserRole } from "../../database/collections";
import { AppError } from "../../utils/errors";
import { parseObjectId } from "../../utils/objectId";
import {
  AnnouncementListFilter,
  createAnnouncement,
  createAuditLog,
  deleteAnnouncementById,
  findAnnouncementById,
  listAnnouncements,
  updateAnnouncementById,
} from "./announcements.repository";
import {
  CreateAnnouncementInput,
  ListAnnouncementsQuery,
  UpdateAnnouncementInput,
} from "./announcements.schema";

function formatAnnouncement(doc: WithId<AnnouncementDoc>) {
  return {
    id: doc._id.toHexString(),
    title: doc.title,
    content: doc.content,
    targetRoles: doc.targetRoles,
    createdBy: doc.createdBy.toHexString(),
    publishedAt: doc.publishedAt,
    createdAt: doc.createdAt ?? null,
    updatedAt: doc.updatedAt ?? null,
  };
}

export async function getAllAnnouncements(
  db: Db,
  actor: { role: UserRole },
  query: ListAnnouncementsQuery
) {
  const filter: AnnouncementListFilter = {};
  if (query.search) filter.search = query.search;

  if (actor.role === "admin" || actor.role === "principal") {
    if (query.targetRole) filter.targetRole = query.targetRole;
  } else {
    // teacher / student selalu difilter sesuai role miliknya
    filter.targetRole = actor.role;
  }

  const { items, total } = await listAnnouncements(db, filter, {
    page: query.page,
    limit: query.limit,
  });

  return {
    items: items.map(formatAnnouncement),
    meta: {
      page: query.page,
      limit: query.limit,
      total,
    },
  };
}

export async function addAnnouncement(
  db: Db,
  actorUserIdHex: string,
  input: CreateAnnouncementInput
) {
  const actorUserId = new ObjectId(actorUserIdHex);
  const now = new Date();
  const uniqueTargetRoles = Array.from(new Set(input.targetRoles));

  const created = await createAnnouncement(db, {
    title: input.title,
    content: input.content,
    targetRoles: uniqueTargetRoles,
    createdBy: actorUserId,
    publishedAt: input.publishedAt ? new Date(input.publishedAt) : now,
    createdAt: now,
    updatedAt: now,
  });

  await createAuditLog(
    db,
    actorUserId,
    "announcement.create",
    `announcement:${created._id.toHexString()}`
  );

  return formatAnnouncement(created);
}

export async function editAnnouncement(
  db: Db,
  actorUserIdHex: string,
  idParam: string,
  input: UpdateAnnouncementInput
) {
  const actorUserId = new ObjectId(actorUserIdHex);
  const id = parseObjectId(idParam, "id");

  const existing = await findAnnouncementById(db, id);
  if (!existing) {
    throw new AppError(404, "ANNOUNCEMENT_NOT_FOUND", "Pengumuman tidak ditemukan.");
  }

  const setFields: Partial<
    Pick<AnnouncementDoc, "title" | "content" | "targetRoles" | "publishedAt">
  > = {};

  if (input.title !== undefined) setFields.title = input.title;
  if (input.content !== undefined) setFields.content = input.content;
  if (input.targetRoles !== undefined) {
    setFields.targetRoles = Array.from(new Set(input.targetRoles));
  }
  if (input.publishedAt !== undefined) {
    setFields.publishedAt = new Date(input.publishedAt);
  }

  const updated = await updateAnnouncementById(db, id, setFields);
  if (!updated) {
    throw new AppError(404, "ANNOUNCEMENT_NOT_FOUND", "Pengumuman tidak ditemukan.");
  }

  await createAuditLog(
    db,
    actorUserId,
    "announcement.update",
    `announcement:${id.toHexString()}`
  );

  return formatAnnouncement(updated);
}

export async function removeAnnouncement(
  db: Db,
  actorUserIdHex: string,
  idParam: string
) {
  const actorUserId = new ObjectId(actorUserIdHex);
  const id = parseObjectId(idParam, "id");

  const existing = await findAnnouncementById(db, id);
  if (!existing) {
    throw new AppError(404, "ANNOUNCEMENT_NOT_FOUND", "Pengumuman tidak ditemukan.");
  }

  await deleteAnnouncementById(db, id);
  await createAuditLog(
    db,
    actorUserId,
    "announcement.delete",
    `announcement:${id.toHexString()}`
  );

  return { deleted: true };
}
