import { z } from "zod";

const tenantParams = z.object({
  schoolSlug: z.string().min(1, "schoolSlug wajib diisi."),
});

const idParams = z.object({
  schoolSlug: z.string().min(1, "schoolSlug wajib diisi."),
  id: z.string().min(1, "id wajib diisi."),
});

const objectIdStringSchema = z
  .string()
  .regex(/^[a-fA-F0-9]{24}$/, "Format ObjectId tidak valid.");

const dateStringSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal wajib YYYY-MM-DD.")
  .refine((val) => {
    const [y, m, d] = val.split("-").map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d));
    return (
      dt.getUTCFullYear() === y &&
      dt.getUTCMonth() === m - 1 &&
      dt.getUTCDate() === d
    );
  }, "Tanggal kalender tidak valid.");

export const attendanceStatusSchema = z.enum(["hadir", "izin", "sakit", "alpa"]);

export const listAttendancesSchema = z.object({
  params: tenantParams,
  query: z
    .object({
      page: z.coerce.number().int().min(1).default(1),
      limit: z.coerce.number().int().min(1).max(100).default(20),
      classId: objectIdStringSchema.optional(),
      studentId: objectIdStringSchema.optional(),
      date: dateStringSchema.optional(),
      startDate: dateStringSchema.optional(),
      endDate: dateStringSchema.optional(),
      status: attendanceStatusSchema.optional(),
      search: z.string().trim().max(100).optional(),
    })
    .strict(),
});

export const bulkUpsertAttendanceSchema = z.object({
  params: tenantParams,
  query: z.object({}).strict(),
  body: z
    .object({
      classId: objectIdStringSchema,
      date: dateStringSchema,
      records: z
        .array(
          z
            .object({
              studentId: objectIdStringSchema,
              status: attendanceStatusSchema,
            })
            .strict()
        )
        .min(1, "Minimal satu data absensi harus diisi.")
        .max(200),
    })
    .strict(),
});

export const updateAttendanceSchema = z.object({
  params: idParams,
  query: z.object({}).strict(),
  body: z
    .object({
      status: attendanceStatusSchema,
    })
    .strict(),
});

export const exportAttendancesSchema = z.object({
  params: tenantParams,
  query: z
    .object({
      format: z.enum(["xlsx", "csv"]).default("xlsx"),
      classId: objectIdStringSchema.optional(),
      academicYearId: objectIdStringSchema.optional(),
      semester: z.enum(["ganjil", "genap"]).optional(),
      date: dateStringSchema.optional(),
      startDate: dateStringSchema.optional(),
      endDate: dateStringSchema.optional(),
      status: attendanceStatusSchema.optional(),
    })
    .strict(),
});

export type ListAttendancesQuery = z.infer<typeof listAttendancesSchema>["query"];
export type ExportAttendancesQuery = z.infer<typeof exportAttendancesSchema>["query"];
export type BulkUpsertAttendanceInput = z.infer<typeof bulkUpsertAttendanceSchema>["body"];
export type UpdateAttendanceInput = z.infer<typeof updateAttendanceSchema>["body"];
