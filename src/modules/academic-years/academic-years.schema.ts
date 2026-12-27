import { z } from "zod";

const tenantParams = z.object({
  schoolSlug: z.string().min(1, "schoolSlug wajib diisi."),
});

const idParams = z.object({
  schoolSlug: z.string().min(1, "schoolSlug wajib diisi."),
  id: z.string().min(1, "id wajib diisi."),
});

const semesterSchema = z.enum(["ganjil", "genap"]);

const yearFormatSchema = z
  .string()
  .trim()
  .regex(/^\d{4}\/\d{4}$/, "Format tahun ajaran harus YYYY/YYYY (contoh: 2026/2027).");

export const listAcademicYearsSchema = z.object({
  params: tenantParams,
  query: z
    .object({
      page: z.coerce.number().int().min(1).default(1),
      limit: z.coerce.number().int().min(1).max(100).default(20),
      search: z.string().trim().max(100).optional(),
      isActive: z
        .enum(["true", "false"])
        .transform((val) => val === "true")
        .optional(),
    })
    .strict(),
});

export const createAcademicYearSchema = z.object({
  params: tenantParams,
  query: z.object({}).strict(),
  body: z
    .object({
      year: yearFormatSchema,
      activeSemester: semesterSchema.default("ganjil"),
      isActive: z.boolean().default(false),
    })
    .strict(),
});

export const updateAcademicYearSchema = z.object({
  params: idParams,
  query: z.object({}).strict(),
  body: z
    .object({
      year: yearFormatSchema.optional(),
      activeSemester: semesterSchema.optional(),
      isActive: z.boolean().optional(),
    })
    .strict()
    .refine((data) => Object.keys(data).length > 0, {
      message: "Minimal satu field harus diubah.",
    }),
});

export const deleteAcademicYearSchema = z.object({
  params: idParams,
  query: z.object({}).strict(),
});

export type ListAcademicYearsQuery = z.infer<typeof listAcademicYearsSchema>["query"];
export type CreateAcademicYearInput = z.infer<typeof createAcademicYearSchema>["body"];
export type UpdateAcademicYearInput = z.infer<typeof updateAcademicYearSchema>["body"];
