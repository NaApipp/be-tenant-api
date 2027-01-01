import { z } from "zod";

const tenantParams = z.object({
  schoolSlug: z.string().min(1, "schoolSlug wajib diisi."),
});

const idParams = z.object({
  schoolSlug: z.string().min(1, "schoolSlug wajib diisi."),
  id: z.string().min(1, "id wajib diisi."),
});

const classIdParams = z.object({
  schoolSlug: z.string().min(1, "schoolSlug wajib diisi."),
  classId: z.string().min(1, "classId wajib diisi."),
});

const objectIdStringSchema = z
  .string()
  .regex(/^[a-fA-F0-9]{24}$/, "Format ObjectId tidak valid.");

export const semesterSchema = z.enum(["ganjil", "genap"]);
export const reportCardStatusSchema = z.enum([
  "validated",
  "forwarded_to_tu",
  "published",
]);
export const reportCardModeSchema = z.enum(["semester", "promotion"]);
export const promotionDecisionSchema = z.enum([
  "naik_kelas",
  "tinggal_kelas",
  "lulus",
  "tidak_lulus",
]);

export const submitSubjectGradesSchema = z.object({
  params: tenantParams,
  query: z.object({}).strict(),
  body: z
    .object({
      classId: objectIdStringSchema,
      subjectId: objectIdStringSchema,
      academicYearId: objectIdStringSchema.optional(),
      semester: semesterSchema.optional(),
      weights: z
        .object({
          tugas: z.number().min(0).max(1),
          uts: z.number().min(0).max(1),
          uas: z.number().min(0).max(1),
        })
        .refine(
          (w) => w.tugas + w.uts + w.uas > 0,
          "Total bobot nilai harus lebih dari 0."
        )
        .optional(),
      descriptions: z
        .array(
          z.object({
            studentId: objectIdStringSchema,
            description: z.string().trim().max(500),
          })
        )
        .optional(),
    })
    .strict(),
});

export const homeroomSubmissionsQuerySchema = z.object({
  params: tenantParams,
  query: z
    .object({
      classId: objectIdStringSchema.optional(),
      academicYearId: objectIdStringSchema.optional(),
      semester: semesterSchema.optional(),
    })
    .strict(),
});

export const homeroomValidateSchema = z.object({
  params: tenantParams,
  query: z.object({}).strict(),
  body: z
    .object({
      classId: objectIdStringSchema,
      academicYearId: objectIdStringSchema.optional(),
      semester: semesterSchema.optional(),
      studentNotes: z
        .array(
          z.object({
            studentId: objectIdStringSchema,
            homeroomNotes: z.string().trim().max(1000).optional(),
            promotionDecision: promotionDecisionSchema.optional(),
            promotedToGrade: z.string().trim().min(1).max(20).optional(),
          })
        )
        .optional(),
    })
    .strict(),
});

export const homeroomForwardSchema = z.object({
  params: tenantParams,
  query: z.object({}).strict(),
  body: z
    .object({
      classId: objectIdStringSchema,
      academicYearId: objectIdStringSchema.optional(),
      semester: semesterSchema.optional(),
    })
    .strict(),
});

export const listReportCardsSchema = z.object({
  params: tenantParams,
  query: z
    .object({
      page: z.coerce.number().int().min(1).default(1),
      limit: z.coerce.number().int().min(1).max(100).default(20),
      classId: objectIdStringSchema.optional(),
      academicYearId: objectIdStringSchema.optional(),
      semester: semesterSchema.optional(),
      status: reportCardStatusSchema.optional(),
      studentId: objectIdStringSchema.optional(),
      search: z.string().trim().max(100).optional(),
    })
    .strict(),
});

export const myReportCardsQuerySchema = z.object({
  params: tenantParams,
  query: z
    .object({
      academicYearId: objectIdStringSchema.optional(),
      semester: semesterSchema.optional(),
    })
    .strict(),
});

const administrationFields = {
  endorsementPlace: z.string().trim().max(100).optional(),
  endorsementDate: z.string().trim().max(50).optional(),
  principalTitle: z.string().trim().max(100).optional(),
  principalName: z.string().trim().max(120).optional(),
  principalNip: z.string().trim().max(50).optional(),
  principalSignature: z.string().trim().max(500000).optional(),
};

export const getReportCardSettingsSchema = z.object({
  params: tenantParams,
  query: z.object({}).strict(),
});

export const updateReportCardSettingsSchema = z.object({
  params: tenantParams,
  query: z.object({}).strict(),
  body: z
    .object({
      academicYearId: objectIdStringSchema.optional(),
      semester: semesterSchema.optional(),
      raporMode: reportCardModeSchema.optional(),
      assessmentDeadline: z
        .string()
        .trim()
        .regex(/^\d{4}-\d{2}-\d{2}$/, "assessmentDeadline harus berformat YYYY-MM-DD.")
        .nullable()
        .optional(),
      ...administrationFields,
    })
    .strict()
    .refine(
      (data) =>
        data.raporMode !== undefined ||
        data.assessmentDeadline !== undefined ||
        data.endorsementPlace !== undefined ||
        data.endorsementDate !== undefined ||
        data.principalTitle !== undefined ||
        data.principalName !== undefined ||
        data.principalNip !== undefined ||
        data.principalSignature !== undefined,
      {
        message: "Minimal satu field pengaturan harus diisi.",
      }
    ),
});

export const reportCardIdSchema = z.object({
  params: idParams,
  query: z.object({}).strict(),
});

export const printReportCardSchema = z.object({
  params: idParams,
  query: z.object({}).strict(),
  body: z.object(administrationFields).strict().optional(),
});

export const printClassReportCardsSchema = z.object({
  params: classIdParams,
  query: z.object({}).strict(),
  body: z
    .object({
      academicYearId: objectIdStringSchema.optional(),
      semester: semesterSchema.optional(),
      ...administrationFields,
    })
    .strict()
    .optional(),
});

export const notifyHomeroomSchema = z.object({
  params: tenantParams,
  query: z.object({}).strict(),
  body: z
    .object({
      classId: objectIdStringSchema,
      academicYearId: objectIdStringSchema.optional(),
      semester: semesterSchema.optional(),
      subjectId: objectIdStringSchema.optional(),
      message: z.string().trim().min(1).max(1000).optional(),
    })
    .strict(),
});

export type SubmitSubjectGradesInput = z.infer<typeof submitSubjectGradesSchema>["body"];
export type HomeroomSubmissionsQuery = z.infer<typeof homeroomSubmissionsQuerySchema>["query"];
export type HomeroomValidateInput = z.infer<typeof homeroomValidateSchema>["body"];
export type HomeroomForwardInput = z.infer<typeof homeroomForwardSchema>["body"];
export type ListReportCardsQuery = z.infer<typeof listReportCardsSchema>["query"];
export type MyReportCardsQuery = z.infer<typeof myReportCardsQuerySchema>["query"];
export type UpdateReportCardSettingsInput = z.infer<typeof updateReportCardSettingsSchema>["body"];
export type PrintReportCardInput = z.infer<typeof printReportCardSchema>["body"];
export type PrintClassReportCardsInput = z.infer<typeof printClassReportCardsSchema>["body"];
export type NotifyHomeroomInput = z.infer<typeof notifyHomeroomSchema>["body"];
