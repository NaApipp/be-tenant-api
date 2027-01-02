import { Db, ObjectId, WithId } from "mongodb";
import {
  SchoolDoc,
  StudentMutationDoc,
  getTenantCollections,
} from "../../database/collections";
import { AppError } from "../../utils/errors";
import { parseObjectId } from "../../utils/objectId";
import {
  createStudentMutation,
  deleteStudentMutationById,
  findStudentMutationById,
  listStudentMutations,
  updateStudentMutationById,
} from "./student-mutations.repository";
import {
  CreateStudentMutationInput,
  ListStudentMutationsQuery,
  UpdateStudentMutationInput,
  UpdateStudentMutationStatusInput,
} from "./student-mutations.schema";

async function enrichMutations(db: Db, docs: WithId<StudentMutationDoc>[]) {
  if (docs.length === 0) return [];
  const { students, classes } = getTenantCollections(db);

  const studentIds = Array.from(new Set(docs.map((d) => d.studentId.toHexString()))).map(
    (id) => new ObjectId(id)
  );
  const classIds = Array.from(
    new Set(
      docs
        .flatMap((d) => [d.fromClassId?.toHexString(), d.toClassId?.toHexString()])
        .filter((v): v is string => Boolean(v))
    )
  ).map((id) => new ObjectId(id));

  const [studentDocs, classDocs] = await Promise.all([
    students.find({ _id: { $in: studentIds } }).toArray(),
    classIds.length > 0 ? classes.find({ _id: { $in: classIds } }).toArray() : [],
  ]);

  const studentMap = new Map(studentDocs.map((s) => [s._id.toHexString(), s]));
  const classMap = new Map(classDocs.map((c) => [c._id.toHexString(), c]));

  return docs.map((doc) => {
    const student = studentMap.get(doc.studentId.toHexString());
    const fromClass = doc.fromClassId
      ? classMap.get(doc.fromClassId.toHexString())
      : null;
    const toClass = doc.toClassId ? classMap.get(doc.toClassId.toHexString()) : null;

    return {
      id: doc._id.toHexString(),
      studentId: doc.studentId.toHexString(),
      academicYearId: doc.academicYearId ? doc.academicYearId.toHexString() : null,
      type: doc.type,
      status: doc.status ?? "pending",
      mutationDate: doc.mutationDate,
      fromClassId: doc.fromClassId ? doc.fromClassId.toHexString() : null,
      toClassId: doc.toClassId ? doc.toClassId.toHexString() : null,
      targetSchool: doc.targetSchool ?? null,
      originSchool: doc.originSchool ?? null,
      letterNumber: doc.letterNumber ?? null,
      reason: doc.reason ?? null,
      notes: doc.notes ?? null,
      student: student
        ? { id: student._id.toHexString(), nisn: student.nisn, name: student.name }
        : null,
      fromClass: fromClass
        ? { id: fromClass._id.toHexString(), name: fromClass.name, grade: fromClass.grade }
        : null,
      toClass: toClass
        ? { id: toClass._id.toHexString(), name: toClass.name, grade: toClass.grade }
        : null,
      createdAt: doc.createdAt ?? null,
      updatedAt: doc.updatedAt ?? null,
    };
  });
}

export async function getAllStudentMutations(
  db: Db,
  query: ListStudentMutationsQuery
) {
  const { items, total } = await listStudentMutations(
    db,
    {
      ...(query.studentId ? { studentId: parseObjectId(query.studentId, "studentId") } : {}),
      ...(query.academicYearId
        ? { academicYearId: parseObjectId(query.academicYearId, "academicYearId") }
        : {}),
      ...(query.type ? { type: query.type } : {}),
      ...(query.startDate ? { startDate: query.startDate } : {}),
      ...(query.endDate ? { endDate: query.endDate } : {}),
      ...(query.search ? { search: query.search } : {}),
    },
    { page: query.page, limit: query.limit }
  );

  return {
    items: await enrichMutations(db, items),
    meta: { page: query.page, limit: query.limit, total },
  };
}

export async function addStudentMutation(
  db: Db,
  actorUserIdHex: string,
  input: CreateStudentMutationInput
) {
  const { students, users, classes, enrollments, academicYears, auditLogs } =
    getTenantCollections(db);
  const actorUserId = parseObjectId(actorUserIdHex, "userId");
  const studentId = parseObjectId(input.studentId, "studentId");
  const student = await students.findOne({ _id: studentId });
  if (!student) {
    throw new AppError(404, "STUDENT_NOT_FOUND", "Siswa tidak ditemukan.");
  }

  let academicYearId: ObjectId | undefined;
  if (input.academicYearId) {
    academicYearId = parseObjectId(input.academicYearId, "academicYearId");
    const year = await academicYears.findOne({ _id: academicYearId });
    if (!year) {
      throw new AppError(404, "ACADEMIC_YEAR_NOT_FOUND", "Tahun ajaran tidak ditemukan.");
    }
  } else {
    const activeYear = await academicYears.findOne({ isActive: true });
    academicYearId = activeYear?._id;
  }

  const fromClassId = input.fromClassId
    ? parseObjectId(input.fromClassId, "fromClassId")
    : null;
  const toClassId = input.toClassId
    ? parseObjectId(input.toClassId, "toClassId")
    : null;

  if (toClassId) {
    const toClass = await classes.findOne({ _id: toClassId });
    if (!toClass) {
      throw new AppError(404, "CLASS_NOT_FOUND", "Kelas tujuan tidak ditemukan.");
    }
  }

  const now = new Date();

  // Sinkronisasi status siswa / enrollment sesuai jenis mutasi
  if (input.type === "keluar") {
    await Promise.all([
      students.updateOne({ _id: studentId }, { $set: { status: "inactive", updatedAt: now } }),
      users.updateOne({ _id: student.userId }, { $set: { status: "inactive", updatedAt: now } }),
    ]);
  } else if (input.type === "masuk") {
    await Promise.all([
      students.updateOne({ _id: studentId }, { $set: { status: "active", updatedAt: now } }),
      users.updateOne({ _id: student.userId }, { $set: { status: "active", updatedAt: now } }),
    ]);
    if (toClassId && academicYearId) {
      await enrollments.updateOne(
        { studentId, academicYearId },
        {
          $set: { classId: toClassId },
          $setOnInsert: { studentId, academicYearId, createdAt: now },
        },
        { upsert: true }
      );
    }
  } else if (input.type === "pindah_kelas" && toClassId && academicYearId) {
    await enrollments.updateOne(
      { studentId, academicYearId },
      {
        $set: { classId: toClassId },
        $setOnInsert: { studentId, academicYearId, createdAt: now },
      },
      { upsert: true }
    );
  }

  const created = await createStudentMutation(db, {
    studentId,
    ...(academicYearId ? { academicYearId } : {}),
    type: input.type,
    mutationDate: input.mutationDate,
    fromClassId,
    toClassId,
    targetSchool: input.targetSchool ?? null,
    originSchool: input.originSchool ?? null,
    letterNumber: input.letterNumber ?? null,
    reason: input.reason ?? null,
    notes: input.notes ?? null,
    recordedBy: actorUserId,
    createdAt: now,
    updatedAt: now,
  });

  await auditLogs.insertOne({
    userId: actorUserId,
    action: "student_mutation.create",
    target: `student_mutation:${created._id.toHexString()}`,
    createdAt: now,
  });

  const [enriched] = await enrichMutations(db, [created]);
  return enriched;
}

export async function editStudentMutation(
  db: Db,
  idParam: string,
  input: UpdateStudentMutationInput
) {
  const id = parseObjectId(idParam, "id");
  const existing = await findStudentMutationById(db, id);
  if (!existing) {
    throw new AppError(404, "MUTATION_NOT_FOUND", "Data mutasi siswa tidak ditemukan.");
  }

  const updated = await updateStudentMutationById(db, id, input);
  if (!updated) {
    throw new AppError(404, "MUTATION_NOT_FOUND", "Data mutasi siswa tidak ditemukan.");
  }

  const [enriched] = await enrichMutations(db, [updated]);
  return enriched;
}

export async function removeStudentMutation(db: Db, idParam: string) {
  const id = parseObjectId(idParam, "id");
  const deleted = await deleteStudentMutationById(db, id);
  if (!deleted) {
    throw new AppError(404, "MUTATION_NOT_FOUND", "Data mutasi siswa tidak ditemukan.");
  }
  return { deleted: true, id: idParam };
}

export async function changeStudentMutationStatus(
  db: Db,
  actorUserIdHex: string,
  idParam: string,
  input: UpdateStudentMutationStatusInput
) {
  const { students, users, enrollments, auditLogs } = getTenantCollections(db);
  const actorUserId = parseObjectId(actorUserIdHex, "userId");
  const id = parseObjectId(idParam, "id");

  const existing = await findStudentMutationById(db, id);
  if (!existing) {
    throw new AppError(404, "MUTATION_NOT_FOUND", "Data mutasi siswa tidak ditemukan.");
  }

  const now = new Date();
  const updated = await updateStudentMutationById(db, id, {
    status: input.status,
    ...(input.letterNumber !== undefined ? { letterNumber: input.letterNumber } : {}),
    ...(input.notes !== undefined ? { notes: input.notes } : {}),
  });
  if (!updated) {
    throw new AppError(404, "MUTATION_NOT_FOUND", "Data mutasi siswa tidak ditemukan.");
  }

  if (input.status === "approved") {
    const student = await students.findOne({ _id: existing.studentId });
    if (student) {
      if (existing.type === "keluar") {
        await Promise.all([
          students.updateOne(
            { _id: existing.studentId },
            { $set: { status: "inactive", updatedAt: now } }
          ),
          users.updateOne(
            { _id: student.userId },
            { $set: { status: "inactive", updatedAt: now } }
          ),
        ]);
      } else if (existing.type === "masuk") {
        await Promise.all([
          students.updateOne(
            { _id: existing.studentId },
            { $set: { status: "active", updatedAt: now } }
          ),
          users.updateOne(
            { _id: student.userId },
            { $set: { status: "active", updatedAt: now } }
          ),
        ]);
        if (existing.toClassId && existing.academicYearId) {
          await enrollments.updateOne(
            { studentId: existing.studentId, academicYearId: existing.academicYearId },
            {
              $set: { classId: existing.toClassId },
              $setOnInsert: {
                studentId: existing.studentId,
                academicYearId: existing.academicYearId,
                createdAt: now,
              },
            },
            { upsert: true }
          );
        }
      } else if (
        existing.type === "pindah_kelas" &&
        existing.toClassId &&
        existing.academicYearId
      ) {
        await enrollments.updateOne(
          { studentId: existing.studentId, academicYearId: existing.academicYearId },
          {
            $set: { classId: existing.toClassId },
            $setOnInsert: {
              studentId: existing.studentId,
              academicYearId: existing.academicYearId,
              createdAt: now,
            },
          },
          { upsert: true }
        );
      }
    }
  }

  await auditLogs.insertOne({
    userId: actorUserId,
    action: "student_mutation.status_update",
    target: `student_mutation:${id.toHexString()}`,
    createdAt: now,
  });

  const [enriched] = await enrichMutations(db, [updated]);
  return enriched;
}

export async function getStudentMutationPrintData(
  db: Db,
  idParam: string,
  school?: SchoolDoc
) {
  const { schoolProfile, users } = getTenantCollections(db);
  const id = parseObjectId(idParam, "id");

  const existing = await findStudentMutationById(db, id);
  if (!existing) {
    throw new AppError(404, "MUTATION_NOT_FOUND", "Data mutasi siswa tidak ditemukan.");
  }

  const [[mutation], profile, principal] = await Promise.all([
    enrichMutations(db, [existing]),
    schoolProfile.findOne({}),
    users.findOne(
      { role: "principal", status: "active" },
      { projection: { name: 1, identifier: 1 } }
    ),
  ]);

  return {
    ...mutation,
    school: {
      name: school?.name ?? null,
      npsn: profile?.npsn ?? null,
      logo_sekolah: profile?.logo_sekolah ?? null,
      logoPemda: profile?.logoPemda ?? null,
      kopBaris1: profile?.kopBaris1 ?? null,
      kopBaris2: profile?.kopBaris2 ?? null,
      alamatLengkap: profile?.alamatLengkap ?? null,
      teleponEmailKop: profile?.teleponEmailKop ?? null,
    },
    administration: {
      principalName: principal?.name ?? null,
      principalNip: principal?.identifier ?? null,
    },
  };
}
