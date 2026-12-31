import { Db, Filter, ObjectId, WithId } from "mongodb";
import {
  AcademicYearDoc,
  AttendanceDoc,
  ClassDoc,
  EnrollmentDoc,
  GradeDoc,
  NotificationDoc,
  ReportCardDoc,
  ReportCardSettingsDoc,
  ReportCardStatus,
  ReportCardSubmissionDoc,
  ScheduleDoc,
  Semester,
  StudentDoc,
  SubjectDoc,
  TeacherDoc,
  getTenantCollections,
} from "../../database/collections";
import { escapeRegex } from "../../utils/escapeRegex";

export async function findTeacherByUserId(
  db: Db,
  userId: ObjectId
): Promise<WithId<TeacherDoc> | null> {
  const { teachers } = getTenantCollections(db);
  return teachers.findOne({ userId });
}

export async function findStudentByUserId(
  db: Db,
  userId: ObjectId
): Promise<WithId<StudentDoc> | null> {
  const { students } = getTenantCollections(db);
  return students.findOne({ userId });
}

export async function findActiveAcademicYear(
  db: Db
): Promise<WithId<AcademicYearDoc> | null> {
  const { academicYears } = getTenantCollections(db);
  return academicYears.findOne({ isActive: true });
}

export async function findAcademicYearById(
  db: Db,
  id: ObjectId
): Promise<WithId<AcademicYearDoc> | null> {
  const { academicYears } = getTenantCollections(db);
  return academicYears.findOne({ _id: id });
}

export async function findClassById(
  db: Db,
  id: ObjectId
): Promise<WithId<ClassDoc> | null> {
  const { classes } = getTenantCollections(db);
  return classes.findOne({ _id: id });
}

export async function findClassesByHomeroomTeacher(
  db: Db,
  teacherId: ObjectId,
  academicYearId?: ObjectId
): Promise<WithId<ClassDoc>[]> {
  const { classes } = getTenantCollections(db);
  const filter: Filter<ClassDoc> = { homeroomTeacherId: teacherId };
  if (academicYearId) {
    filter.academicYearId = academicYearId;
  }
  return classes.find(filter).toArray();
}

export async function findSubjectById(
  db: Db,
  id: ObjectId
): Promise<WithId<SubjectDoc> | null> {
  const { subjects } = getTenantCollections(db);
  return subjects.findOne({ _id: id });
}

export async function findTeachingSchedule(
  db: Db,
  params: {
    academicYearId: ObjectId;
    semester: Semester;
    classId: ObjectId;
    subjectId: ObjectId;
    teacherId: ObjectId;
  }
): Promise<WithId<ScheduleDoc> | null> {
  const { schedules } = getTenantCollections(db);
  return schedules.findOne(params);
}

export async function findSchedulesByClassTerm(
  db: Db,
  classId: ObjectId,
  academicYearId: ObjectId,
  semester: Semester
): Promise<WithId<ScheduleDoc>[]> {
  const { schedules } = getTenantCollections(db);
  return schedules.find({ classId, academicYearId, semester }).toArray();
}

export async function findEnrollmentsByClassAndYear(
  db: Db,
  classId: ObjectId,
  academicYearId: ObjectId
): Promise<WithId<EnrollmentDoc>[]> {
  const { enrollments } = getTenantCollections(db);
  return enrollments.find({ classId, academicYearId }).toArray();
}

export async function findGradesForStudentsSubjectTerm(
  db: Db,
  params: {
    studentIds: ObjectId[];
    subjectId: ObjectId;
    academicYearId: ObjectId;
    semester: Semester;
  }
): Promise<WithId<GradeDoc>[]> {
  if (params.studentIds.length === 0) return [];
  const { grades } = getTenantCollections(db);
  return grades
    .find({
      studentId: { $in: params.studentIds },
      subjectId: params.subjectId,
      academicYearId: params.academicYearId,
      semester: params.semester,
    })
    .toArray();
}

export async function findAttendancesByClassAndStudents(
  db: Db,
  classId: ObjectId,
  studentIds: ObjectId[]
): Promise<WithId<AttendanceDoc>[]> {
  if (studentIds.length === 0) return [];
  const { attendances } = getTenantCollections(db);
  return attendances
    .find({
      classId,
      studentId: { $in: studentIds },
    })
    .toArray();
}

export async function upsertSubjectSubmission(
  db: Db,
  doc: Omit<ReportCardSubmissionDoc, "_id" | "createdAt" | "updatedAt">
): Promise<WithId<ReportCardSubmissionDoc>> {
  const { reportCardSubmissions } = getTenantCollections(db);
  const now = new Date();
  const result = await reportCardSubmissions.findOneAndUpdate(
    {
      academicYearId: doc.academicYearId,
      semester: doc.semester,
      classId: doc.classId,
      subjectId: doc.subjectId,
    },
    {
      $set: {
        teacherId: doc.teacherId,
        submittedBy: doc.submittedBy,
        status: doc.status,
        weights: doc.weights,
        items: doc.items,
        submittedAt: doc.submittedAt,
        updatedAt: now,
      },
      $setOnInsert: {
        createdAt: now,
      },
    },
    { upsert: true, returnDocument: "after" }
  );
  if (!result) {
    throw new Error("Gagal menyimpan submission nilai rapor.");
  }
  return result;
}

export async function findSubmissionsByClassTerm(
  db: Db,
  classId: ObjectId,
  academicYearId: ObjectId,
  semester: Semester
): Promise<WithId<ReportCardSubmissionDoc>[]> {
  const { reportCardSubmissions } = getTenantCollections(db);
  return reportCardSubmissions
    .find({ classId, academicYearId, semester })
    .toArray();
}

export async function markSubmissionsValidated(
  db: Db,
  ids: ObjectId[],
  validatedBy: ObjectId,
  validatedAt: Date
): Promise<void> {
  if (ids.length === 0) return;
  const { reportCardSubmissions } = getTenantCollections(db);
  await reportCardSubmissions.updateMany(
    { _id: { $in: ids } },
    {
      $set: {
        status: "validated",
        validatedBy,
        validatedAt,
        updatedAt: validatedAt,
      },
    }
  );
}

export async function upsertReportCard(
  db: Db,
  doc: Omit<ReportCardDoc, "_id" | "createdAt" | "updatedAt">
): Promise<WithId<ReportCardDoc>> {
  const { reportCards } = getTenantCollections(db);
  const now = new Date();
  const setFields: Record<string, unknown> = {
    classId: doc.classId,
    homeroomTeacherId: doc.homeroomTeacherId,
    status: doc.status,
    subjects: doc.subjects,
    averageScore: doc.averageScore,
    attendanceSummary: doc.attendanceSummary,
    homeroomNotes: doc.homeroomNotes,
    validatedBy: doc.validatedBy,
    validatedAt: doc.validatedAt,
    updatedAt: now,
  };
  const unsetFields: Record<string, ""> = {};

  if (doc.promotionDecision !== undefined) {
    setFields.promotionDecision = doc.promotionDecision;
    if (doc.promotionDecision === "naik_kelas" && doc.promotedToGrade !== undefined) {
      setFields.promotedToGrade = doc.promotedToGrade;
    } else {
      unsetFields.promotedToGrade = "";
    }
  } else if (doc.promotedToGrade !== undefined) {
    setFields.promotedToGrade = doc.promotedToGrade;
  }

  const updateDoc: Record<string, unknown> = {
    $set: setFields,
    $setOnInsert: {
      printCount: doc.printCount,
      createdAt: now,
    },
  };
  if (Object.keys(unsetFields).length > 0) {
    updateDoc.$unset = unsetFields;
  }

  const result = await reportCards.findOneAndUpdate(
    {
      studentId: doc.studentId,
      academicYearId: doc.academicYearId,
      semester: doc.semester,
    },
    updateDoc,
    { upsert: true, returnDocument: "after" }
  );
  if (!result) {
    throw new Error("Gagal menyimpan dokumen E-Rapor.");
  }
  return result;
}

export async function findReportCardsByClassTerm(
  db: Db,
  classId: ObjectId,
  academicYearId: ObjectId,
  semester: Semester
): Promise<WithId<ReportCardDoc>[]> {
  const { reportCards } = getTenantCollections(db);
  return reportCards.find({ classId, academicYearId, semester }).toArray();
}

export async function forwardClassReportCardsToTu(
  db: Db,
  params: {
    classId: ObjectId;
    academicYearId: ObjectId;
    semester: Semester;
    forwardedBy: ObjectId;
    forwardedAt: Date;
  }
): Promise<number> {
  const { reportCards } = getTenantCollections(db);
  const result = await reportCards.updateMany(
    {
      classId: params.classId,
      academicYearId: params.academicYearId,
      semester: params.semester,
      status: "validated",
    },
    {
      $set: {
        status: "forwarded_to_tu",
        forwardedBy: params.forwardedBy,
        forwardedAt: params.forwardedAt,
        updatedAt: params.forwardedAt,
      },
    }
  );
  return result.modifiedCount;
}

export async function findReportCardById(
  db: Db,
  id: ObjectId
): Promise<WithId<ReportCardDoc> | null> {
  const { reportCards } = getTenantCollections(db);
  return reportCards.findOne({ _id: id });
}

export async function markReportCardPrinted(
  db: Db,
  id: ObjectId,
  printedBy: ObjectId,
  now: Date
): Promise<WithId<ReportCardDoc> | null> {
  const { reportCards } = getTenantCollections(db);
  const existing = await reportCards.findOne({ _id: id });
  if (!existing) return null;

  return reportCards.findOneAndUpdate(
    { _id: id },
    {
      $set: {
        status: "published",
        printedBy,
        printedAt: now,
        publishedAt: existing.publishedAt ?? now,
        updatedAt: now,
      },
      $inc: { printCount: 1 },
    },
    { returnDocument: "after" }
  );
}

export interface ReportCardListFilter {
  classId?: ObjectId;
  classIds?: ObjectId[];
  academicYearId?: ObjectId;
  semester?: Semester;
  status?: ReportCardStatus;
  studentId?: ObjectId;
  search?: string;
}

export async function listReportCards(
  db: Db,
  filterParams: ReportCardListFilter,
  pagination: { page: number; limit: number }
): Promise<{ items: WithId<ReportCardDoc>[]; total: number }> {
  const { reportCards, students, classes } = getTenantCollections(db);
  const filter: Filter<ReportCardDoc> = {};

  if (filterParams.classId) {
    filter.classId = filterParams.classId;
  } else if (filterParams.classIds) {
    if (filterParams.classIds.length === 0) {
      return { items: [], total: 0 };
    }
    filter.classId = { $in: filterParams.classIds };
  }

  if (filterParams.academicYearId) filter.academicYearId = filterParams.academicYearId;
  if (filterParams.semester) filter.semester = filterParams.semester;
  if (filterParams.status) filter.status = filterParams.status;
  if (filterParams.studentId) filter.studentId = filterParams.studentId;

  if (filterParams.search) {
    const safe = escapeRegex(filterParams.search);
    const regex = { $regex: safe, $options: "i" };
    const [matchedStudents, matchedClasses] = await Promise.all([
      students
        .find({ $or: [{ name: regex }, { nisn: regex }] }, { projection: { _id: 1 } })
        .toArray(),
      classes
        .find(
          { $or: [{ name: regex }, { grade: regex }, { major: regex }] },
          { projection: { _id: 1 } }
        )
        .toArray(),
    ]);

    const orConditions: Filter<ReportCardDoc>[] = [];
    if (matchedStudents.length > 0) {
      orConditions.push({ studentId: { $in: matchedStudents.map((s) => s._id) } });
    }
    if (matchedClasses.length > 0) {
      orConditions.push({ classId: { $in: matchedClasses.map((c) => c._id) } });
    }
    if (orConditions.length === 0) {
      return { items: [], total: 0 };
    }
    filter.$or = orConditions;
  }

  const skip = (pagination.page - 1) * pagination.limit;
  const [items, total] = await Promise.all([
    reportCards
      .find(filter)
      .sort({ updatedAt: -1, _id: -1 })
      .skip(skip)
      .limit(pagination.limit)
      .toArray(),
    reportCards.countDocuments(filter),
  ]);

  return { items, total };
}

export async function findStudentReportCards(
  db: Db,
  studentId: ObjectId,
  academicYearId?: ObjectId,
  semester?: Semester
): Promise<WithId<ReportCardDoc>[]> {
  const { reportCards } = getTenantCollections(db);
  const filter: Filter<ReportCardDoc> = {
    studentId,
    status: "published",
  };
  if (academicYearId) filter.academicYearId = academicYearId;
  if (semester) filter.semester = semester;

  return reportCards.find(filter).sort({ updatedAt: -1, _id: -1 }).toArray();
}

export async function findReportCardRelations(
  db: Db,
  docs: WithId<ReportCardDoc>[]
) {
  const studentIds = Array.from(
    new Set(docs.map((d) => d.studentId.toHexString()))
  ).map((id) => new ObjectId(id));
  const classIds = Array.from(
    new Set(docs.map((d) => d.classId.toHexString()))
  ).map((id) => new ObjectId(id));
  const academicYearIds = Array.from(
    new Set(docs.map((d) => d.academicYearId.toHexString()))
  ).map((id) => new ObjectId(id));
  const teacherIds = Array.from(
    new Set(docs.map((d) => d.homeroomTeacherId.toHexString()))
  ).map((id) => new ObjectId(id));

  const { students, classes, academicYears, teachers } = getTenantCollections(db);
  const [studentDocs, classDocs, academicYearDocs, teacherDocs] = await Promise.all([
    studentIds.length > 0
      ? students.find({ _id: { $in: studentIds } }).toArray()
      : Promise.resolve([]),
    classIds.length > 0
      ? classes.find({ _id: { $in: classIds } }).toArray()
      : Promise.resolve([]),
    academicYearIds.length > 0
      ? academicYears.find({ _id: { $in: academicYearIds } }).toArray()
      : Promise.resolve([]),
    teacherIds.length > 0
      ? teachers.find({ _id: { $in: teacherIds } }).toArray()
      : Promise.resolve([]),
  ]);

  return { studentDocs, classDocs, academicYearDocs, teacherDocs };
}

export async function findStudentsByIds(
  db: Db,
  ids: ObjectId[]
): Promise<WithId<StudentDoc>[]> {
  if (ids.length === 0) return [];
  const { students } = getTenantCollections(db);
  return students.find({ _id: { $in: ids } }).toArray();
}

export async function findSubjectsByIds(
  db: Db,
  ids: ObjectId[]
): Promise<WithId<SubjectDoc>[]> {
  if (ids.length === 0) return [];
  const { subjects } = getTenantCollections(db);
  return subjects.find({ _id: { $in: ids } }).toArray();
}

export async function findTeachersByIds(
  db: Db,
  ids: ObjectId[]
): Promise<WithId<TeacherDoc>[]> {
  if (ids.length === 0) return [];
  const { teachers } = getTenantCollections(db);
  return teachers.find({ _id: { $in: ids } }).toArray();
}

export async function findReportCardSettings(
  db: Db
): Promise<WithId<ReportCardSettingsDoc> | null> {
  const { reportCardSettings } = getTenantCollections(db);
  return reportCardSettings.findOne({});
}

export async function upsertReportCardSettings(
  db: Db,
  data: Omit<ReportCardSettingsDoc, "_id" | "createdAt" | "updatedAt">,
  updatedBy: ObjectId
): Promise<WithId<ReportCardSettingsDoc>> {
  const { reportCardSettings } = getTenantCollections(db);
  const now = new Date();
  const existing = await reportCardSettings.findOne({});
  if (existing) {
    const updated = await reportCardSettings.findOneAndUpdate(
      { _id: existing._id },
      {
        $set: {
          ...data,
          updatedBy,
          updatedAt: now,
        },
      },
      { returnDocument: "after" }
    );
    if (!updated) throw new Error("Gagal memperbarui pengaturan rapor.");
    return updated;
  }

  const doc: Omit<ReportCardSettingsDoc, "_id"> = {
    ...data,
    updatedBy,
    createdAt: now,
    updatedAt: now,
  };
  const result = await reportCardSettings.insertOne(doc);
  return { _id: result.insertedId, ...doc };
}

export async function createAuditLog(
  db: Db,
  userId: ObjectId,
  action: string,
  target: string
): Promise<void> {
  const { auditLogs } = getTenantCollections(db);
  await auditLogs.insertOne({
    userId,
    action,
    target,
    createdAt: new Date(),
  });
}

export async function findTeacherById(
  db: Db,
  id: ObjectId
): Promise<WithId<TeacherDoc> | null> {
  const { teachers } = getTenantCollections(db);
  return teachers.findOne({ _id: id });
}

export async function findUserEmailById(
  db: Db,
  userId: ObjectId
): Promise<string | null> {
  const { users } = getTenantCollections(db);
  const user = await users.findOne({ _id: userId }, { projection: { email: 1 } });
  return typeof user?.email === "string" ? user.email : null;
}

export async function createNotification(
  db: Db,
  doc: Omit<NotificationDoc, "_id">
): Promise<WithId<NotificationDoc>> {
  const { notifications } = getTenantCollections(db);
  const result = await notifications.insertOne(doc);
  return { _id: result.insertedId, ...doc };
}
