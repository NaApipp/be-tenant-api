import { z } from "zod";

const tenantParams = z.object({
  schoolSlug: z.string().min(1, "schoolSlug wajib diisi."),
});

const studentIdParams = z.object({
  schoolSlug: z.string().min(1, "schoolSlug wajib diisi."),
  studentId: z.string().min(1, "studentId wajib diisi."),
});

const objectIdStringSchema = z
  .string()
  .regex(/^[a-fA-F0-9]{24}$/, "Format ObjectId tidak valid.");

const dateStringSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal harus YYYY-MM-DD.");

export const listAlumniSchema = z.object({
  params: tenantParams,
  query: z
    .object({
      page: z.coerce.number().int().min(1).default(1),
      limit: z.coerce.number().int().min(1).max(100).default(20),
      academicYearId: objectIdStringSchema.optional(),
      graduationYear: z.string().trim().min(4).max(10).optional(),
      classId: objectIdStringSchema.optional(),
      search: z.string().trim().max(100).optional(),
    })
    .strict(),
});

export const graduateStudentSchema = z.object({
  params: tenantParams,
  query: z.object({}).strict(),
  body: z
    .object({
      studentId: objectIdStringSchema,
      academicYearId: objectIdStringSchema.optional(),
      classId: objectIdStringSchema.optional(),
      graduationDate: dateStringSchema.optional(),
      graduationYear: z.string().trim().min(4).max(10).optional(),
      certificateNumber: z.string().trim().min(1).max(100).nullable().optional(),
      sklNumber: z.string().trim().min(1).max(100).nullable().optional(),
      notes: z.string().trim().max(500).nullable().optional(),
    })
    .strict(),
});

export const getAlumniDetailSchema = z.object({
  params: studentIdParams,
  query: z.object({}).strict(),
});

export const updateAlumniSchema = z.object({
  params: studentIdParams,
  query: z.object({}).strict(),
  body: z
    .object({
      graduationDate: dateStringSchema.optional(),
      graduationYear: z.string().trim().min(4).max(10).optional(),
      certificateNumber: z.string().trim().min(1).max(100).nullable().optional(),
      sklNumber: z.string().trim().min(1).max(100).nullable().optional(),
      notes: z.string().trim().max(500).nullable().optional(),
    })
    .strict()
    .refine((data) => Object.keys(data).length > 0, {
      message: "Minimal satu field harus diubah.",
    }),
});

export const getAlumniCertificateSchema = z.object({
  params: studentIdParams,
  query: z
    .object({
      type: z.enum(["ijazah", "skl"]).default("skl"),
    })
    .strict(),
});

export const printAlumniCertificateSchema = z.object({
  params: studentIdParams,
  query: z
    .object({
      type: z.enum(["ijazah", "skl"]).optional(),
    })
    .strict(),
  body: z
    .object({
      type: z.enum(["ijazah", "skl"]).optional(),
    })
    .strict()
    .optional(),
});

export type ListAlumniQuery = z.infer<typeof listAlumniSchema>["query"];
export type GraduateStudentInput = z.infer<typeof graduateStudentSchema>["body"];
export type UpdateAlumniInput = z.infer<typeof updateAlumniSchema>["body"];
export type GetAlumniCertificateQuery = z.infer<
  typeof getAlumniCertificateSchema
>["query"];
export type PrintAlumniCertificateQuery = z.infer<
  typeof printAlumniCertificateSchema
>["query"];
export type PrintAlumniCertificateBody = z.infer<
  typeof printAlumniCertificateSchema
>["body"];
