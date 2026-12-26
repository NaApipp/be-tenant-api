import { Db, ObjectId, WithId } from "mongodb";
import { SubjectDoc } from "../../database/collections";
import { AppError } from "../../utils/errors";
import { parseObjectId } from "../../utils/objectId";
import {
  createAuditLog,
  createSubject,
  deleteSubjectById,
  findSubjectByCode,
  findSubjectById,
  isSubjectUsedByTeacher,
  listSubjects,
  updateSubjectById,
} from "./subjects.repository";
import {
  CreateSubjectInput,
  ListSubjectsQuery,
  UpdateSubjectInput,
} from "./subjects.schema";

function formatSubject(doc: WithId<SubjectDoc>) {
  return {
    id: doc._id.toHexString(),
    code: doc.code,
    name: doc.name,
    createdAt: doc.createdAt ?? null,
    updatedAt: doc.updatedAt ?? null,
  };
}

export async function getAllSubjects(db: Db, query: ListSubjectsQuery) {
  const { items, total } = await listSubjects(db, query);
  return {
    items: items.map(formatSubject),
    meta: {
      page: query.page,
      limit: query.limit,
      total,
    },
  };
}

export async function addSubject(
  db: Db,
  actorUserIdHex: string,
  input: CreateSubjectInput
) {
  const existing = await findSubjectByCode(db, input.code);
  if (existing) {
    throw new AppError(409, "SUBJECT_EXISTS", `Kode mata pelajaran ${input.code} sudah terdaftar.`);
  }

  const now = new Date();
  const created = await createSubject(db, {
    code: input.code,
    name: input.name,
    createdAt: now,
    updatedAt: now,
  });

  await createAuditLog(
    db,
    new ObjectId(actorUserIdHex),
    "subject.create",
    `subject:${created._id.toHexString()}`
  );

  return formatSubject(created);
}

export async function editSubject(
  db: Db,
  actorUserIdHex: string,
  idParam: string,
  input: UpdateSubjectInput
) {
  const id = parseObjectId(idParam, "id");
  const existing = await findSubjectById(db, id);
  if (!existing) {
    throw new AppError(404, "SUBJECT_NOT_FOUND", "Mata pelajaran tidak ditemukan.");
  }

  if (input.code && input.code !== existing.code) {
    const duplicate = await findSubjectByCode(db, input.code);
    if (duplicate) {
      throw new AppError(
        409,
        "SUBJECT_EXISTS",
        `Kode mata pelajaran ${input.code} sudah terdaftar.`
      );
    }
  }

  const updated = await updateSubjectById(db, id, input);
  if (!updated) {
    throw new AppError(404, "SUBJECT_NOT_FOUND", "Mata pelajaran tidak ditemukan.");
  }

  await createAuditLog(
    db,
    new ObjectId(actorUserIdHex),
    "subject.update",
    `subject:${id.toHexString()}`
  );

  return formatSubject(updated);
}

export async function removeSubject(
  db: Db,
  actorUserIdHex: string,
  idParam: string
) {
  const id = parseObjectId(idParam, "id");
  const existing = await findSubjectById(db, id);
  if (!existing) {
    throw new AppError(404, "SUBJECT_NOT_FOUND", "Mata pelajaran tidak ditemukan.");
  }

  const used = await isSubjectUsedByTeacher(db, id);
  if (used) {
    throw new AppError(
      409,
      "SUBJECT_IN_USE",
      "Mata pelajaran masih dipakai oleh data guru dan tidak dapat dihapus."
    );
  }

  await deleteSubjectById(db, id);
  await createAuditLog(
    db,
    new ObjectId(actorUserIdHex),
    "subject.delete",
    `subject:${id.toHexString()}`
  );

  return { deleted: true };
}
