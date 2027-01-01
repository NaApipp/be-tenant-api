import { Db, Filter, ObjectId, WithId } from "mongodb";
import {
  StudentMutationDoc,
  StudentMutationType,
  getTenantCollections,
} from "../../database/collections";
import { escapeRegex } from "../../utils/escapeRegex";

export interface MutationListFilter {
  studentId?: ObjectId;
  academicYearId?: ObjectId;
  type?: StudentMutationType;
  startDate?: string;
  endDate?: string;
  search?: string;
}

export async function listStudentMutations(
  db: Db,
  filterParams: MutationListFilter,
  pagination: { page: number; limit: number }
): Promise<{ items: WithId<StudentMutationDoc>[]; total: number }> {
  const { studentMutations, students } = getTenantCollections(db);
  const filter: Filter<StudentMutationDoc> = {};

  if (filterParams.studentId) filter.studentId = filterParams.studentId;
  if (filterParams.academicYearId) filter.academicYearId = filterParams.academicYearId;
  if (filterParams.type) filter.type = filterParams.type;
  if (filterParams.startDate || filterParams.endDate) {
    filter.mutationDate = {
      ...(filterParams.startDate ? { $gte: filterParams.startDate } : {}),
      ...(filterParams.endDate ? { $lte: filterParams.endDate } : {}),
    };
  }

  if (filterParams.search) {
    const safe = escapeRegex(filterParams.search);
    const regex = { $regex: safe, $options: "i" };
    const matchedStudents = await students
      .find({ $or: [{ name: regex }, { nisn: regex }] }, { projection: { _id: 1 } })
      .toArray();
    const orList: Filter<StudentMutationDoc>[] = [
      { letterNumber: regex },
      { targetSchool: regex },
      { originSchool: regex },
    ];
    if (matchedStudents.length > 0) {
      orList.push({ studentId: { $in: matchedStudents.map((s) => s._id) } });
    }
    filter.$or = orList;
  }

  const skip = (pagination.page - 1) * pagination.limit;
  const [items, total] = await Promise.all([
    studentMutations
      .find(filter)
      .sort({ mutationDate: -1, createdAt: -1 })
      .skip(skip)
      .limit(pagination.limit)
      .toArray(),
    studentMutations.countDocuments(filter),
  ]);

  return { items, total };
}

export async function findStudentMutationById(
  db: Db,
  id: ObjectId
): Promise<WithId<StudentMutationDoc> | null> {
  const { studentMutations } = getTenantCollections(db);
  return studentMutations.findOne({ _id: id });
}

export async function createStudentMutation(
  db: Db,
  doc: Omit<StudentMutationDoc, "_id">
): Promise<WithId<StudentMutationDoc>> {
  const { studentMutations } = getTenantCollections(db);
  const result = await studentMutations.insertOne(doc);
  return { _id: result.insertedId, ...doc };
}

export async function updateStudentMutationById(
  db: Db,
  id: ObjectId,
  setFields: Partial<StudentMutationDoc>
): Promise<WithId<StudentMutationDoc> | null> {
  const { studentMutations } = getTenantCollections(db);
  return studentMutations.findOneAndUpdate(
    { _id: id },
    { $set: { ...setFields, updatedAt: new Date() } },
    { returnDocument: "after" }
  );
}

export async function deleteStudentMutationById(
  db: Db,
  id: ObjectId
): Promise<boolean> {
  const { studentMutations } = getTenantCollections(db);
  const result = await studentMutations.deleteOne({ _id: id });
  return result.deletedCount > 0;
}
