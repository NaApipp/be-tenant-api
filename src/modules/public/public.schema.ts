import { z } from "zod";

const tenantParams = z.object({
  schoolSlug: z.string().min(1, "schoolSlug wajib diisi."),
});

const objectIdStringSchema = z
  .string()
  .regex(/^[a-fA-F0-9]{24}$/, "Format ObjectId tidak valid.");

export const semesterSchema = z.enum(["ganjil", "genap"]);
export const dayOfWeekSchema = z.enum([
  "senin",
  "selasa",
  "rabu",
  "kamis",
  "jumat",
  "sabtu",
]);

export const publicScheduleSchema = z.object({
  params: tenantParams,
  query: z
    .object({
      page: z.coerce.number().int().min(1).default(1),
      limit: z.coerce.number().int().min(1).max(100).default(20),
      academicYearId: objectIdStringSchema.optional(),
      semester: semesterSchema.optional(),
      classId: objectIdStringSchema.optional(),
      day: dayOfWeekSchema.optional(),
    })
    .strict(),
});

export const publicSchoolProfileSchema = z.object({
  params: tenantParams,
});

export type PublicScheduleQuery = z.infer<typeof publicScheduleSchema>["query"];
