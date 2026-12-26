import { z } from "zod";

const tenantParams = z.object({
  schoolSlug: z.string().min(1, "schoolSlug wajib diisi."),
});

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

export const dashboardSummarySchema = z.object({
  params: tenantParams,
  query: z
    .object({
      date: dateStringSchema.optional(),
    })
    .strict(),
});

export type DashboardSummaryQuery = z.infer<typeof dashboardSummarySchema>["query"];
