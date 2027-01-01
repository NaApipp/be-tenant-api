import { Db, ObjectId, WithId } from "mongodb";
import * as XLSX from "xlsx";
import { AttendanceDoc, UserRole, getTenantCollections } from "../../database/collections";
import { AppError } from "../../utils/errors";
import { parseObjectId } from "../../utils/objectId";
import {
  AttendanceListFilter,
  bulkUpsertAttendances,
  countEnrolledStudentsInClass,
  createAuditLog,
  findAttendanceById,
  findAttendanceRelationsByIds,
  findClassById,
  findHomeroomClassesByTeacherId,
  findStudentByUserId,
  findTeacherByUserId,
  listAttendances,
  updateAttendanceStatusById,
} from "./attendances.repository";
import {
  BulkUpsertAttendanceInput,
  ExportAttendancesQuery,
  ListAttendancesQuery,
  UpdateAttendanceInput,
} from "./attendances.schema";

async function enrichAttendances(db: Db, docs: WithId<AttendanceDoc>[]) {
  if (docs.length === 0) return [];

  const studentIdMap = new Map<string, ObjectId>();
  const classIdMap = new Map<string, ObjectId>();
  const recordedByIdMap = new Map<string, ObjectId>();

  for (const doc of docs) {
    studentIdMap.set(doc.studentId.toHexString(), doc.studentId);
    classIdMap.set(doc.classId.toHexString(), doc.classId);
    recordedByIdMap.set(doc.recordedBy.toHexString(), doc.recordedBy);
  }

  const { studentDocs, classDocs, userDocs } = await findAttendanceRelationsByIds(db, {
    studentIds: Array.from(studentIdMap.values()),
    classIds: Array.from(classIdMap.values()),
    recordedByUserIds: Array.from(recordedByIdMap.values()),
  });

  const studentMap = new Map(studentDocs.map((s) => [s._id.toHexString(), s]));
  const classMap = new Map(classDocs.map((c) => [c._id.toHexString(), c]));
  const userMap = new Map(userDocs.map((u) => [u._id.toHexString(), u]));

  return docs.map((doc) => {
    const student = studentMap.get(doc.studentId.toHexString());
    const classDoc = classMap.get(doc.classId.toHexString());
    const recordedByUser = userMap.get(doc.recordedBy.toHexString());

    return {
      id: doc._id.toHexString(),
      studentId: doc.studentId.toHexString(),
      classId: doc.classId.toHexString(),
      date: doc.date,
      status: doc.status,
      recordedBy: doc.recordedBy.toHexString(),
      student: student
        ? {
            id: student._id.toHexString(),
            nisn: student.nisn,
            name: student.name,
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
      recordedByUser: recordedByUser
        ? {
            id: recordedByUser._id.toHexString(),
            name: recordedByUser.name ?? null,
            identifier: recordedByUser.identifier,
            role: recordedByUser.role,
          }
        : null,
      createdAt: doc.createdAt ?? null,
      updatedAt: doc.updatedAt ?? null,
    };
  });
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
  if (query.search) filter.search = query.search;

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
    items: await enrichAttendances(db, items),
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

  const [enriched] = await enrichAttendances(db, [updated]);
  return enriched;
}

export async function exportAttendancesFile(
  db: Db,
  actor: { userIdHex: string; role: UserRole },
  query: ExportAttendancesQuery
): Promise<{ buffer: Buffer; filename: string; contentType: string }> {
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

    if (query.classId) {
      const requestedClassId = new ObjectId(query.classId);
      if (!homeroomClassIds.some((cid) => cid.equals(requestedClassId))) {
        throw new AppError(
          403,
          "FORBIDDEN",
          "Anda hanya dapat mengekspor absensi kelas yang Anda walikan."
        );
      }
      filter.classIds = [requestedClassId];
    } else {
      filter.classIds = homeroomClassIds;
    }
  } else {
    if (query.classId) {
      filter.classId = new ObjectId(query.classId);
    } else if (query.academicYearId) {
      const { classes } = getTenantCollections(db);
      const yearClasses = await classes
        .find({ academicYearId: new ObjectId(query.academicYearId) }, { projection: { _id: 1 } })
        .toArray();
      filter.classIds = yearClasses.map((c) => c._id);
    }
  }

  let items: WithId<AttendanceDoc>[] = [];
  if (!filter.classIds || filter.classIds.length > 0) {
    const result = await listAttendances(db, filter, { page: 1, limit: 10000 });
    items = result.items;
  }

  const enriched = await enrichAttendances(db, items);
  const rows = enriched.map((item, idx) => ({
    No: idx + 1,
    Tanggal: item.date,
    NISN: item.student?.nisn ?? "",
    Nama_Siswa: item.student?.name ?? "",
    Kelas: item.class?.name ?? "",
    Tingkat: item.class?.grade ?? "",
    Status: item.status,
    Dicatat_Oleh: item.recordedByUser?.name ?? item.recordedByUser?.identifier ?? "",
  }));

  const worksheet = XLSX.utils.json_to_sheet(
    rows.length > 0
      ? rows
      : [
          {
            No: "",
            Tanggal: "",
            NISN: "",
            Nama_Siswa: "",
            Kelas: "",
            Tingkat: "",
            Status: "",
            Dicatat_Oleh: "",
          },
        ]
  );
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Rekap Absensi");

  const dateSuffix = query.date ?? new Date().toISOString().slice(0, 10);
  if (query.format === "csv") {
    const csv = XLSX.utils.sheet_to_csv(worksheet);
    return {
      buffer: Buffer.from(csv, "utf-8"),
      filename: `rekap-absensi-${dateSuffix}.csv`,
      contentType: "text/csv; charset=utf-8",
    };
  }

  const buffer = XLSX.write(workbook, { type: "buffer", bookType: "xlsx" }) as Buffer;
  return {
    buffer,
    filename: `rekap-absensi-${dateSuffix}.xlsx`,
    contentType:
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  };
}
