import { Db, Filter, ObjectId, WithId } from "mongodb";
import {
  AcademicYearDoc,
  DayOfWeek,
  ScheduleDoc,
  Semester,
  getTenantCollections,
} from "../../database/collections";

export interface PublicScheduleFilter {
  academicYearId?: ObjectId;
  semester?: Semester;
  classId?: ObjectId;
  day?: DayOfWeek;
}

export async function getActiveAcademicYear(
  db: Db
): Promise<WithId<AcademicYearDoc> | null> {
  const { academicYears } = getTenantCollections(db);
  return academicYears.findOne({ isActive: true });
}

export async function listPublicSchedules(
  db: Db,
  filterParams: PublicScheduleFilter,
  pagination: { page: number; limit: number }
): Promise<{ items: WithId<ScheduleDoc>[]; total: number }> {
  const { schedules } = getTenantCollections(db);
  const filter: Filter<ScheduleDoc> = {};

  if (filterParams.academicYearId) {
    filter.academicYearId = filterParams.academicYearId;
  }
  if (filterParams.semester) {
    filter.semester = filterParams.semester;
  }
  if (filterParams.classId) {
    filter.classId = filterParams.classId;
  }
  if (filterParams.day) {
    filter.day = filterParams.day;
  }

  const skip = (pagination.page - 1) * pagination.limit;
  const [items, total] = await Promise.all([
    schedules
      .find(filter)
      .sort({ day: 1, startTime: 1, classId: 1 })
      .skip(skip)
      .limit(pagination.limit)
      .toArray(),
    schedules.countDocuments(filter),
  ]);

  return { items, total };
}

export async function findPublicClassesByIds(db: Db, ids: ObjectId[]) {
  if (ids.length === 0) return [];
  const { classes } = getTenantCollections(db);
  return classes
    .find(
      { _id: { $in: ids } },
      { projection: { _id: 1, name: 1, grade: 1, major: 1 } }
    )
    .toArray();
}

export async function findPublicSubjectsByIds(db: Db, ids: ObjectId[]) {
  if (ids.length === 0) return [];
  const { subjects } = getTenantCollections(db);
  return subjects
    .find({ _id: { $in: ids } }, { projection: { _id: 1, code: 1, name: 1 } })
    .toArray();
}

export async function findPublicTeachersByIds(db: Db, ids: ObjectId[]) {
  if (ids.length === 0) return [];
  const { teachers } = getTenantCollections(db);
  // Projection ketat: tanpa nip, email, tanggal_lahir, atau userId
  return teachers
    .find({ _id: { $in: ids } }, { projection: { _id: 1, name: 1 } })
    .toArray();
}
