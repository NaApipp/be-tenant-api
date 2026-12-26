import { Db, Filter, ObjectId, WithId } from "mongodb";
import {
  JournalDoc,
  ScheduleDoc,
  TeacherDoc,
  getTenantCollections,
} from "../../database/collections";

export interface JournalListFilter {
  teacherId?: ObjectId;
  scheduleId?: ObjectId;
  date?: string;
  startDate?: string;
  endDate?: string;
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
