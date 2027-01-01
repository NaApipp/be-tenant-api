import { z } from "zod";

const objectIdStringSchema = z
  .string()
  .regex(/^[a-fA-F0-9]{24}$/, "ID harus berupa ObjectId 24 karakter hex.");

const tenantParams = z.object({
  schoolSlug: z.string().min(1, "schoolSlug wajib diisi."),
});

const semesterSchema = z.enum(["ganjil", "genap"], {
  error: "Semester harus bernilai 'ganjil' atau 'genap'.",
});

export const monitoringOverviewSchema = z.object({
  params: tenantParams,
  query: z
    .object({
      academicYearId: objectIdStringSchema.optional(),
      semester: semesterSchema.optional(),
    })
    .strict(),
});

export const monitoringSubjectScoresSchema = z.object({
  params: tenantParams.extend({
    classId: objectIdStringSchema,
    subjectId: objectIdStringSchema,
  }),
  query: z
    .object({
      academicYearId: objectIdStringSchema.optional(),
      semester: semesterSchema.optional(),
    })
    .strict(),
});

export const sendMonitoringRemindersSchema = z.object({
  params: tenantParams,
  query: z.object({}).strict(),
  body: z
    .object({
      academicYearId: objectIdStringSchema.optional(),
      semester: semesterSchema.optional(),
      classIds: z.array(objectIdStringSchema).max(200).optional(),
      teacherIds: z.array(objectIdStringSchema).max(500).optional(),
      teacherUserIds: z.array(objectIdStringSchema).max(500).optional(),
      message: z
        .string()
        .trim()
        .min(1, "Pesan pengingat wajib diisi.")
        .max(1000, "Pesan pengingat maksimal 1000 karakter."),
    })
    .strict()
    .refine(
      (data) =>
        (data.classIds?.length ?? 0) > 0 ||
        (data.teacherIds?.length ?? 0) > 0 ||
        (data.teacherUserIds?.length ?? 0) > 0,
      {
        message:
          "Minimal satu target (classIds, teacherIds, atau teacherUserIds) wajib diisi.",
      }
    ),
});

export type MonitoringOverviewQuery = z.infer<
  typeof monitoringOverviewSchema
>["query"];
export type MonitoringSubjectScoresQuery = z.infer<
  typeof monitoringSubjectScoresSchema
>["query"];
export type SendMonitoringRemindersInput = z.infer<
  typeof sendMonitoringRemindersSchema
>["body"];
