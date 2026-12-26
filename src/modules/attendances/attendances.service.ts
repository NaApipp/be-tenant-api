import { Db, ObjectId, WithId } from "mongodb";
import { AttendanceDoc, UserRole } from "../../database/collections";
import { AppError } from "../../utils/errors";
import { parseObjectId } from "../../utils/objectId";
import {
  AttendanceListFilter,
  bulkUpsertAttendances,
  countEnrolledStudentsInClass,
  createAuditLog,
  findAttendanceById,
  findClassById,
  findHomeroomClassesByTeacherId,
  findStudentByUserId,
  findTeacherByUserId,
  listAttendances,
  updateAttendanceStatusById,
} from "./attendances.repository";
import {
  BulkUpsertAttendanceInput,
  ListAttendancesQuery,
  UpdateAttendanceInput,
} from "./attendances.schema";

function formatAttendance(doc: WithId<AttendanceDoc>) {
  return {
    id: doc._id.toHexString(),
    studentId: doc.studentId.toHexString(),
    classId: doc.classId.toHexString(),
    date: doc.date,
    status: doc.status,
    recordedBy: doc.recordedBy.toHexString(),
    createdAt: doc.createdAt ?? null,
    updatedAt: doc.updatedAt ?? null,
  };
}

export async function getAllAttendances(
  db: Db,
  actor: { userIdHex: string; role: UserRole },
  query: ListAttendancesQuery
) {
  const filter: AttendanceListFilter = {};
  if (query.date) filter.date = query.date;
  if (query.startDate) filter.startDate = query.startDate;
  if (query.endDate) filter.endDate = query.endDate;
  if (query.status) filter.status = query.status;

  const actorUserId = new ObjectId(actor.userIdHex);

  if (actor.role === "teacher") {
    const teacher = await findTeacherByUserId(db, actorUserId);
    if (!teacher) {
      throw new AppError(404, "TEACHER_NOT_FOUND", "Profil guru untuk akun ini tidak ditemukan.");
    }
    const homeroomClasses = await findHomeroomClassesByTeacherId(db, teacher._id);
    const homeroomClassIds = homeroomClasses.map((c) => c._id);

    if (homeroomClassIds.length === 0) {
      return {
        items: [],
        meta: { page: query.page, limit: query.limit, total: 0 },
      };
    }

    if (query.classId) {
      const requestedClassId = new ObjectId(query.classId);
      const isHomeroom = homeroomClassIds.some((cid) => cid.equals(requestedClassId));
      if (!isHomeroom) {
        throw new AppError(
          403,
          "FORBIDDEN",
          "Anda hanya dapat melihat absensi kelas yang Anda walikan."
        );
      }
      filter.classIds = [requestedClassId];
    } else {
      filter.classIds = homeroomClassIds;
    }

    if (query.studentId) {
      filter.studentId = new ObjectId(query.studentId);
    }
  } else if (actor.role === "student") {
    // Siswa hanya melihat data absensi miliknya sendiri
    const student = await findStudentByUserId(db, actorUserId);
    if (!student) {
      throw new AppError(404, "STUDENT_NOT_FOUND", "Profil siswa untuk akun ini tidak ditemukan.");
    }
    if (query.studentId && query.studentId !== student._id.toHexString()) {
      throw new AppError(
        403,
        "FORBIDDEN",
        "Anda hanya dapat melihat data absensi milik Anda sendiri."
      );
    }
    filter.studentId = student._id;
    if (query.classId) {
      filter.classId = new ObjectId(query.classId);
    }
  } else {
    // admin / principal
    if (query.classId) filter.classId = new ObjectId(query.classId);
    if (query.studentId) filter.studentId = new ObjectId(query.studentId);
  }

  const { items, total } = await listAttendances(db, filter, {
    page: query.page,
    limit: query.limit,
  });

  return {
    items: items.map(formatAttendance),
    meta: {
      page: query.page,
      limit: query.limit,
      total,
    },
  };
}

export async function recordClassAttendances(
  db: Db,
  actor: { userIdHex: string; role: UserRole },
  input: BulkUpsertAttendanceInput
) {
  const actorUserId = new ObjectId(actor.userIdHex);
  const classId = new ObjectId(input.classId);

  const classDoc = await findClassById(db, classId);
  if (!classDoc) {
    throw new AppError(404, "CLASS_NOT_FOUND", "Kelas tidak ditemukan.");
  }

  if (actor.role === "teacher") {
    const teacher = await findTeacherByUserId(db, actorUserId);
    if (!teacher) {
      throw new AppError(404, "TEACHER_NOT_FOUND", "Profil guru untuk akun ini tidak ditemukan.");
    }
    if (!classDoc.homeroomTeacherId || !classDoc.homeroomTeacherId.equals(teacher._id)) {
      throw new AppError(
        403,
        "FORBIDDEN",
        "Hanya wali kelas atau admin yang dapat menginput absensi kelas ini."
      );
    }
  }

  // Deduplikasi studentId (jika ada duplikat di payload, pakai entri terakhir)
  const recordMap = new Map<string, (typeof input.records)[number]["status"]>();
  for (const r of input.records) {
    recordMap.set(r.studentId, r.status);
  }

  const uniqueStudentIds = Array.from(recordMap.keys()).map((id) => new ObjectId(id));
  const enrolledCount = await countEnrolledStudentsInClass(
    db,
    classId,
    classDoc.academicYearId,
    uniqueStudentIds
  );

  if (enrolledCount !== uniqueStudentIds.length) {
    throw new AppError(
      400,
      "INVALID_STUDENT_IDS",
      "Sebagian studentId tidak terdaftar pada kelas dan tahun ajaran ini."
    );
  }

  const records = Array.from(recordMap.entries()).map(([studentIdHex, status]) => ({
    studentId: new ObjectId(studentIdHex),
    status,
  }));

  const stats = await bulkUpsertAttendances(db, {
    classId,
    date: input.date,
    recordedBy: actorUserId,
    records,
  });

  await createAuditLog(
    db,
    actorUserId,
    "attendance.bulk_upsert",
    `class:${classId.toHexString()}:${input.date}`
  );

  return {
    classId: classId.toHexString(),
    date: input.date,
    totalProcessed: records.length,
    insertedCount: stats.upsertedCount,
    updatedCount: stats.modifiedCount,
  };
}

export async function editAttendance(
  db: Db,
  actor: { userIdHex: string; role: UserRole },
  idParam: string,
  input: UpdateAttendanceInput
) {
  const actorUserId = new ObjectId(actor.userIdHex);
  const id = parseObjectId(idParam, "id");

  const existing = await findAttendanceById(db, id);
  if (!existing) {
    throw new AppError(404, "ATTENDANCE_NOT_FOUND", "Data absensi tidak ditemukan.");
  }

  if (actor.role === "teacher") {
    const teacher = await findTeacherByUserId(db, actorUserId);
    if (!teacher) {
      throw new AppError(404, "TEACHER_NOT_FOUND", "Profil guru untuk akun ini tidak ditemukan.");
    }
    const classDoc = await findClassById(db, existing.classId);
    if (
      !classDoc ||
      !classDoc.homeroomTeacherId ||
      !classDoc.homeroomTeacherId.equals(teacher._id)
    ) {
      throw new AppError(
        403,
        "FORBIDDEN",
        "Hanya wali kelas atau admin yang dapat mengubah absensi kelas ini."
      );
    }
  }

  const updated = await updateAttendanceStatusById(db, id, input.status, actorUserId);
  if (!updated) {
    throw new AppError(404, "ATTENDANCE_NOT_FOUND", "Data absensi tidak ditemukan.");
  }

  await createAuditLog(
    db,
    actorUserId,
    "attendance.update",
    `attendance:${id.toHexString()}`
  );

  return formatAttendance(updated);
}
