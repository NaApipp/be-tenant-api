import { Db, Filter, ObjectId, WithId } from "mongodb";
import {
  JournalDoc,
  ScheduleDoc,
  TeacherDoc,
  getTenantCollections,
} from "../../database/collections";
import { escapeRegex } from "../../utils/escapeRegex";

export interface JournalListFilter {
  teacherId?: ObjectId;
  scheduleId?: ObjectId;
  date?: string;
  startDate?: string;
  endDate?: string;
  search?: string;
}

export async function listJournals(
  db: Db,
  filterParams: JournalListFilter,
  pagination: { page: number; limit: number }
): Promise<{ items: WithId<JournalDoc>[]; total: number }> {
  const { journals } = getTenantCollections(db);
  const filter: Filter<JournalDoc> = {};

  if (filterParams.teacherId) filter.teacherId = filterParams.teacherId;
  if (filterParams.scheduleId) filter.scheduleId = filterParams.scheduleId;
  if (filterParams.date) {
    filter.date = filterParams.date;
  } else if (filterParams.startDate || filterParams.endDate) {
    const range: { $gte?: string; $lte?: string } = {};
    if (filterParams.startDate) range.$gte = filterParams.startDate;
    if (filterParams.endDate) range.$lte = filterParams.endDate;
    filter.date = range;
  }

  if (filterParams.search) {
    const safe = escapeRegex(filterParams.search);
    const regex = { $regex: safe, $options: "i" };
    const { teachers, classes, subjects, schedules } = getTenantCollections(db);
    const [matchedTeachers, matchedClasses, matchedSubjects] = await Promise.all([
      teachers.find({ $or: [{ name: regex }, { nip: regex }] }, { projection: { _id: 1 } }).toArray(),
      classes.find({ $or: [{ name: regex }, { grade: regex }, { major: regex }] }, { projection: { _id: 1 } }).toArray(),
      subjects.find({ $or: [{ name: regex }, { code: regex }] }, { projection: { _id: 1 } }).toArray(),
    ]);

    const scheduleOr: Filter<ScheduleDoc>[] = [];
    if (matchedClasses.length > 0) {
      scheduleOr.push({ classId: { $in: matchedClasses.map((c) => c._id) } });
    }
    if (matchedSubjects.length > 0) {
      scheduleOr.push({ subjectId: { $in: matchedSubjects.map((s) => s._id) } });
    }

    const matchedSchedules =
      scheduleOr.length > 0
        ? await schedules.find({ $or: scheduleOr }, { projection: { _id: 1 } }).toArray()
        : [];

    const searchOr: Filter<JournalDoc>[] = [
      { topic: regex },
      { notes: regex },
    ];
    if (matchedTeachers.length > 0) {
      searchOr.push({ teacherId: { $in: matchedTeachers.map((t) => t._id) } });
    }
    if (matchedSchedules.length > 0) {
      searchOr.push({ scheduleId: { $in: matchedSchedules.map((s) => s._id) } });
    }

    filter.$or = searchOr;
  }

  const skip = (pagination.page - 1) * pagination.limit;
  const [items, total] = await Promise.all([
    journals
      .find(filter)
      .sort({ date: -1, createdAt: -1 })
      .skip(skip)
      .limit(pagination.limit)
      .toArray(),
    journals.countDocuments(filter),
  ]);

  return { items, total };
}

export async function findJournalById(
  db: Db,
  id: ObjectId
): Promise<WithId<JournalDoc> | null> {
  const { journals } = getTenantCollections(db);
  return journals.findOne({ _id: id });
}

export async function findJournalByScheduleAndDate(
  db: Db,
  scheduleId: ObjectId,
  date: string
): Promise<WithId<JournalDoc> | null> {
  const { journals } = getTenantCollections(db);
  return journals.findOne({ scheduleId, date });
}

export async function createJournal(
  db: Db,
  doc: Omit<JournalDoc, "_id">
): Promise<WithId<JournalDoc>> {
  const { journals } = getTenantCollections(db);
  const result = await journals.insertOne(doc);
  return { _id: result.insertedId, ...doc };
}

export async function updateJournalById(
  db: Db,
  id: ObjectId,
  setFields: Partial<Pick<JournalDoc, "topic" | "notes">>,
  unsetNotes?: boolean
): Promise<WithId<JournalDoc> | null> {
  const { journals } = getTenantCollections(db);
  const update: {
    $set: Partial<JournalDoc>;
    $unset?: { notes: "" };
  } = {
    $set: { ...setFields, updatedAt: new Date() },
  };
  if (unsetNotes) {
    update.$unset = { notes: "" };
  }
  return journals.findOneAndUpdate({ _id: id }, update, { returnDocument: "after" });
}

export async function deleteJournalById(db: Db, id: ObjectId): Promise<boolean> {
  const { journals } = getTenantCollections(db);
  const result = await journals.deleteOne({ _id: id });
  return result.deletedCount > 0;
}

export async function findTeacherByUserId(
  db: Db,
  userId: ObjectId
): Promise<WithId<TeacherDoc> | null> {
  const { teachers } = getTenantCollections(db);
  return teachers.findOne({ userId });
}

export async function findScheduleById(
  db: Db,
  id: ObjectId
): Promise<WithId<ScheduleDoc> | null> {
  const { schedules } = getTenantCollections(db);
  return schedules.findOne({ _id: id });
}

export async function findJournalRelations(
  db: Db,
  docs: WithId<JournalDoc>[]
) {
  const { teachers, schedules, classes, subjects } = getTenantCollections(db);

  const teacherIdMap = new Map<string, ObjectId>();
  const scheduleIdMap = new Map<string, ObjectId>();

  for (const doc of docs) {
    teacherIdMap.set(doc.teacherId.toHexString(), doc.teacherId);
    scheduleIdMap.set(doc.scheduleId.toHexString(), doc.scheduleId);
  }

  const [teacherDocs, scheduleDocs] = await Promise.all([
    teacherIdMap.size > 0
      ? teachers.find({ _id: { $in: Array.from(teacherIdMap.values()) } }).toArray()
      : Promise.resolve([]),
    scheduleIdMap.size > 0
      ? schedules.find({ _id: { $in: Array.from(scheduleIdMap.values()) } }).toArray()
      : Promise.resolve([]),
  ]);

  const classIdMap = new Map<string, ObjectId>();
  const subjectIdMap = new Map<string, ObjectId>();
  for (const s of scheduleDocs) {
    classIdMap.set(s.classId.toHexString(), s.classId);
    subjectIdMap.set(s.subjectId.toHexString(), s.subjectId);
  }

  const [classDocs, subjectDocs] = await Promise.all([
    classIdMap.size > 0
      ? classes.find({ _id: { $in: Array.from(classIdMap.values()) } }).toArray()
      : Promise.resolve([]),
    subjectIdMap.size > 0
      ? subjects.find({ _id: { $in: Array.from(subjectIdMap.values()) } }).toArray()
      : Promise.resolve([]),
  ]);

  return { teacherDocs, scheduleDocs, classDocs, subjectDocs };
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
