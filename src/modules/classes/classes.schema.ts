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

export const listClassesSchema = z.object({
  params: tenantParams,
  query: z
    .object({
      page: z.coerce.number().int().min(1).default(1),
      limit: z.coerce.number().int().min(1).max(100).default(20),
      search: z.string().trim().max(100).optional(),
      academicYearId: objectIdStringSchema.optional(),
    })
    .strict(),
});

export const createClassSchema = z.object({
  params: tenantParams,
  query: z.object({}).strict(),
  body: z
    .object({
      name: z.string().trim().min(1, "Nama kelas wajib diisi.").max(60),
      grade: z.string().trim().min(1, "Tingkat kelas wajib diisi.").max(20),
      major: z.string().trim().max(60).optional(),
      academicYearId: objectIdStringSchema,
      homeroomTeacherId: objectIdStringSchema.nullable().optional(),
    })
    .strict(),
});

export const updateClassSchema = z.object({
  params: idParams,
  query: z.object({}).strict(),
  body: z
    .object({
      name: z.string().trim().min(1).max(60).optional(),
      grade: z.string().trim().min(1).max(20).optional(),
      major: z.string().trim().max(60).nullable().optional(),
      academicYearId: objectIdStringSchema.optional(),
    })
    .strict()
    .refine((data) => Object.keys(data).length > 0, {
      message: "Minimal satu field harus diubah.",
    }),
});

export const deleteClassSchema = z.object({
  params: idParams,
  query: z.object({}).strict(),
});

export const setHomeroomSchema = z.object({
  params: idParams,
  query: z.object({}).strict(),
  body: z
    .object({
      homeroomTeacherId: objectIdStringSchema.nullable(),
    })
    .strict(),
});

export const listClassStudentsSchema = z.object({
  params: idParams,
  query: z
    .object({
      page: z.coerce.number().int().min(1).default(1),
      limit: z.coerce.number().int().min(1).max(100).default(20),
      search: z.string().trim().max(100).optional(),
    })
    .strict(),
});

export const addClassStudentsSchema = z.object({
  params: idParams,
  query: z.object({}).strict(),
  body: z
    .object({
      studentIds: z
        .array(objectIdStringSchema)
        .min(1, "Minimal satu studentId harus diisi.")
        .max(100),
    })
    .strict(),
});

export type ListClassesQuery = z.infer<typeof listClassesSchema>["query"];
export type CreateClassInput = z.infer<typeof createClassSchema>["body"];
export type UpdateClassInput = z.infer<typeof updateClassSchema>["body"];
export type SetHomeroomInput = z.infer<typeof setHomeroomSchema>["body"];
export type ListClassStudentsQuery = z.infer<typeof listClassStudentsSchema>["query"];
export type AddClassStudentsInput = z.infer<typeof addClassStudentsSchema>["body"];
