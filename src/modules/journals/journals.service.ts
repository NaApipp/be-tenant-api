import { Db, ObjectId, WithId } from "mongodb";
import { JournalDoc, UserRole } from "../../database/collections";
import { AppError } from "../../utils/errors";
import { parseObjectId } from "../../utils/objectId";
import {
  JournalListFilter,
  createAuditLog,
  createJournal,
  deleteJournalById,
  findJournalById,
  findJournalByScheduleAndDate,
  findJournalRelations,
  findScheduleById,
  findTeacherByUserId,
  listJournals,
  updateJournalById,
} from "./journals.repository";
import {
  CreateJournalInput,
  ListJournalsQuery,
  UpdateJournalInput,
} from "./journals.schema";

async function enrichJournals(db: Db, docs: WithId<JournalDoc>[]) {
  if (docs.length === 0) return [];

  const { teacherDocs, scheduleDocs, classDocs, subjectDocs } =
    await findJournalRelations(db, docs);

  const teacherMap = new Map(teacherDocs.map((t) => [t._id.toHexString(), t]));
  const scheduleMap = new Map(scheduleDocs.map((s) => [s._id.toHexString(), s]));
  const classMap = new Map(classDocs.map((c) => [c._id.toHexString(), c]));
  const subjectMap = new Map(subjectDocs.map((s) => [s._id.toHexString(), s]));

  return docs.map((doc) => {
    const teacher = teacherMap.get(doc.teacherId.toHexString());
    const schedule = scheduleMap.get(doc.scheduleId.toHexString());
    const classDoc = schedule ? classMap.get(schedule.classId.toHexString()) : undefined;
    const subject = schedule ? subjectMap.get(schedule.subjectId.toHexString()) : undefined;

    return {
      id: doc._id.toHexString(),
      teacherId: doc.teacherId.toHexString(),
      scheduleId: doc.scheduleId.toHexString(),
      date: doc.date,
      topic: doc.topic,
      notes: doc.notes ?? null,
      teacher: teacher
        ? {
            id: teacher._id.toHexString(),
            nip: teacher.nip ?? null,
            name: teacher.name,
          }
        : null,
      schedule: schedule
        ? {
            id: schedule._id.toHexString(),
            day: schedule.day,
            startTime: schedule.startTime,
            endTime: schedule.endTime,
            semester: schedule.semester,
          }
        : null,
      class: classDoc
        ? {
            id: classDoc._id.toHexString(),
            name: classDoc.name,
            grade: classDoc.grade,
            major: classDoc.major ?? null,
          }
        : null,
      subject: subject
        ? {
            id: subject._id.toHexString(),
            code: subject.code,
            name: subject.name,
          }
        : null,
      createdAt: doc.createdAt ?? null,
      updatedAt: doc.updatedAt ?? null,
    };
  });
}

export async function getAllJournals(
  db: Db,
  actor: { userIdHex: string; role: UserRole },
  query: ListJournalsQuery
) {
  const filter: JournalListFilter = {};
  if (query.scheduleId) filter.scheduleId = new ObjectId(query.scheduleId);
  if (query.date) filter.date = query.date;
  if (query.startDate) filter.startDate = query.startDate;
  if (query.endDate) filter.endDate = query.endDate;
  if (query.search) filter.search = query.search;

  if (actor.role === "teacher") {
    // Jangan percaya teacherId dari client untuk identitas diri
    const teacher = await findTeacherByUserId(db, new ObjectId(actor.userIdHex));
    if (!teacher) {
      throw new AppError(404, "TEACHER_NOT_FOUND", "Profil guru untuk akun ini tidak ditemukan.");
    }
    if (query.teacherId && query.teacherId !== teacher._id.toHexString()) {
      throw new AppError(
        403,
        "FORBIDDEN",
        "Anda hanya dapat melihat jurnal mengajar milik Anda sendiri."
      );
    }
    filter.teacherId = teacher._id;
  } else {
    // admin / principal
    if (query.teacherId) filter.teacherId = new ObjectId(query.teacherId);
  }

  const { items, total } = await listJournals(db, filter, {
    page: query.page,
    limit: query.limit,
  });

  return {
    items: await enrichJournals(db, items),
    meta: {
      page: query.page,
      limit: query.limit,
      total,
    },
  };
}

export async function addJournal(
  db: Db,
  actorUserIdHex: string,
  input: CreateJournalInput
) {
  const actorUserId = new ObjectId(actorUserIdHex);
  const teacher = await findTeacherByUserId(db, actorUserId);
  if (!teacher) {
    throw new AppError(404, "TEACHER_NOT_FOUND", "Profil guru untuk akun ini tidak ditemukan.");
  }

  const scheduleId = new ObjectId(input.scheduleId);
  const schedule = await findScheduleById(db, scheduleId);
  if (!schedule) {
    throw new AppError(404, "SCHEDULE_NOT_FOUND", "Jadwal tidak ditemukan.");
  }

  if (!schedule.teacherId.equals(teacher._id)) {
    throw new AppError(
      403,
      "FORBIDDEN",
      "Anda hanya dapat membuat jurnal untuk jadwal mengajar milik Anda sendiri."
    );
  }

  const existing = await findJournalByScheduleAndDate(db, scheduleId, input.date);
  if (existing) {
    throw new AppError(
      409,
      "DUPLICATE_JOURNAL",
      `Jurnal untuk jadwal ini pada tanggal ${input.date} sudah ada.`
    );
  }

  const now = new Date();
  const created = await createJournal(db, {
    teacherId: teacher._id,
    scheduleId,
    date: input.date,
    topic: input.topic,
    ...(input.notes !== undefined ? { notes: input.notes } : {}),
    createdAt: now,
    updatedAt: now,
  });

  await createAuditLog(
    db,
    actorUserId,
    "journal.create",
    `journal:${created._id.toHexString()}`
  );

  const [enriched] = await enrichJournals(db, [created]);
  return enriched;
}

export async function editJournal(
  db: Db,
  actorUserIdHex: string,
  idParam: string,
  input: UpdateJournalInput
) {
  const actorUserId = new ObjectId(actorUserIdHex);
  const id = parseObjectId(idParam, "id");

  const teacher = await findTeacherByUserId(db, actorUserId);
  if (!teacher) {
    throw new AppError(404, "TEACHER_NOT_FOUND", "Profil guru untuk akun ini tidak ditemukan.");
  }

  const existing = await findJournalById(db, id);
  if (!existing) {
    throw new AppError(404, "JOURNAL_NOT_FOUND", "Jurnal tidak ditemukan.");
  }

  if (!existing.teacherId.equals(teacher._id)) {
    throw new AppError(
      403,
      "FORBIDDEN",
      "Anda hanya dapat mengubah jurnal mengajar milik Anda sendiri."
    );
  }

  const setFields: Partial<Pick<JournalDoc, "topic" | "notes">> = {};
  let unsetNotes = false;

  if (input.topic !== undefined) setFields.topic = input.topic;
  if (input.notes !== undefined) {
    if (input.notes === null) {
      unsetNotes = true;
    } else {
      setFields.notes = input.notes;
    }
  }

  const updated = await updateJournalById(db, id, setFields, unsetNotes);
  if (!updated) {
    throw new AppError(404, "JOURNAL_NOT_FOUND", "Jurnal tidak ditemukan.");
  }

  await createAuditLog(db, actorUserId, "journal.update", `journal:${id.toHexString()}`);

  const [enriched] = await enrichJournals(db, [updated]);
  return enriched;
}

export async function removeJournal(
  db: Db,
  actorUserIdHex: string,
  idParam: string
) {
  const actorUserId = new ObjectId(actorUserIdHex);
  const id = parseObjectId(idParam, "id");

  const teacher = await findTeacherByUserId(db, actorUserId);
  if (!teacher) {
    throw new AppError(404, "TEACHER_NOT_FOUND", "Profil guru untuk akun ini tidak ditemukan.");
  }

  const existing = await findJournalById(db, id);
  if (!existing) {
    throw new AppError(404, "JOURNAL_NOT_FOUND", "Jurnal tidak ditemukan.");
  }

  if (!existing.teacherId.equals(teacher._id)) {
    throw new AppError(
      403,
      "FORBIDDEN",
      "Anda hanya dapat menghapus jurnal mengajar milik Anda sendiri."
    );
  }

  await deleteJournalById(db, id);
  await createAuditLog(db, actorUserId, "journal.delete", `journal:${id.toHexString()}`);

  return { deleted: true };
}
