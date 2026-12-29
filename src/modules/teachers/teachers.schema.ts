import { z } from "zod";

const tenantParams = z.object({
  schoolSlug: z.string().min(1, "schoolSlug wajib diisi."),
});

const idParams = z.object({
  schoolSlug: z.string().min(1, "schoolSlug wajib diisi."),
  id: z.string().min(1, "id wajib diisi."),
});

const dobSchema = z
  .string()
  .regex(/^\d{6}$/, "tanggal_lahir wajib berformat ddmmyy (6 digit angka).");

const objectIdStringSchema = z
  .string()
  .regex(/^[a-fA-F0-9]{24}$/, "Format ObjectId tidak valid.");

export const listTeachersSchema = z.object({
  params: tenantParams,
  query: z
    .object({
      page: z.coerce.number().int().min(1).default(1),
      limit: z.coerce.number().int().min(1).max(100).default(20),
      search: z.string().trim().max(100).optional(),
    })
    .strict(),
});

export const getTeacherSchema = z.object({
  params: idParams,
  query: z.object({}).strict(),
});

export const createTeacherSchema = z.object({
  params: tenantParams,
  query: z.object({}).strict(),
  body: z
    .object({
      nip: z.string().trim().min(1).max(30).optional(),
      email: z
        .string()
        .trim()
        .email("Format email tidak valid.")
        .max(150)
        .transform((v) => v.toLowerCase())
        .optional(),
      name: z.string().trim().min(1, "Nama guru wajib diisi.").max(120),
      subjectIds: z.array(objectIdStringSchema).default([]),
      tanggal_lahir: dobSchema,
    })
    .strict()
    .refine((data) => Boolean(data.nip || data.email), {
      message: "Guru wajib memiliki minimal NIP atau email untuk login.",
    }),
});

export const updateTeacherSchema = z.object({
  params: idParams,
  query: z.object({}).strict(),
  body: z
    .object({
      nip: z.string().trim().min(1).max(30).nullable().optional(),
      email: z
        .string()
        .trim()
        .email("Format email tidak valid.")
        .max(150)
        .transform((v) => v.toLowerCase())
        .nullable()
        .optional(),
      name: z.string().trim().min(1).max(120).optional(),
      subjectIds: z.array(objectIdStringSchema).optional(),
      tanggal_lahir: dobSchema.optional(),
    })
    .strict()
    .refine((data) => Object.keys(data).length > 0, {
      message: "Minimal satu field harus diubah.",
    }),
});

export const deleteTeacherSchema = z.object({
  params: idParams,
  query: z.object({}).strict(),
});

export const bulkCreateTeachersSchema = z.object({
  params: tenantParams,
  query: z.object({}).strict(),
  body: z
    .object({
      teachers: z
        .array(z.record(z.string(), z.unknown()))
        .min(1, "Minimal 1 data guru.")
        .max(500, "Maksimal 500 data guru per batch."),
    })
    .strict(),
});

export type ListTeachersQuery = z.infer<typeof listTeachersSchema>["query"];
export type CreateTeacherInput = z.infer<typeof createTeacherSchema>["body"];
export type UpdateTeacherInput = z.infer<typeof updateTeacherSchema>["body"];
export type BulkCreateTeachersInput = z.infer<typeof bulkCreateTeachersSchema>["body"];
