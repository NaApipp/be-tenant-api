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
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal wajib YYYY-MM-DD.");

export const mutationTypeSchema = z.enum(["masuk", "keluar", "pindah_kelas"]);
export const mutationStatusSchema = z.enum(["draft", "pending", "approved", "rejected"]);

export const listStudentMutationsSchema = z.object({
  params: tenantParams,
  query: z
    .object({
      page: z.coerce.number().int().min(1).default(1),
      limit: z.coerce.number().int().min(1).max(100).default(20),
      studentId: objectIdStringSchema.optional(),
      academicYearId: objectIdStringSchema.optional(),
      type: mutationTypeSchema.optional(),
      startDate: dateStringSchema.optional(),
      endDate: dateStringSchema.optional(),
      search: z.string().trim().max(100).optional(),
    })
    .strict(),
});

export const createStudentMutationSchema = z.object({
  params: tenantParams,
  query: z.object({}).strict(),
  body: z
    .object({
      studentId: objectIdStringSchema,
      academicYearId: objectIdStringSchema.optional(),
      type: mutationTypeSchema,
      mutationDate: dateStringSchema,
      fromClassId: objectIdStringSchema.nullable().optional(),
      toClassId: objectIdStringSchema.nullable().optional(),
      targetSchool: z.string().trim().max(200).nullable().optional(),
      originSchool: z.string().trim().max(200).nullable().optional(),
      letterNumber: z.string().trim().max(100).nullable().optional(),
      reason: z.string().trim().max(500).nullable().optional(),
      notes: z.string().trim().max(1000).nullable().optional(),
    })
    .strict(),
});

export const updateStudentMutationSchema = z.object({
  params: idParams,
  query: z.object({}).strict(),
  body: z
    .object({
      mutationDate: dateStringSchema.optional(),
      targetSchool: z.string().trim().max(200).nullable().optional(),
      originSchool: z.string().trim().max(200).nullable().optional(),
      letterNumber: z.string().trim().max(100).nullable().optional(),
      reason: z.string().trim().max(500).nullable().optional(),
      notes: z.string().trim().max(1000).nullable().optional(),
    })
    .strict()
    .refine((data) => Object.keys(data).length > 0, {
      message: "Minimal satu field harus diubah.",
    }),
});

export const updateStudentMutationStatusSchema = z.object({
  params: idParams,
  query: z.object({}).strict(),
  body: z
    .object({
      status: mutationStatusSchema,
      letterNumber: z.string().trim().max(100).nullable().optional(),
      notes: z.string().trim().max(1000).nullable().optional(),
    })
    .strict(),
});

export const printStudentMutationSchema = z.object({
  params: idParams,
  query: z.object({}).strict(),
});

export const deleteStudentMutationSchema = z.object({
  params: idParams,
  query: z.object({}).strict(),
});

export type ListStudentMutationsQuery = z.infer<
  typeof listStudentMutationsSchema
>["query"];
export type CreateStudentMutationInput = z.infer<
  typeof createStudentMutationSchema
>["body"];
export type UpdateStudentMutationInput = z.infer<
  typeof updateStudentMutationSchema
>["body"];
export type UpdateStudentMutationStatusInput = z.infer<
  typeof updateStudentMutationStatusSchema
>["body"];
