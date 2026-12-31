import { Request, Response, NextFunction } from "express";
import multer from "multer";
import path from "path";
import { AppError } from "../utils/errors";

const ALLOWED_EXTENSIONS = new Set([".xlsx", ".xls", ".csv"]);
const MAX_FILE_SIZE_BYTES = 4 * 1024 * 1024; // 4 MB (Vercel-safe)

const storage = multer.memoryStorage();

const uploader = multer({
  storage,
  limits: {
    fileSize: MAX_FILE_SIZE_BYTES,
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname || "").toLowerCase();
    if (!ALLOWED_EXTENSIONS.has(ext)) {
      cb(
        new AppError(
          400,
          "INVALID_FILE_TYPE",
          "Format file tidak didukung. Gunakan file .xlsx, .xls, atau .csv."
        )
      );
      return;
    }
    cb(null, true);
  },
});

export function uploadExcelSingle(fieldName = "file") {
  return (req: Request, res: Response, next: NextFunction): void => {
    const single = uploader.single(fieldName);
    single(req, res, (err: unknown) => {
      if (!err) {
        next();
        return;
      }
      if (err instanceof AppError) {
        next(err);
        return;
      }
      if (err instanceof multer.MulterError) {
        if (err.code === "LIMIT_FILE_SIZE") {
          next(
            new AppError(
              400,
              "FILE_TOO_LARGE",
              "Ukuran file maksimal adalah 4 MB."
            )
          );
          return;
        }
        next(new AppError(400, "UPLOAD_ERROR", err.message));
        return;
      }
      next(err);
    });
  };
}

const ALLOWED_IMAGE_EXTENSIONS = new Set([".jpg", ".jpeg", ".png", ".webp"]);
const ALLOWED_IMAGE_MIMES = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_IMAGE_SIZE_BYTES = 2 * 1024 * 1024; // 2 MB

const imageUploader = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_IMAGE_SIZE_BYTES,
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname || "").toLowerCase();
    const mime = (file.mimetype || "").toLowerCase();
    if (!ALLOWED_IMAGE_EXTENSIONS.has(ext) && !ALLOWED_IMAGE_MIMES.has(mime)) {
      cb(
        new AppError(
          400,
          "INVALID_IMAGE_TYPE",
          "Format gambar tidak didukung. Gunakan file .jpg, .jpeg, .png, atau .webp."
        )
      );
      return;
    }
    cb(null, true);
  },
});

export function uploadImageSingle(fieldNames: string[] = ["fotoProfile", "file"]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const handler = imageUploader.any();
    handler(req, res, (err: unknown) => {
      if (err) {
        if (err instanceof AppError) {
          next(err);
          return;
        }
        if (err instanceof multer.MulterError) {
          if (err.code === "LIMIT_FILE_SIZE") {
            next(new AppError(400, "FILE_TOO_LARGE", "Ukuran gambar maksimal adalah 2 MB."));
            return;
          }
          next(new AppError(400, "UPLOAD_ERROR", err.message));
          return;
        }
        next(err);
        return;
      }

      const files = (req.files as Express.Multer.File[] | undefined) ?? [];
      const matched = files.find((f) => fieldNames.includes(f.fieldname)) ?? files[0];
      if (matched) {
        req.file = matched;
      }
      next();
    });
  };
}
