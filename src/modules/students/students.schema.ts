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

const genderSchema = z.enum(["L", "P"]);
const statusSchema = z.enum(["active", "inactive"]);

export const listStudentsSchema = z.object({
  params: tenantParams,
  query: z
    .object({
      page: z.coerce.number().int().min(1).default(1),
      limit: z.coerce.number().int().min(1).max(100).default(20),
      search: z.string().trim().max(100).optional(),
      status: statusSchema.optional(),
    })
    .strict(),
});

export const getStudentSchema = z.object({
  params: idParams,
  query: z.object({}).strict(),
});

export const createStudentSchema = z.object({
  params: tenantParams,
  query: z.object({}).strict(),
  body: z
    .object({
      nisn: z.string().trim().min(1, "NISN wajib diisi.").max(20),
      name: z.string().trim().min(1, "Nama siswa wajib diisi.").max(120),
      gender: genderSchema,
      status: statusSchema.default("active"),
      tanggal_lahir: dobSchema,
    })
    .strict(),
});

export const updateStudentSchema = z.object({
  params: idParams,
  query: z.object({}).strict(),
  body: z
    .object({
      nisn: z.string().trim().min(1).max(20).optional(),
      name: z.string().trim().min(1).max(120).optional(),
      gender: genderSchema.optional(),
      status: statusSchema.optional(),
      tanggal_lahir: dobSchema.optional(),
    })
    .strict()
    .refine((data) => Object.keys(data).length > 0, {
      message: "Minimal satu field harus diubah.",
    }),
});

export const deleteStudentSchema = z.object({
  params: idParams,
  query: z.object({}).strict(),
});

export type ListStudentsQuery = z.infer<typeof listStudentsSchema>["query"];
export type CreateStudentInput = z.infer<typeof createStudentSchema>["body"];
export type UpdateStudentInput = z.infer<typeof updateStudentSchema>["body"];
