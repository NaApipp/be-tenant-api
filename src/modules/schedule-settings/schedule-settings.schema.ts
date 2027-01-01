import { z } from "zod";

const tenantParams = z.object({
  schoolSlug: z.string().min(1, "schoolSlug wajib diisi."),
});

const dayOfWeekSchema = z.enum([
  "senin",
  "selasa",
  "rabu",
  "kamis",
  "jumat",
  "sabtu",
]);

const timeFormatSchema = z
  .string()
  .regex(/^([01]\d|2[0-3]):([0-5]\d)$/, "Format jam harus HH:mm.");

const slotSchema = z
  .object({
    label: z.string().trim().min(1, "Label slot wajib diisi.").max(100),
    startTime: timeFormatSchema,
    endTime: timeFormatSchema,
    isBreak: z.boolean().default(false),
  })
  .strict()
  .refine((val) => val.startTime < val.endTime, {
    message: "startTime harus lebih awal dari endTime.",
    path: ["endTime"],
  });

export const getScheduleSettingsSchema = z.object({
  params: tenantParams,
});

export const upsertScheduleSettingsSchema = z.object({
  params: tenantParams,
  body: z
    .object({
      activeDays: z
        .array(dayOfWeekSchema)
        .min(1, "Minimal 1 hari aktif harus dipilih.")
        .refine((days) => new Set(days).size === days.length, {
          message: "activeDays tidak boleh mengandung duplikat.",
        }),
      slots: z.array(slotSchema),
    })
    .strict(),
});

export type UpsertScheduleSettingsInput = z.infer<
  typeof upsertScheduleSettingsSchema
>["body"];
