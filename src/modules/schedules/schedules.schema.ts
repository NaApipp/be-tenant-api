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

const timeStringSchema = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Format jam wajib HH:mm (00:00 - 23:59).");

export const semesterSchema = z.enum(["ganjil", "genap"]);
export const dayOfWeekSchema = z.enum([
  "senin",
  "selasa",
  "rabu",
  "kamis",
  "jumat",
  "sabtu",
]);

export const listSchedulesSchema = z.object({
  params: tenantParams,
  query: z
    .object({
      page: z.coerce.number().int().min(1).default(1),
      limit: z.coerce.number().int().min(1).max(100).default(20),
      academicYearId: objectIdStringSchema.optional(),
      semester: semesterSchema.optional(),
      classId: objectIdStringSchema.optional(),
      subjectId: objectIdStringSchema.optional(),
      teacherId: objectIdStringSchema.optional(),
      roomId: objectIdStringSchema.optional(),
      room: z.string().trim().max(100).optional(),
      day: dayOfWeekSchema.optional(),
      search: z.string().trim().max(100).optional(),
    })
    .strict(),
});

const scheduleBodyItemSchema = z
  .object({
    academicYearId: objectIdStringSchema,
    semester: semesterSchema,
    classId: objectIdStringSchema,
    subjectId: objectIdStringSchema,
    teacherId: objectIdStringSchema,
    roomId: objectIdStringSchema.optional(),
    room: z.string().trim().max(100).optional(),
    day: dayOfWeekSchema,
    startTime: timeStringSchema,
    endTime: timeStringSchema,
  })
  .strict()
  .refine((data) => data.endTime > data.startTime, {
    message: "endTime harus lebih besar dari startTime.",
    path: ["endTime"],
  });

export const createScheduleSchema = z.object({
  params: tenantParams,
  query: z.object({}).strict(),
  body: scheduleBodyItemSchema,
});

export const bulkCreateSchedulesSchema = z.object({
  params: tenantParams,
  query: z.object({}).strict(),
  body: z
    .object({
      items: z
        .array(scheduleBodyItemSchema)
        .min(1, "Minimal 1 jadwal harus dikirim.")
        .max(200, "Maksimal 200 jadwal per bulk request."),
    })
    .strict(),
});

export const updateScheduleSchema = z.object({
  params: idParams,
  query: z.object({}).strict(),
  body: z
    .object({
      academicYearId: objectIdStringSchema.optional(),
      semester: semesterSchema.optional(),
      classId: objectIdStringSchema.optional(),
      subjectId: objectIdStringSchema.optional(),
      teacherId: objectIdStringSchema.optional(),
      roomId: objectIdStringSchema.nullable().optional(),
      room: z.string().trim().max(100).nullable().optional(),
      day: dayOfWeekSchema.optional(),
      startTime: timeStringSchema.optional(),
      endTime: timeStringSchema.optional(),
    })
    .strict()
    .refine((data) => Object.keys(data).length > 0, {
      message: "Minimal satu field harus diubah.",
    }),
});

export const deleteScheduleSchema = z.object({
  params: idParams,
  query: z.object({}).strict(),
});

export type ListSchedulesQuery = z.infer<typeof listSchedulesSchema>["query"];
export type CreateScheduleInput = z.infer<typeof createScheduleSchema>["body"];
export type BulkCreateSchedulesInput = z.infer<typeof bulkCreateSchedulesSchema>["body"];
export type UpdateScheduleInput = z.infer<typeof updateScheduleSchema>["body"];
