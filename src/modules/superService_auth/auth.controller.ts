import { Request, Response } from "express";
import bcrypt from "bcryptjs";
import { ObjectId } from "mongodb";
import { getAdminDb } from "../../config/mongo";
import { generateToken } from "../../utils/jwt";
import { changePasswordSchema, loginSchema } from "./auth.schema";

const SUPER_SERVICE_ROLE = "super_service";

export const login = async (req: Request, res: Response) => {
  try {
    const parsed = loginSchema.safeParse(req.body ?? {});
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: parsed.error.issues[0]?.message || "Username / Email dan password wajib diisi.",
      });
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
      return res.status(401).json({
        success: false,
        message: "Username atau password salah.",
      });
    }

    const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: "Username atau password salah.",
      });
    }

    if (user.role !== SUPER_SERVICE_ROLE) {
      return res.status(403).json({
        success: false,
        message: "Akses ditolak. Hanya user dengan role super_service yang dapat login.",
      });
    }

    const token = generateToken({
      _id: user._id.toString(),
      username: typeof user.username === "string" ? user.username : String(user.email ?? ""),
      role: user.role,
      fullName: typeof user.fullName === "string" ? user.fullName : undefined,
    });

    return res.json({
      success: true,
      message: "Login berhasil",
      user: {
        _id: user._id.toString(),
        username: user.username,
        email: user.email,
        fullName: user.fullName,
        role: user.role,
      },
      token,
    });
  } catch (error) {
    console.error("superService login failed:", error);

    return res.status(500).json({
      success: false,
      message: "Terjadi kesalahan server",
    });
  }
};

export const logout = (_req: Request, res: Response) => {
  res.set("Cache-Control", "no-store");
  res.clearCookie("token", { path: "/" });

  return res.status(200).json({
    success: true,
    message: "Logout berhasil.",
  });
};

// GET PROFILE (protected route)
export const me = (req: Request, res: Response) => {
  res.set("Cache-Control", "no-store");

  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: "Token tidak ditemukan atau tidak valid.",
    });
  }

  if (req.user.role !== SUPER_SERVICE_ROLE) {
    return res.status(403).json({
      success: false,
      message: "Akses ditolak. Role tidak diizinkan.",
    });
  }

  return res.status(200).json({
    success: true,
    user: {
      _id: req.user._id,
      username: req.user.username,
      fullName: req.user.fullName,
      role: req.user.role,
    },
  });
};

export const changePassword = async (req: Request, res: Response) => {
  try {
    const userId = req.user?._id;
    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Token tidak ditemukan atau tidak valid.",
      });
    }

    if (req.user?.role !== SUPER_SERVICE_ROLE) {
      return res.status(403).json({
        success: false,
        message: "Akses ditolak. Role tidak diizinkan.",
      });
    }

    if (!ObjectId.isValid(userId)) {
      return res.status(400).json({
        success: false,
        message: "ID user tidak valid.",
      });
    }

    const parsed = changePasswordSchema.safeParse(req.body ?? {});
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: "Validasi gagal",
        errors: parsed.error.issues.map((i) => ({
          field: i.path.join("."),
          message: i.message,
        })),
      });
    }

    const { oldPassword, newPassword } = parsed.data;

    const adminDb = await getAdminDb();
    const collection = adminDb.collection("vendor_admin");
    const objectId = new ObjectId(userId);

    const user = await collection.findOne({ _id: objectId });
    if (!user || typeof user.passwordHash !== "string") {
      return res.status(404).json({
        success: false,
        message: "User tidak ditemukan.",
      });
    }

    if (user.role !== SUPER_SERVICE_ROLE) {
      return res.status(403).json({
        success: false,
        message: "Akses ditolak. Role tidak diizinkan.",
      });
    }

    const isMatch = await bcrypt.compare(oldPassword, user.passwordHash);
    if (!isMatch) {
      // 400, bukan 401, supaya frontend tidak menganggap sesinya habis
      return res.status(400).json({
        success: false,
        message: "Password lama salah.",
      });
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

    res.set("Cache-Control", "no-store");

    return res.status(200).json({
      success: true,
      message: "Password berhasil diubah, silakan login ulang.",
    });
  } catch (error) {
    console.error("superService changePassword failed:", error);

    return res.status(500).json({
      success: false,
      message: "Terjadi kesalahan server",
    });
  }
};
