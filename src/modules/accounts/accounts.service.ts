import { Db, ObjectId, WithId } from "mongodb";
import { UserDoc } from "../../database/collections";
import { hashPassword } from "../../utils/crypto";
import { AppError } from "../../utils/errors";
import { parseObjectId } from "../../utils/objectId";
import {
  bulkUpdateStatus,
  createAuditLog,
  deleteAccountById,
  findAccountByEmail,
  findAccountById,
  findAccountByIdentifier,
  findDefaultDobPasswordByUserId,
  insertAccount,
  listAccounts,
  revokeTokensForUsers,
  syncStudentStatusByUserId,
  updateAccountById,
} from "./accounts.repository";
import {
  BulkAccountsInput,
  CreateTuAdminInput,
  ListAccountsQuery,
  ResetAccountPasswordInput,
  UpdateAccountInput,
} from "./accounts.schema";

function formatAccount(doc: WithId<UserDoc>) {
  return {
    id: doc._id.toHexString(),
    identifier: doc.identifier,
    name: doc.name ?? null,
    email: doc.email ?? null,
    role: doc.role,
    status: doc.status,
    mustSetPassword: doc.mustSetPassword,
    createdAt: doc.createdAt ?? null,
    updatedAt: doc.updatedAt ?? null,
  };
}

export async function getAllAccounts(db: Db, query: ListAccountsQuery) {
  const { items, total } = await listAccounts(db, query);
  return {
    items: items.map(formatAccount),
    meta: {
      page: query.page,
      limit: query.limit,
      total,
    },
  };
}

export async function editAccount(
  db: Db,
  actorUserIdHex: string,
  idParam: string,
  input: UpdateAccountInput
) {
  const id = parseObjectId(idParam, "id");
  const existing = await findAccountById(db, id);
  if (!existing) {
    throw new AppError(404, "ACCOUNT_NOT_FOUND", "Akun tidak ditemukan.");
  }

  if (id.toHexString() === actorUserIdHex && input.status === "inactive") {
    throw new AppError(
      400,
      "CANNOT_DEACTIVATE_SELF",
      "Anda tidak dapat menonaktifkan akun Anda sendiri."
    );
  }

  if (input.email && input.email !== existing.email) {
    const duplicate = await findAccountByEmail(db, input.email);
    if (duplicate && !duplicate._id.equals(id)) {
      throw new AppError(409, "EMAIL_EXISTS", `Email ${input.email} sudah digunakan akun lain.`);
    }
  }

  const setFields: Partial<
    Pick<UserDoc, "name" | "status" | "role" | "email" | "passwordHash" | "mustSetPassword">
  > = {};
  let unsetEmail = false;

  if (input.name !== undefined) setFields.name = input.name;
  if (input.status !== undefined) setFields.status = input.status;
  if (input.role !== undefined) setFields.role = input.role;
  if (input.mustSetPassword !== undefined) setFields.mustSetPassword = input.mustSetPassword;

  if (input.email !== undefined) {
    if (input.email === null) {
      unsetEmail = true;
    } else {
      setFields.email = input.email;
    }
  }

  if (input.password !== undefined) {
    setFields.passwordHash = await hashPassword(input.password);
  }

  const updated = await updateAccountById(db, id, setFields, unsetEmail);
  if (!updated) {
    throw new AppError(404, "ACCOUNT_NOT_FOUND", "Akun tidak ditemukan.");
  }

  if (input.status !== undefined && existing.role === "student") {
    await syncStudentStatusByUserId(db, id, input.status);
  }

  if (input.status === "inactive" || input.password !== undefined) {
    await revokeTokensForUsers(db, [id]);
  }

  await createAuditLog(
    db,
    new ObjectId(actorUserIdHex),
    "account.update",
    `user:${id.toHexString()}`
  );

  return formatAccount(updated);
}

export async function bulkActionAccounts(
  db: Db,
  actorUserIdHex: string,
  input: BulkAccountsInput
) {
  const uniqueIds = Array.from(new Set(input.ids)).map((id) => new ObjectId(id));

  if (
    input.action === "deactivate" &&
    uniqueIds.some((id) => id.toHexString() === actorUserIdHex)
  ) {
    throw new AppError(
      400,
      "CANNOT_DEACTIVATE_SELF",
      "Aksi bulk deactivate tidak boleh menyertakan akun Anda sendiri."
    );
  }

  let affected = 0;

  if (input.action === "activate") {
    affected = await bulkUpdateStatus(db, uniqueIds, "active");
  } else if (input.action === "deactivate") {
    affected = await bulkUpdateStatus(db, uniqueIds, "inactive");
    await revokeTokensForUsers(db, uniqueIds);
  } else if (input.action === "revoke_tokens") {
    affected = await revokeTokensForUsers(db, uniqueIds);
  }

  await createAuditLog(
    db,
    new ObjectId(actorUserIdHex),
    `account.bulk_${input.action}`,
    `users:${uniqueIds.length}`
  );

  return {
    action: input.action,
    requestedCount: uniqueIds.length,
    affectedCount: affected,
  };
}

export async function resetAccountPassword(
  db: Db,
  actorUserIdHex: string,
  idParam: string,
  input: ResetAccountPasswordInput
) {
  const id = parseObjectId(idParam, "id");
  const existing = await findAccountById(db, id);
  if (!existing) {
    throw new AppError(404, "ACCOUNT_NOT_FOUND", "Akun tidak ditemukan.");
  }

  let targetPassword = input.newPassword;
  let resetToDefault = false;

  if (!targetPassword) {
    const defaultDob = await findDefaultDobPasswordByUserId(db, id, existing.role);
    if (!defaultDob) {
      throw new AppError(
        400,
        "PASSWORD_REQUIRED",
        "Akun ini tidak memiliki tanggal lahir default. Wajib mengisi newPassword (6 digit ddmmyy)."
      );
    }
    targetPassword = defaultDob;
    resetToDefault = true;
  }

  const passwordHash = await hashPassword(targetPassword);
  const updated = await updateAccountById(db, id, {
    passwordHash,
    mustSetPassword: input.mustSetPassword ?? true,
  });
  if (!updated) {
    throw new AppError(404, "ACCOUNT_NOT_FOUND", "Akun tidak ditemukan.");
  }

  await revokeTokensForUsers(db, [id]);

  await createAuditLog(
    db,
    new ObjectId(actorUserIdHex),
    "account.reset_password",
    `user:${id.toHexString()}`
  );

  return {
    ...formatAccount(updated),
    resetToDefault,
  };
}

export async function createTuAdminAccount(
  db: Db,
  actorSuperUserId: string,
  input: CreateTuAdminInput
) {
  const existingIdentifier = await findAccountByIdentifier(db, input.identifier);
  if (existingIdentifier) {
    throw new AppError(
      409,
      "IDENTIFIER_EXISTS",
      `Identifier ${input.identifier} sudah digunakan.`
    );
  }

  if (input.email) {
    const existingEmail = await findAccountByEmail(db, input.email);
    if (existingEmail) {
      throw new AppError(
        409,
        "EMAIL_EXISTS",
        `Email ${input.email} sudah digunakan akun lain.`
      );
    }
  }

  const now = new Date();
  const passwordHash = await hashPassword(input.password);

  const created = await insertAccount(db, {
    identifier: input.identifier,
    name: input.name,
    ...(input.email ? { email: input.email } : {}),
    passwordHash,
    role: "admin",
    status: "active",
    mustSetPassword: input.mustSetPassword ?? true,
    createdAt: now,
    updatedAt: now,
  });

  if (ObjectId.isValid(actorSuperUserId)) {
    await createAuditLog(
      db,
      new ObjectId(actorSuperUserId),
      "account.create_tu_admin",
      `user:${created._id.toHexString()}`
    );
  }

  return formatAccount(created);
}

export async function removeAccount(
  db: Db,
  actorUserIdHex: string,
  idParam: string
) {
  const id = parseObjectId(idParam, "id");
  if (id.toHexString() === actorUserIdHex) {
    throw new AppError(
      400,
      "CANNOT_DELETE_SELF",
      "Anda tidak dapat menghapus akun Anda sendiri."
    );
  }

  const existing = await findAccountById(db, id);
  if (!existing) {
    throw new AppError(404, "ACCOUNT_NOT_FOUND", "Akun tidak ditemukan.");
  }

  const deleted = await deleteAccountById(db, id);
  if (!deleted) {
    throw new AppError(404, "ACCOUNT_NOT_FOUND", "Akun tidak ditemukan.");
  }

  await createAuditLog(
    db,
    new ObjectId(actorUserIdHex),
    "account.delete",
    `user:${id.toHexString()}`
  );

  return { deleted: true, id: idParam };
}
