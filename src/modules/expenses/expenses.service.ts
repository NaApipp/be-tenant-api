import { Db, ObjectId, WithId } from "mongodb";
import { ExpenseDoc, getTenantCollections } from "../../database/collections";
import { AppError } from "../../utils/errors";
import { parseObjectId } from "../../utils/objectId";
import {
  createExpense,
  deleteExpenseById,
  findExpenseById,
  listExpenses,
  updateExpenseById,
} from "./expenses.repository";
import {
  CreateExpenseInput,
  ListExpensesQuery,
  UpdateExpenseInput,
} from "./expenses.schema";

function formatExpense(doc: WithId<ExpenseDoc>) {
  return {
    id: doc._id.toHexString(),
    title: doc.title,
    category: doc.category,
    amount: doc.amount,
    expenseDate: doc.expenseDate,
    vendor: doc.vendor ?? null,
    referenceNumber: doc.referenceNumber ?? null,
    notes: doc.notes ?? null,
    recordedBy: doc.recordedBy.toHexString(),
    createdAt: doc.createdAt ?? null,
    updatedAt: doc.updatedAt ?? null,
  };
}

export async function getAllExpenses(db: Db, query: ListExpensesQuery) {
  const { items, total } = await listExpenses(
    db,
    {
      ...(query.category ? { category: query.category } : {}),
      ...(query.startDate ? { startDate: query.startDate } : {}),
      ...(query.endDate ? { endDate: query.endDate } : {}),
      ...(query.search ? { search: query.search } : {}),
    },
    { page: query.page, limit: query.limit }
  );

  return {
    items: items.map(formatExpense),
    meta: { page: query.page, limit: query.limit, total },
  };
}

export async function getExpenseDetail(db: Db, idParam: string) {
  const id = parseObjectId(idParam, "id");
  const doc = await findExpenseById(db, id);
  if (!doc) {
    throw new AppError(404, "EXPENSE_NOT_FOUND", "Data pengeluaran tidak ditemukan.");
  }
  return formatExpense(doc);
}

export async function addExpense(
  db: Db,
  actorUserIdHex: string,
  input: CreateExpenseInput
) {
  const { auditLogs } = getTenantCollections(db);
  const actorUserId = parseObjectId(actorUserIdHex, "userId");
  const now = new Date();

  const created = await createExpense(db, {
    title: input.title,
    category: input.category,
    amount: input.amount,
    expenseDate: input.expenseDate,
    vendor: input.vendor ?? null,
    referenceNumber: input.referenceNumber ?? null,
    notes: input.notes ?? null,
    recordedBy: actorUserId,
    createdAt: now,
    updatedAt: now,
  });

  await auditLogs.insertOne({
    userId: actorUserId,
    action: "expense.create",
    target: `expense:${created._id.toHexString()}`,
    createdAt: now,
  });

  return formatExpense(created);
}

export async function editExpense(
  db: Db,
  idParam: string,
  input: UpdateExpenseInput
) {
  const id = parseObjectId(idParam, "id");
  const updated = await updateExpenseById(db, id, input);
  if (!updated) {
    throw new AppError(404, "EXPENSE_NOT_FOUND", "Data pengeluaran tidak ditemukan.");
  }
  return formatExpense(updated);
}

export async function removeExpense(db: Db, idParam: string) {
  const id = parseObjectId(idParam, "id");
  const deleted = await deleteExpenseById(db, id);
  if (!deleted) {
    throw new AppError(404, "EXPENSE_NOT_FOUND", "Data pengeluaran tidak ditemukan.");
  }
  return { deleted: true, id: idParam };
}
