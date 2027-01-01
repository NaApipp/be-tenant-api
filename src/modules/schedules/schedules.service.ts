import { Db, ObjectId, WithId } from "mongodb";
import { DayOfWeek, ScheduleDoc, UserRole } from "../../database/collections";
import { AppError } from "../../utils/errors";
import { parseObjectId } from "../../utils/objectId";
import { findRoomById } from "../rooms/rooms.repository";
import { findScheduleSettings } from "../schedule-settings/schedule-settings.repository";
import {
  ScheduleListFilter,
  createAuditLog,
  createSchedule,
  deleteScheduleById,
  findAcademicYearById,
  findClassById,
  findEnrollmentsByStudentId,
  findOverlappingSchedule,
  findScheduleById,
  findScheduleRelationsByIds,
  findStudentByUserId,
  findSubjectById,
  findTeacherById,
  findTeacherByUserId,
  listSchedules,
  updateScheduleById,
} from "./schedules.repository";
import {
  BulkCreateSchedulesInput,
  CreateScheduleInput,
  ListSchedulesQuery,
  UpdateScheduleInput,
} from "./schedules.schema";

async function enrichSchedules(db: Db, docs: WithId<ScheduleDoc>[]) {
  if (docs.length === 0) return [];

  const academicYearIdMap = new Map<string, ObjectId>();
  const classIdMap = new Map<string, ObjectId>();
  const subjectIdMap = new Map<string, ObjectId>();
  const teacherIdMap = new Map<string, ObjectId>();

  for (const doc of docs) {
    academicYearIdMap.set(doc.academicYearId.toHexString(), doc.academicYearId);
    classIdMap.set(doc.classId.toHexString(), doc.classId);
    subjectIdMap.set(doc.subjectId.toHexString(), doc.subjectId);
    teacherIdMap.set(doc.teacherId.toHexString(), doc.teacherId);
  }

  const { academicYearDocs, classDocs, subjectDocs, teacherDocs } =
    await findScheduleRelationsByIds(db, {
      academicYearIds: Array.from(academicYearIdMap.values()),
      classIds: Array.from(classIdMap.values()),
      subjectIds: Array.from(subjectIdMap.values()),
      teacherIds: Array.from(teacherIdMap.values()),
    });

  const academicYearMap = new Map(academicYearDocs.map((y) => [y._id.toHexString(), y]));
  const classMap = new Map(classDocs.map((c) => [c._id.toHexString(), c]));
  const subjectMap = new Map(subjectDocs.map((s) => [s._id.toHexString(), s]));
  const teacherMap = new Map(teacherDocs.map((t) => [t._id.toHexString(), t]));

  return docs.map((doc) => {
    const academicYear = academicYearMap.get(doc.academicYearId.toHexString());
    const classDoc = classMap.get(doc.classId.toHexString());
    const subject = subjectMap.get(doc.subjectId.toHexString());
    const teacher = teacherMap.get(doc.teacherId.toHexString());

    return {
      id: doc._id.toHexString(),
      academicYearId: doc.academicYearId.toHexString(),
      semester: doc.semester,
      classId: doc.classId.toHexString(),
      subjectId: doc.subjectId.toHexString(),
      teacherId: doc.teacherId.toHexString(),
      day: doc.day,
      startTime: doc.startTime,
      endTime: doc.endTime,
      roomId: doc.roomId ? doc.roomId.toHexString() : null,
      room: doc.room ?? null,
      academicYear: academicYear
        ? {
            id: academicYear._id.toHexString(),
            year: academicYear.year,
            activeSemester: academicYear.activeSemester,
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
      teacher: teacher
        ? {
            id: teacher._id.toHexString(),
            nip: teacher.nip ?? null,
            name: teacher.name,
          }
        : null,
      createdAt: doc.createdAt ?? null,
      updatedAt: doc.updatedAt ?? null,
    };
  });
}

async function ensureReferencesExist(
  db: Db,
  refs: {
    academicYearId?: ObjectId;
    classId?: ObjectId;
    subjectId?: ObjectId;
    teacherId?: ObjectId;
  }
): Promise<void> {
  const checks: Promise<void>[] = [];

  if (refs.academicYearId) {
    const id = refs.academicYearId;
    checks.push(
      findAcademicYearById(db, id).then((doc) => {
        if (!doc) {
          throw new AppError(404, "ACADEMIC_YEAR_NOT_FOUND", "Tahun ajaran tidak ditemukan.");
        }
      })
    );
  }
  if (refs.classId) {
    const id = refs.classId;
    checks.push(
      findClassById(db, id).then((doc) => {
        if (!doc) {
          throw new AppError(404, "CLASS_NOT_FOUND", "Kelas tidak ditemukan.");
        }
      })
    );
  }
  if (refs.subjectId) {
    const id = refs.subjectId;
    checks.push(
      findSubjectById(db, id).then((doc) => {
        if (!doc) {
          throw new AppError(404, "SUBJECT_NOT_FOUND", "Mata pelajaran tidak ditemukan.");
        }
      })
    );
  }
  if (refs.teacherId) {
    const id = refs.teacherId;
    checks.push(
      findTeacherById(db, id).then((doc) => {
        if (!doc) {
          throw new AppError(404, "TEACHER_NOT_FOUND", "Guru tidak ditemukan.");
        }
      })
    );
  }

  await Promise.all(checks);
}

export async function getAllSchedules(
  db: Db,
  actor: { userIdHex: string; role: UserRole },
  query: ListSchedulesQuery
) {
  const filter: ScheduleListFilter = {};

  if (query.academicYearId) {
    filter.academicYearId = new ObjectId(query.academicYearId);
  }
  if (query.semester) {
    filter.semester = query.semester;
  }
  if (query.subjectId) {
    filter.subjectId = new ObjectId(query.subjectId);
  }
  if (query.day) {
    filter.day = query.day;
  }
  if (query.roomId) {
    filter.roomId = new ObjectId(query.roomId);
  }
  if (query.room) {
    filter.room = query.room;
  }
  if (query.search) {
    filter.search = query.search;
  }

  const actorUserId = new ObjectId(actor.userIdHex);

  if (actor.role === "teacher") {
    // Jangan percaya teacherId dari client untuk identitas diri
    const teacher = await findTeacherByUserId(db, actorUserId);
    if (!teacher) {
      throw new AppError(404, "TEACHER_NOT_FOUND", "Profil guru untuk akun ini tidak ditemukan.");
    }
    filter.teacherId = teacher._id;
    if (query.classId) {
      filter.classId = new ObjectId(query.classId);
    }
  } else if (actor.role === "student") {
    // Siswa hanya melihat jadwal kelasnya sendiri berdasarkan enrollments
    const student = await findStudentByUserId(db, actorUserId);
    if (!student) {
      throw new AppError(404, "STUDENT_NOT_FOUND", "Profil siswa untuk akun ini tidak ditemukan.");
    }
    const enrollments = await findEnrollmentsByStudentId(
      db,
      student._id,
      filter.academicYearId
    );
    const enrolledClassIds = enrollments.map((e) => e.classId);
    if (enrolledClassIds.length === 0) {
      return {
        items: [],
        meta: { page: query.page, limit: query.limit, total: 0 },
      };
    }

    if (query.classId) {
      const requestedClassId = new ObjectId(query.classId);
      const isAllowed = enrolledClassIds.some((cid) => cid.equals(requestedClassId));
      if (!isAllowed) {
        throw new AppError(
          403,
          "FORBIDDEN",
          "Anda hanya dapat melihat jadwal kelas tempat Anda terdaftar."
        );
      }
      filter.classIds = [requestedClassId];
    } else {
      filter.classIds = enrolledClassIds;
    }

    if (query.teacherId) {
      filter.teacherId = new ObjectId(query.teacherId);
    }
  } else {
    // admin / principal dapat memfilter bebas
    if (query.classId) {
      filter.classId = new ObjectId(query.classId);
    }
    if (query.teacherId) {
      filter.teacherId = new ObjectId(query.teacherId);
    }
  }

  const { items, total } = await listSchedules(db, filter, {
    page: query.page,
    limit: query.limit,
  });

  return {
    items: await enrichSchedules(db, items),
    meta: {
      page: query.page,
      limit: query.limit,
      total,
    },
  };
}

async function validateAgainstScheduleSettings(
  db: Db,
  day: DayOfWeek,
  startTime: string,
  endTime: string
): Promise<void> {
  const settings = await findScheduleSettings(db);
  if (!settings) return;

  if (!settings.activeDays.includes(day)) {
    throw new AppError(
      400,
      "INACTIVE_SCHOOL_DAY",
      `Hari "${day}" tidak termasuk hari aktif sekolah pada konfigurasi jadwal.`
    );
  }

  for (const slot of settings.slots) {
    if (slot.isBreak && startTime < slot.endTime && endTime > slot.startTime) {
      throw new AppError(
        400,
        "SCHEDULE_IN_BREAK_SLOT",
        `Jam jadwal (${startTime}-${endTime}) bertumpuk dengan slot istirahat "${slot.label}" (${slot.startTime}-${slot.endTime}).`
      );
    }
  }
}

async function resolveRoomFields(
  db: Db,
  roomIdStr?: string | null,
  roomStr?: string | null
): Promise<{ roomId: ObjectId | null; room: string | null }> {
  if (roomIdStr) {
    const roomId = parseObjectId(roomIdStr, "roomId");
    const roomDoc = await findRoomById(db, roomId);
    if (!roomDoc) {
      throw new AppError(404, "ROOM_NOT_FOUND", "Ruang tidak ditemukan.");
    }
    if (!roomDoc.isActive) {
      throw new AppError(400, "ROOM_INACTIVE", `Ruang "${roomDoc.name}" sedang nonaktif.`);
    }
    return { roomId, room: roomStr ?? roomDoc.name };
  }
  return { roomId: null, room: roomStr ?? null };
}

function getConflictReason(
  conflict: WithId<ScheduleDoc>,
  classId: ObjectId,
  teacherId: ObjectId
): string {
  if (conflict.classId.equals(classId)) return "kelas";
  if (conflict.teacherId.equals(teacherId)) return "guru";
  return "ruang";
}

export async function addSchedule(
  db: Db,
  actorUserIdHex: string,
  input: CreateScheduleInput
) {
  const academicYearId = new ObjectId(input.academicYearId);
  const classId = new ObjectId(input.classId);
  const subjectId = new ObjectId(input.subjectId);
  const teacherId = new ObjectId(input.teacherId);

  await Promise.all([
    ensureReferencesExist(db, {
      academicYearId,
      classId,
      subjectId,
      teacherId,
    }),
    validateAgainstScheduleSettings(db, input.day, input.startTime, input.endTime),
  ]);

  const resolvedRoom = await resolveRoomFields(db, input.roomId, input.room);

  const conflict = await findOverlappingSchedule(db, {
    academicYearId,
    semester: input.semester,
    day: input.day,
    classId,
    teacherId,
    roomId: resolvedRoom.roomId,
    room: resolvedRoom.room,
    startTime: input.startTime,
    endTime: input.endTime,
  });

  if (conflict) {
    const reason = getConflictReason(conflict, classId, teacherId);
    throw new AppError(
      409,
      "SCHEDULE_CONFLICT",
      `Jadwal bentrok untuk ${reason} yang sama pada hari ${input.day} (${conflict.startTime}-${conflict.endTime}).`
    );
  }

  const now = new Date();
  const created = await createSchedule(db, {
    academicYearId,
    semester: input.semester,
    classId,
    subjectId,
    teacherId,
    ...(resolvedRoom.roomId ? { roomId: resolvedRoom.roomId } : {}),
    ...(resolvedRoom.room ? { room: resolvedRoom.room } : {}),
    day: input.day,
    startTime: input.startTime,
    endTime: input.endTime,
    createdAt: now,
    updatedAt: now,
  });

  await createAuditLog(
    db,
    new ObjectId(actorUserIdHex),
    "schedule.create",
    `schedule:${created._id.toHexString()}`
  );

  const [enriched] = await enrichSchedules(db, [created]);
  return enriched;
}

export async function bulkAddSchedules(
  db: Db,
  actorUserIdHex: string,
  input: BulkCreateSchedulesInput
) {
  const created: unknown[] = [];
  const failed: Array<{
    index: number;
    code: string;
    message: string;
    item: CreateScheduleInput;
  }> = [];

  for (let i = 0; i < input.items.length; i += 1) {
    const item = input.items[i];
    try {
      const result = await addSchedule(db, actorUserIdHex, item);
      created.push(result);
    } catch (err) {
      if (err instanceof AppError) {
        failed.push({
          index: i,
          code: err.code,
          message: err.message,
          item,
        });
      } else {
        failed.push({
          index: i,
          code: "INTERNAL_ERROR",
          message: err instanceof Error ? err.message : "Gagal membuat jadwal.",
          item,
        });
      }
    }
  }

  return {
    created,
    failed,
    summary: {
      total: input.items.length,
      createdCount: created.length,
      failedCount: failed.length,
    },
  };
}

export async function editSchedule(
  db: Db,
  actorUserIdHex: string,
  idParam: string,
  input: UpdateScheduleInput
) {
  const id = parseObjectId(idParam, "id");
  const existing = await findScheduleById(db, id);
  if (!existing) {
    throw new AppError(404, "SCHEDULE_NOT_FOUND", "Jadwal tidak ditemukan.");
  }

  const nextAcademicYearId = input.academicYearId
    ? new ObjectId(input.academicYearId)
    : existing.academicYearId;
  const nextSemester = input.semester ?? existing.semester;
  const nextClassId = input.classId ? new ObjectId(input.classId) : existing.classId;
  const nextSubjectId = input.subjectId ? new ObjectId(input.subjectId) : existing.subjectId;
  const nextTeacherId = input.teacherId ? new ObjectId(input.teacherId) : existing.teacherId;
  const nextDay = input.day ?? existing.day;
  const nextStartTime = input.startTime ?? existing.startTime;
  const nextEndTime = input.endTime ?? existing.endTime;

  if (nextEndTime <= nextStartTime) {
    throw new AppError(400, "INVALID_TIME_RANGE", "endTime harus lebih besar dari startTime.");
  }

  const nextRoomIdInput =
    input.roomId !== undefined
      ? input.roomId
      : existing.roomId
        ? existing.roomId.toHexString()
        : null;
  const nextRoomInput =
    input.room !== undefined ? input.room : (existing.room ?? null);

  await Promise.all([
    ensureReferencesExist(db, {
      ...(input.academicYearId ? { academicYearId: nextAcademicYearId } : {}),
      ...(input.classId ? { classId: nextClassId } : {}),
      ...(input.subjectId ? { subjectId: nextSubjectId } : {}),
      ...(input.teacherId ? { teacherId: nextTeacherId } : {}),
    }),
    validateAgainstScheduleSettings(db, nextDay, nextStartTime, nextEndTime),
  ]);

  const resolvedRoom = await resolveRoomFields(db, nextRoomIdInput, nextRoomInput);

  const conflict = await findOverlappingSchedule(db, {
    academicYearId: nextAcademicYearId,
    semester: nextSemester,
    day: nextDay,
    classId: nextClassId,
    teacherId: nextTeacherId,
    roomId: resolvedRoom.roomId,
    room: resolvedRoom.room,
    startTime: nextStartTime,
    endTime: nextEndTime,
    excludeId: id,
  });

  if (conflict) {
    const reason = getConflictReason(conflict, nextClassId, nextTeacherId);
    throw new AppError(
      409,
      "SCHEDULE_CONFLICT",
      `Jadwal bentrok untuk ${reason} yang sama pada hari ${nextDay} (${conflict.startTime}-${conflict.endTime}).`
    );
  }

  const setFields: Partial<ScheduleDoc> = {};
  if (input.academicYearId !== undefined) setFields.academicYearId = nextAcademicYearId;
  if (input.semester !== undefined) setFields.semester = nextSemester;
  if (input.classId !== undefined) setFields.classId = nextClassId;
  if (input.subjectId !== undefined) setFields.subjectId = nextSubjectId;
  if (input.teacherId !== undefined) setFields.teacherId = nextTeacherId;
  if (input.roomId !== undefined) setFields.roomId = resolvedRoom.roomId;
  if (input.room !== undefined || input.roomId !== undefined) {
    setFields.room = resolvedRoom.room;
  }
  if (input.day !== undefined) setFields.day = nextDay;
  if (input.startTime !== undefined) setFields.startTime = nextStartTime;
  if (input.endTime !== undefined) setFields.endTime = nextEndTime;

  const updated = await updateScheduleById(db, id, setFields);
  if (!updated) {
    throw new AppError(404, "SCHEDULE_NOT_FOUND", "Jadwal tidak ditemukan.");
  }

  await createAuditLog(
    db,
    new ObjectId(actorUserIdHex),
    "schedule.update",
    `schedule:${id.toHexString()}`
  );

  const [enriched] = await enrichSchedules(db, [updated]);
  return enriched;
}

export async function removeSchedule(
  db: Db,
  actorUserIdHex: string,
  idParam: string
) {
  const id = parseObjectId(idParam, "id");
  const existing = await findScheduleById(db, id);
  if (!existing) {
    throw new AppError(404, "SCHEDULE_NOT_FOUND", "Jadwal tidak ditemukan.");
  }

  await deleteScheduleById(db, id);
  await createAuditLog(
    db,
    new ObjectId(actorUserIdHex),
    "schedule.delete",
    `schedule:${id.toHexString()}`
  );

  return { deleted: true };
}
