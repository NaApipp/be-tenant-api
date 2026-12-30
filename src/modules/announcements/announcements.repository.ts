import { Db, Filter, ObjectId, WithId } from "mongodb";
import {
  AcademicYearDoc,
  AnnouncementDoc,
  ClassDoc,
  TeacherDoc,
  UserRole,
  getTenantCollections,
} from "../../database/collections";
import { escapeRegex } from "../../utils/escapeRegex";

export interface AnnouncementListFilter {
  targetRole?: UserRole;
  classId?: ObjectId;
  teacherUserId?: ObjectId;
  isStudent?: boolean;
  studentClassId?: ObjectId | null;
  search?: string;
}

export async function listAnnouncements(
  db: Db,
  filterParams: AnnouncementListFilter,
  pagination: { page: number; limit: number }
): Promise<{ items: WithId<AnnouncementDoc>[]; total: number }> {
  const { announcements } = getTenantCollections(db);
  const andConditions: Filter<AnnouncementDoc>[] = [];

  if (filterParams.isStudent) {
    andConditions.push({ targetRoles: "student" });
    const classVisibility: Filter<AnnouncementDoc>[] = [
      { targetClassIds: { $exists: false } },
      { targetClassIds: { $size: 0 } },
    ];
    if (filterParams.studentClassId) {
      classVisibility.push({ targetClassIds: filterParams.studentClassId });
    }
    andConditions.push({ $or: classVisibility });
  } else if (filterParams.teacherUserId) {
    andConditions.push({
      $or: [{ targetRoles: "teacher" }, { createdBy: filterParams.teacherUserId }],
    });
  } else if (filterParams.targetRole) {
    andConditions.push({ targetRoles: filterParams.targetRole });
  }

  if (filterParams.classId) {
    andConditions.push({ targetClassIds: filterParams.classId });
  }

  if (filterParams.search) {
    const safe = escapeRegex(filterParams.search);
    andConditions.push({
      $or: [
        { title: { $regex: safe, $options: "i" } },
        { content: { $regex: safe, $options: "i" } },
      ],
    });
  }

  const filter: Filter<AnnouncementDoc> =
    andConditions.length === 0
      ? {}
      : andConditions.length === 1
        ? andConditions[0]
        : { $and: andConditions };

  const skip = (pagination.page - 1) * pagination.limit;
  const [items, total] = await Promise.all([
    announcements
      .find(filter)
      .sort({ publishedAt: -1, createdAt: -1 })
      .skip(skip)
      .limit(pagination.limit)
      .toArray(),
    announcements.countDocuments(filter),
  ]);

  return { items, total };
}

export async function findActiveAcademicYear(
  db: Db
): Promise<WithId<AcademicYearDoc> | null> {
  const { academicYears } = getTenantCollections(db);
  return academicYears.findOne({ isActive: true });
}

export async function findTeacherByUserId(
  db: Db,
  userId: ObjectId
): Promise<WithId<TeacherDoc> | null> {
  const { teachers } = getTenantCollections(db);
  return teachers.findOne({ userId });
}

export async function findHomeroomClass(
  db: Db,
  teacherId: ObjectId,
  academicYearId: ObjectId
): Promise<WithId<ClassDoc> | null> {
  const { classes } = getTenantCollections(db);
  return classes.findOne({ homeroomTeacherId: teacherId, academicYearId });
}

export async function findTaughtClassIds(
  db: Db,
  teacherId: ObjectId,
  academicYearId: ObjectId
): Promise<ObjectId[]> {
  const { schedules } = getTenantCollections(db);
  return schedules.distinct("classId", { teacherId, academicYearId });
}

export async function findClassesByIds(
  db: Db,
  classIds: ObjectId[]
): Promise<WithId<ClassDoc>[]> {
  if (classIds.length === 0) return [];
  const { classes } = getTenantCollections(db);
  return classes.find({ _id: { $in: classIds } }).sort({ grade: 1, name: 1 }).toArray();
}

export async function findClassesByAcademicYear(
  db: Db,
  academicYearId: ObjectId
): Promise<WithId<ClassDoc>[]> {
  const { classes } = getTenantCollections(db);
  return classes.find({ academicYearId }).sort({ grade: 1, name: 1 }).toArray();
}

export async function findStudentClassIdForAcademicYear(
  db: Db,
  userId: ObjectId,
  academicYearId: ObjectId
): Promise<ObjectId | null> {
  const { students, enrollments } = getTenantCollections(db);
  const student = await students.findOne({ userId }, { projection: { _id: 1 } });
  if (!student) return null;

  const enrollment = await enrollments.findOne(
    { studentId: student._id, academicYearId },
    { projection: { classId: 1 } }
  );
  return enrollment?.classId ?? null;
}

export async function findAnnouncementById(
  db: Db,
  id: ObjectId
): Promise<WithId<AnnouncementDoc> | null> {
  const { announcements } = getTenantCollections(db);
  return announcements.findOne({ _id: id });
}

export async function createAnnouncement(
  db: Db,
  doc: Omit<AnnouncementDoc, "_id">
): Promise<WithId<AnnouncementDoc>> {
  const { announcements } = getTenantCollections(db);
  const result = await announcements.insertOne(doc);
  return { _id: result.insertedId, ...doc };
}

export async function updateAnnouncementById(
  db: Db,
  id: ObjectId,
  setFields: Partial<
    Pick<
      AnnouncementDoc,
      "title" | "content" | "targetRoles" | "targetClassIds" | "publishedAt"
    >
  >
): Promise<WithId<AnnouncementDoc> | null> {
  const { announcements } = getTenantCollections(db);
  return announcements.findOneAndUpdate(
    { _id: id },
    { $set: { ...setFields, updatedAt: new Date() } },
    { returnDocument: "after" }
  );
}

export async function deleteAnnouncementById(db: Db, id: ObjectId): Promise<boolean> {
  const { announcements } = getTenantCollections(db);
  const result = await announcements.deleteOne({ _id: id });
  return result.deletedCount > 0;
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
