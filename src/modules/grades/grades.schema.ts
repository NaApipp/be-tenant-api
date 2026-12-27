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

export const semesterSchema = z.enum(["ganjil", "genap"]);
export const gradeTypeSchema = z.enum(["tugas", "uts", "uas"]);
const scoreSchema = z.number().min(0, "Nilai minimal 0.").max(100, "Nilai maksimal 100.");

export const listGradesSchema = z.object({
  params: tenantParams,
  query: z
    .object({
      page: z.coerce.number().int().min(1).default(1),
      limit: z.coerce.number().int().min(1).max(100).default(20),
      studentId: objectIdStringSchema.optional(),
      subjectId: objectIdStringSchema.optional(),
      academicYearId: objectIdStringSchema.optional(),
      semester: semesterSchema.optional(),
      type: gradeTypeSchema.optional(),
      search: z.string().trim().max(100).optional(),
    })
    .strict(),
});

export const createGradeSchema = z.object({
  params: tenantParams,
  query: z.object({}).strict(),
  body: z
    .object({
      studentId: objectIdStringSchema,
      subjectId: objectIdStringSchema,
      academicYearId: objectIdStringSchema,
      semester: semesterSchema,
      type: gradeTypeSchema,
      score: scoreSchema,
    })
    .strict(),
});

export const updateGradeSchema = z.object({
  params: idParams,
  query: z.object({}).strict(),
  body: z
    .object({
      type: gradeTypeSchema.optional(),
      score: scoreSchema.optional(),
    })
    .strict()
    .refine((data) => Object.keys(data).length > 0, {
      message: "Minimal satu field harus diubah.",
    }),
});

export const deleteGradeSchema = z.object({
  params: idParams,
  query: z.object({}).strict(),
});

export type ListGradesQuery = z.infer<typeof listGradesSchema>["query"];
export type CreateGradeInput = z.infer<typeof createGradeSchema>["body"];
export type UpdateGradeInput = z.infer<typeof updateGradeSchema>["body"];
