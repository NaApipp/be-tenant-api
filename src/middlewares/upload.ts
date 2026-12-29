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
