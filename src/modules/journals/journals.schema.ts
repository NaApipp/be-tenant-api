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

const dateStringSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal wajib YYYY-MM-DD.")
  .refine((val) => {
    const [y, m, d] = val.split("-").map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d));
    return (
      dt.getUTCFullYear() === y &&
      dt.getUTCMonth() === m - 1 &&
      dt.getUTCDate() === d
    );
  }, "Tanggal kalender tidak valid.");

export const listJournalsSchema = z.object({
  params: tenantParams,
  query: z
    .object({
      page: z.coerce.number().int().min(1).default(1),
      limit: z.coerce.number().int().min(1).max(100).default(20),
      teacherId: objectIdStringSchema.optional(),
      scheduleId: objectIdStringSchema.optional(),
      date: dateStringSchema.optional(),
      startDate: dateStringSchema.optional(),
      endDate: dateStringSchema.optional(),
      search: z.string().trim().max(100).optional(),
    })
    .strict(),
});

export const createJournalSchema = z.object({
  params: tenantParams,
  query: z.object({}).strict(),
  body: z
    .object({
      scheduleId: objectIdStringSchema,
      date: dateStringSchema,
      topic: z.string().trim().min(1, "Topik pembelajaran wajib diisi.").max(200),
      notes: z.string().trim().max(2000).optional(),
    })
    .strict(),
});

export const updateJournalSchema = z.object({
  params: idParams,
  query: z.object({}).strict(),
  body: z
    .object({
      topic: z.string().trim().min(1).max(200).optional(),
      notes: z.string().trim().max(2000).nullable().optional(),
    })
    .strict()
    .refine((data) => Object.keys(data).length > 0, {
      message: "Minimal satu field harus diubah.",
    }),
});

export const deleteJournalSchema = z.object({
  params: idParams,
  query: z.object({}).strict(),
});

export type ListJournalsQuery = z.infer<typeof listJournalsSchema>["query"];
export type CreateJournalInput = z.infer<typeof createJournalSchema>["body"];
export type UpdateJournalInput = z.infer<typeof updateJournalSchema>["body"];
