import { Request, Response, NextFunction } from "express";
import bcrypt from "bcryptjs";
import { ObjectId } from "mongodb";
import { getAdminDb } from "../../config/mongo";
import { SUPER_SERVICE_REVOKED_TOKENS_COLLECTION } from "../../middlewares/superServiceAuth";
import { hashToken } from "../../utils/crypto";
import { AppError } from "../../utils/errors";
import { UserPayload, generateToken, verifyToken } from "../../utils/jwt";
import { sendSuccess } from "../../utils/response";
import { changePasswordSchema, loginSchema } from "./auth.schema";

const SUPER_SERVICE_ROLE = "super_service";

async function revokeBearerTokenIfPresent(token: string | undefined): Promise<void> {
  if (!token) return;
  try {
    const decoded = verifyToken(token);
    const expSeconds = typeof decoded.exp === "number" ? decoded.exp : null;
    const expiresAt = expSeconds
      ? new Date(expSeconds * 1000)
      : new Date(Date.now() + 24 * 60 * 60 * 1000);

    const adminDb = await getAdminDb();
    await adminDb.collection(SUPER_SERVICE_REVOKED_TOKENS_COLLECTION).updateOne(
      { tokenHash: hashToken(token) },
      {
        $set: {
          tokenHash: hashToken(token),
          userId: decoded._id,
          expiresAt,
          revokedAt: new Date(),
        },
      },
      { upsert: true }
    );
  } catch {
    // Abaikan token yang sudah tidak valid saat logout
  }
}

export const login = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsed = loginSchema.safeParse(req.body ?? {});
    if (!parsed.success) {
      throw new AppError(
        400,
        "VALIDATION_ERROR",
        parsed.error.issues[0]?.message || "Username / Email dan password wajib diisi."
      );
    }

    const { username, email, password } = parsed.data;

    const filter =
      username && email
        ? { $or: [{ username }, { email }] }
        : username
          ? { username }
          : { email };

    const adminDb = await getAdminDb();
    const user = await adminDb.collection("vendor_admin").findOne(filter);

    if (!user || typeof user.passwordHash !== "string") {
      throw new AppError(401, "INVALID_CREDENTIALS", "Username atau password salah.");
    }

    const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
    if (!isPasswordValid) {
      throw new AppError(401, "INVALID_CREDENTIALS", "Username atau password salah.");
    }

    if (user.role !== SUPER_SERVICE_ROLE) {
      throw new AppError(
        403,
        "FORBIDDEN",
        "Akses ditolak. Hanya user dengan role super_service yang dapat login."
      );
    }

    const token = generateToken({
      _id: user._id.toString(),
      username: typeof user.username === "string" ? user.username : String(user.email ?? ""),
      role: user.role,
      fullName: typeof user.fullName === "string" ? user.fullName : undefined,
    });

    return sendSuccess(res, {
      message: "Login berhasil.",
      user: {
        id: user._id.toString(),
        _id: user._id.toString(),
        username: user.username ?? null,
        email: user.email ?? null,
        fullName: user.fullName ?? null,
        role: user.role,
      },
      token,
    });
  } catch (error) {
    next(error);
  }
};

export const logout = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader?.startsWith("Bearer ")
      ? authHeader.slice("Bearer ".length).trim()
      : undefined;

    await revokeBearerTokenIfPresent(token);

    res.set("Cache-Control", "no-store");
    res.clearCookie("token", { path: "/" });

    return sendSuccess(res, {
      loggedOut: true,
      message: "Logout berhasil.",
    });
  } catch (error) {
    next(error);
  }
};

export const me = async (_req: Request, res: Response, next: NextFunction) => {
  try {
    res.set("Cache-Control", "no-store");

    const payload = res.locals.superServiceUser as UserPayload | undefined;
    if (!payload) {
      throw new AppError(401, "UNAUTHORIZED", "Token tidak ditemukan atau tidak valid.");
    }

    let userProfile: {
      id: string;
      _id: string;
      username: string | null;
      email: string | null;
      fullName: string | null;
      role: string;
    } = {
      id: payload._id,
      _id: payload._id,
      username: payload.username ?? null,
      email: null,
      fullName: payload.fullName ?? null,
      role: String(payload.role ?? SUPER_SERVICE_ROLE),
    };

    if (ObjectId.isValid(payload._id)) {
      const adminDb = await getAdminDb();
      const dbUser = await adminDb
        .collection("vendor_admin")
        .findOne(
          { _id: new ObjectId(payload._id) },
          { projection: { passwordHash: 0 } }
        );

      if (!dbUser) {
        throw new AppError(404, "USER_NOT_FOUND", "User tidak ditemukan.");
      }
      if (dbUser.role !== SUPER_SERVICE_ROLE) {
        throw new AppError(403, "FORBIDDEN", "Akses ditolak. Role tidak diizinkan.");
      }

      userProfile = {
        id: dbUser._id.toString(),
        _id: dbUser._id.toString(),
        username: typeof dbUser.username === "string" ? dbUser.username : null,
        email: typeof dbUser.email === "string" ? dbUser.email : null,
        fullName: typeof dbUser.fullName === "string" ? dbUser.fullName : null,
        role: String(dbUser.role),
      };
    }

    return sendSuccess(res, { user: userProfile });
  } catch (error) {
    next(error);
  }
};

export const changePassword = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const payload = res.locals.superServiceUser as UserPayload | undefined;
    const userId = payload?._id;
    if (!userId) {
      throw new AppError(401, "UNAUTHORIZED", "Token tidak ditemukan atau tidak valid.");
    }

    if (!ObjectId.isValid(userId)) {
      throw new AppError(400, "INVALID_OBJECT_ID", "ID user tidak valid.");
    }

    const parsed = changePasswordSchema.safeParse(req.body ?? {});
    if (!parsed.success) {
      throw new AppError(
        400,
        "VALIDATION_ERROR",
        parsed.error.issues[0]?.message || "Validasi gagal."
      );
    }

    const { oldPassword, newPassword } = parsed.data;

    const adminDb = await getAdminDb();
    const collection = adminDb.collection("vendor_admin");
    const objectId = new ObjectId(userId);

    const user = await collection.findOne({ _id: objectId });
    if (!user || typeof user.passwordHash !== "string") {
      throw new AppError(404, "USER_NOT_FOUND", "User tidak ditemukan.");
    }

    if (user.role !== SUPER_SERVICE_ROLE) {
      throw new AppError(403, "FORBIDDEN", "Akses ditolak. Role tidak diizinkan.");
    }

    const isMatch = await bcrypt.compare(oldPassword, user.passwordHash);
    if (!isMatch) {
      throw new AppError(400, "INVALID_OLD_PASSWORD", "Password lama salah.");
    }

    const passwordHash = await bcrypt.hash(newPassword, 12);
    const now = new Date();

    await collection.updateOne(
      { _id: objectId },
      {
        $set: {
          passwordHash,
          passwordChangedAt: now,
          "time.updatedAt": now,
        },
      }
    );

    const currentToken = res.locals.superServiceToken as string | undefined;
    await revokeBearerTokenIfPresent(currentToken);

    res.set("Cache-Control", "no-store");

    return sendSuccess(res, {
      changed: true,
      message: "Password berhasil diubah, silakan login ulang.",
    });
  } catch (error) {
    next(error);
  }
};
