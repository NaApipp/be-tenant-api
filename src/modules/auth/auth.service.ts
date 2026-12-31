import { Db, ObjectId } from "mongodb";
import { env } from "../../config/env";
import { UserDoc, UserRole } from "../../database/collections";
import {
  generateRefreshToken,
  hashPassword,
  hashToken,
  verifyPassword,
} from "../../utils/crypto";
import { AppError } from "../../utils/errors";
import { signAccessToken } from "../../utils/token";
import {
  createAuditLog,
  createRefreshToken,
  deleteAllRefreshTokensByUser,
  deleteRefreshTokenByHash,
  findActiveAcademicYear,
  findHomeroomClassByTeacherAndYear,
  findStudentByUserId,
  findTeacherByUserId,
  findUserById,
  findUserByIdentifierOrEmail,
  findValidRefreshToken,
  updateUserPassword,
  updateUserSecurityPin,
} from "./auth.repository";
import {
  FirstLoginChangeInput,
  ForgotPasswordInput,
  LoginInput,
  LogoutInput,
  RefreshInput,
  SetSecurityPinInput,
} from "./auth.schema";

const SECURITY_PIN_ALLOWED_ROLES: ReadonlySet<UserRole> = new Set([
  "admin",
  "principal",
  "teacher",
  "student",
]);

function getRefreshTokenExpiry(): Date {
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + env.refreshTokenTtlDays);
  return expiresAt;
}

function sanitizeUser(user: UserDoc & { _id: ObjectId }) {
  return {
    id: user._id.toHexString(),
    identifier: user.identifier,
    email: user.email ?? null,
    role: user.role,
    status: user.status,
    mustSetPassword: user.mustSetPassword,
    hasSecurityPin: Boolean(user.securityPinHash),
  };
}

async function resolveUserProfile(
  db: Db,
  user: UserDoc & { _id: ObjectId },
  includeHomeroom = false
): Promise<Record<string, unknown>> {
  if (user.role === "student") {
    const student = await findStudentByUserId(db, user._id);
    if (student) {
      return {
        id: student._id.toHexString(),
        nisn: student.nisn,
        name: student.name,
        gender: student.gender,
        status: student.status,
        tanggal_lahir: student.tanggal_lahir,
      };
    }
  } else if (user.role === "teacher") {
    const teacher = await findTeacherByUserId(db, user._id);
    if (teacher) {
      const baseProfile: Record<string, unknown> = {
        id: teacher._id.toHexString(),
        nip: teacher.nip ?? null,
        name: teacher.name,
        subjectIds: teacher.subjectIds.map((id) => id.toHexString()),
        tanggal_lahir: teacher.tanggal_lahir,
      };

      if (includeHomeroom) {
        const activeYear = await findActiveAcademicYear(db);
        const homeroomDoc = activeYear
          ? await findHomeroomClassByTeacherAndYear(db, teacher._id, activeYear._id)
          : null;

        baseProfile.isHomeroomTeacher = Boolean(homeroomDoc);
        baseProfile.homeroomClass =
          homeroomDoc && activeYear
            ? {
                id: homeroomDoc._id.toHexString(),
                name: homeroomDoc.name,
                grade: homeroomDoc.grade,
                major: homeroomDoc.major ?? null,
                academicYearId: activeYear._id.toHexString(),
                academicYear: activeYear.year,
                activeSemester: activeYear.activeSemester,
              }
            : null;
      }

      return baseProfile;
    }
  }

  return {
    name: user.name ?? user.identifier,
  };
}

export async function login(
  db: Db,
  schoolId: string,
  schoolName: string,
  input: LoginInput
) {
  const user = await findUserByIdentifierOrEmail(db, input.identifier);

  if (!user) {
    throw new AppError(401, "INVALID_CREDENTIALS", "Identifier atau password salah.");
  }

  if (user.status !== "active") {
    throw new AppError(403, "ACCOUNT_INACTIVE", "Akun tidak aktif. Hubungi admin sekolah.");
  }

  const isPasswordValid = await verifyPassword(input.password, user.passwordHash);
  if (!isPasswordValid) {
    throw new AppError(401, "INVALID_CREDENTIALS", "Identifier atau password salah.");
  }

  const userIdHex = user._id.toHexString();
  const accessToken = signAccessToken({
    sub: userIdHex,
    schoolId,
    role: user.role,
    identifier: user.identifier,
  });

  const refreshToken = generateRefreshToken();
  const refreshTokenHash = hashToken(refreshToken);

  await createRefreshToken(db, user._id, refreshTokenHash, getRefreshTokenExpiry());
  await createAuditLog(db, user._id, "auth.login", `user:${userIdHex}`);

  const profile = await resolveUserProfile(db, user, false);

  return {
    accessToken,
    refreshToken,
    schoolName,
    user: {
      ...sanitizeUser(user),
      profile,
    },
  };
}

export async function refresh(db: Db, schoolId: string, input: RefreshInput) {
  const tokenHash = hashToken(input.refreshToken);
  const stored = await findValidRefreshToken(db, tokenHash);

  if (!stored) {
    throw new AppError(401, "INVALID_REFRESH_TOKEN", "Refresh token tidak valid atau kadaluarsa.");
  }

  const user = await findUserById(db, stored.userId);
  if (!user || user.status !== "active") {
    await deleteRefreshTokenByHash(db, tokenHash);
    throw new AppError(401, "ACCOUNT_INACTIVE", "Akun tidak ditemukan atau tidak aktif.");
  }

  // Rotasi refresh token
  await deleteRefreshTokenByHash(db, tokenHash);
  const newRefreshToken = generateRefreshToken();
  await createRefreshToken(
    db,
    user._id,
    hashToken(newRefreshToken),
    getRefreshTokenExpiry()
  );

  const accessToken = signAccessToken({
    sub: user._id.toHexString(),
    schoolId,
    role: user.role,
    identifier: user.identifier,
  });

  return {
    accessToken,
    refreshToken: newRefreshToken,
  };
}

export async function logout(db: Db, input: LogoutInput) {
  const tokenHash = hashToken(input.refreshToken);
  await deleteRefreshTokenByHash(db, tokenHash);
  return { loggedOut: true };
}

export async function firstLoginChange(
  db: Db,
  userIdHex: string,
  input: FirstLoginChangeInput
) {
  const userId = new ObjectId(userIdHex);
  const user = await findUserById(db, userId);

  if (!user) {
    throw new AppError(404, "USER_NOT_FOUND", "Akun tidak ditemukan.");
  }

  const isCurrentValid = await verifyPassword(input.currentPassword, user.passwordHash);
  if (!isCurrentValid) {
    throw new AppError(401, "INVALID_CREDENTIALS", "Password saat ini salah.");
  }

  const newHash = await hashPassword(input.newPassword);
  await updateUserPassword(db, userId, newHash);
  await deleteAllRefreshTokensByUser(db, userId);
  await createAuditLog(db, userId, "auth.first_login_change", `user:${userIdHex}`);

  return { changed: true };
}

export async function getMe(db: Db, userIdHex: string, schoolName: string) {
  const userId = new ObjectId(userIdHex);
  const user = await findUserById(db, userId);

  if (!user) {
    throw new AppError(404, "USER_NOT_FOUND", "Akun tidak ditemukan.");
  }

  const profile = await resolveUserProfile(db, user, true);

  return {
    ...sanitizeUser(user),
    schoolName,
    profile,
  };
}

export async function setSecurityPin(
  db: Db,
  userIdHex: string,
  input: SetSecurityPinInput
) {
  const userId = new ObjectId(userIdHex);
  const user = await findUserById(db, userId);

  if (!user) {
    throw new AppError(404, "USER_NOT_FOUND", "Akun tidak ditemukan.");
  }

  if (!SECURITY_PIN_ALLOWED_ROLES.has(user.role)) {
    throw new AppError(
      403,
      "FORBIDDEN",
      "Pengaturan Security PIN hanya tersedia untuk role admin, kepala sekolah, dan guru."
    );
  }

  if (user.status !== "active") {
    throw new AppError(403, "ACCOUNT_INACTIVE", "Akun tidak aktif. Hubungi admin sekolah.");
  }

  const isPasswordValid = await verifyPassword(input.currentPassword, user.passwordHash);
  if (!isPasswordValid) {
    throw new AppError(401, "INVALID_CREDENTIALS", "Password saat ini salah.");
  }

  const pinHash = await hashPassword(input.securityPin);
  await updateUserSecurityPin(db, userId, pinHash);
  await createAuditLog(db, userId, "auth.set_security_pin", `user:${userIdHex}`);

  return { configured: true };
}

export async function forgotPassword(db: Db, input: ForgotPasswordInput) {
  const user = await findUserByIdentifierOrEmail(db, input.identifier);

  if (!user) {
    throw new AppError(401, "INVALID_CREDENTIALS", "Identifier atau security PIN salah.");
  }

  if (!SECURITY_PIN_ALLOWED_ROLES.has(user.role)) {
    throw new AppError(
      403,
      "FORBIDDEN",
      "Reset password hanya dapat dilakukan oleh admin, kepala sekolah, atau guru. Hubungi admin sekolah."
    );
  }

  if (user.status !== "active") {
    throw new AppError(403, "ACCOUNT_INACTIVE", "Akun tidak aktif. Hubungi admin sekolah.");
  }

  if (!user.securityPinHash) {
    throw new AppError(
      400,
      "SECURITY_PIN_NOT_SET",
      "Security PIN belum diatur untuk akun ini. Hubungi admin sekolah."
    );
  }

  const isPinValid = await verifyPassword(input.securityPin, user.securityPinHash);
  if (!isPinValid) {
    throw new AppError(401, "INVALID_CREDENTIALS", "Identifier atau security PIN salah.");
  }

  const newHash = await hashPassword(input.newPassword);
  await updateUserPassword(db, user._id, newHash);
  await deleteAllRefreshTokensByUser(db, user._id);
  await createAuditLog(db, user._id, "auth.forgot_password", `user:${user._id.toHexString()}`);

  return { reset: true };
}
