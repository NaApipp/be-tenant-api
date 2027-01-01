import { z } from "zod";

const tenantParams = z.object({
  schoolSlug: z.string().min(1, "schoolSlug wajib diisi."),
});

const objectIdStringSchema = z
  .string()
  .regex(/^[a-fA-F0-9]{24}$/, "Format ObjectId tidak valid.");

const dateStringSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal wajib YYYY-MM-DD.");

export const promotionDecisionSchema = z.enum([
  "naik_kelas",
  "tinggal_kelas",
  "lulus",
  "tidak_lulus",
]);

export const batchPromotionSchema = z.object({
  params: tenantParams,
  query: z.object({}).strict(),
  body: z
    .object({
      sourceAcademicYearId: objectIdStringSchema,
      targetAcademicYearId: objectIdStringSchema.optional(),
      defaultGraduationDate: dateStringSchema.optional(),
      items: z
        .array(
          z
            .object({
              studentId: objectIdStringSchema,
              decision: promotionDecisionSchema,
              targetClassId: objectIdStringSchema.optional(),
              graduationDate: dateStringSchema.optional(),
              notes: z.string().trim().max(500).optional(),
            })
            .strict()
        )
        .min(1, "Minimal 1 siswa harus diproses.")
        .max(500, "Maksimal 500 siswa per batch."),
    })
    .strict(),
});

export type BatchPromotionInput = z.infer<typeof batchPromotionSchema>["body"];
