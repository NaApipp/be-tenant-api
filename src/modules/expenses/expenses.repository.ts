import { Db, Filter, ObjectId, WithId } from "mongodb";
import {
  ExpenseCategory,
  ExpenseDoc,
  getTenantCollections,
} from "../../database/collections";
import { escapeRegex } from "../../utils/escapeRegex";

export interface ExpenseListFilter {
  category?: ExpenseCategory;
  startDate?: string;
  endDate?: string;
  search?: string;
}

export async function listExpenses(
  db: Db,
  filterParams: ExpenseListFilter,
  pagination: { page: number; limit: number }
): Promise<{ items: WithId<ExpenseDoc>[]; total: number }> {
  const { expenses } = getTenantCollections(db);
  const filter: Filter<ExpenseDoc> = {};

  if (filterParams.category) filter.category = filterParams.category;
  if (filterParams.startDate || filterParams.endDate) {
    filter.expenseDate = {
      ...(filterParams.startDate ? { $gte: filterParams.startDate } : {}),
      ...(filterParams.endDate ? { $lte: filterParams.endDate } : {}),
    };
  }
  if (filterParams.search) {
    const safe = escapeRegex(filterParams.search);
    const regex = { $regex: safe, $options: "i" };
    filter.$or = [{ title: regex }, { vendor: regex }, { referenceNumber: regex }];
  }

  const skip = (pagination.page - 1) * pagination.limit;
  const [items, total] = await Promise.all([
    expenses
      .find(filter)
      .sort({ expenseDate: -1, createdAt: -1 })
      .skip(skip)
      .limit(pagination.limit)
      .toArray(),
    expenses.countDocuments(filter),
  ]);

  return { items, total };
}

export async function findExpenseById(
  db: Db,
  id: ObjectId
): Promise<WithId<ExpenseDoc> | null> {
  const { expenses } = getTenantCollections(db);
  return expenses.findOne({ _id: id });
}

export async function createExpense(
  db: Db,
  doc: Omit<ExpenseDoc, "_id">
): Promise<WithId<ExpenseDoc>> {
  const { expenses } = getTenantCollections(db);
  const result = await expenses.insertOne(doc);
  return { _id: result.insertedId, ...doc };
}

export async function updateExpenseById(
  db: Db,
  id: ObjectId,
  setFields: Partial<ExpenseDoc>
): Promise<WithId<ExpenseDoc> | null> {
  const { expenses } = getTenantCollections(db);
  return expenses.findOneAndUpdate(
    { _id: id },
    { $set: { ...setFields, updatedAt: new Date() } },
    { returnDocument: "after" }
  );
}

export async function deleteExpenseById(db: Db, id: ObjectId): Promise<boolean> {
  const { expenses } = getTenantCollections(db);
  const result = await expenses.deleteOne({ _id: id });
  return result.deletedCount > 0;
}
