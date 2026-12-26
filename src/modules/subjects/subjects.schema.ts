import { z } from "zod";

const tenantParams = z.object({
  schoolSlug: z.string().min(1, "schoolSlug wajib diisi."),
});

const idParams = z.object({
  schoolSlug: z.string().min(1, "schoolSlug wajib diisi."),
  id: z.string().min(1, "id wajib diisi."),
});

const codeSchema = z
  .string()
  .trim()
  .min(1, "Kode mata pelajaran wajib diisi.")
  .max(20)
  .transform((val) => val.toUpperCase());

const nameSchema = z
  .string()
  .trim()
  .min(1, "Nama mata pelajaran wajib diisi.")
  .max(100);

export const listSubjectsSchema = z.object({
  params: tenantParams,
  query: z
    .object({
      page: z.coerce.number().int().min(1).default(1),
      limit: z.coerce.number().int().min(1).max(100).default(20),
      search: z.string().trim().max(100).optional(),
    })
    .strict(),
});

export const createSubjectSchema = z.object({
  params: tenantParams,
  query: z.object({}).strict(),
  body: z
    .object({
      code: codeSchema,
      name: nameSchema,
    })
    .strict(),
});

export const updateSubjectSchema = z.object({
  params: idParams,
  query: z.object({}).strict(),
  body: z
    .object({
      code: codeSchema.optional(),
      name: nameSchema.optional(),
    })
    .strict()
    .refine((data) => Object.keys(data).length > 0, {
      message: "Minimal satu field harus diubah.",
    }),
});

export const deleteSubjectSchema = z.object({
  params: idParams,
  query: z.object({}).strict(),
});

export type ListSubjectsQuery = z.infer<typeof listSubjectsSchema>["query"];
export type CreateSubjectInput = z.infer<typeof createSubjectSchema>["body"];
export type UpdateSubjectInput = z.infer<typeof updateSubjectSchema>["body"];
