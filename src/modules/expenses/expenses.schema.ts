import { z } from "zod";

const tenantParams = z.object({
  schoolSlug: z.string().min(1, "schoolSlug wajib diisi."),
});

const idParams = z.object({
  schoolSlug: z.string().min(1, "schoolSlug wajib diisi."),
  id: z.string().min(1, "id wajib diisi."),
});

const dateStringSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal wajib YYYY-MM-DD.");

export const expenseCategorySchema = z.enum([
  "operasional",
  "sarpras",
  "gaji_honor",
  "kegiatan",
  "lainnya",
]);

export const listExpensesSchema = z.object({
  params: tenantParams,
  query: z
    .object({
      page: z.coerce.number().int().min(1).default(1),
      limit: z.coerce.number().int().min(1).max(100).default(20),
      category: expenseCategorySchema.optional(),
      startDate: dateStringSchema.optional(),
      endDate: dateStringSchema.optional(),
      search: z.string().trim().max(100).optional(),
    })
    .strict(),
});

export const getExpenseSchema = z.object({
  params: idParams,
  query: z.object({}).strict(),
});

export const createExpenseSchema = z.object({
  params: tenantParams,
  query: z.object({}).strict(),
  body: z
    .object({
      title: z.string().trim().min(1, "Judul pengeluaran wajib diisi.").max(200),
      category: expenseCategorySchema.default("operasional"),
      amount: z.coerce.number().positive("Nominal pengeluaran harus lebih dari 0."),
      expenseDate: dateStringSchema,
      vendor: z.string().trim().max(150).nullable().optional(),
      referenceNumber: z.string().trim().max(100).nullable().optional(),
      notes: z.string().trim().max(1000).nullable().optional(),
    })
    .strict(),
});

export const updateExpenseSchema = z.object({
  params: idParams,
  query: z.object({}).strict(),
  body: z
    .object({
      title: z.string().trim().min(1).max(200).optional(),
      category: expenseCategorySchema.optional(),
      amount: z.coerce.number().positive().optional(),
      expenseDate: dateStringSchema.optional(),
      vendor: z.string().trim().max(150).nullable().optional(),
      referenceNumber: z.string().trim().max(100).nullable().optional(),
      notes: z.string().trim().max(1000).nullable().optional(),
    })
    .strict()
    .refine((data) => Object.keys(data).length > 0, {
      message: "Minimal satu field harus diubah.",
    }),
});

export const deleteExpenseSchema = z.object({
  params: idParams,
  query: z.object({}).strict(),
});

export type ListExpensesQuery = z.infer<typeof listExpensesSchema>["query"];
export type CreateExpenseInput = z.infer<typeof createExpenseSchema>["body"];
export type UpdateExpenseInput = z.infer<typeof updateExpenseSchema>["body"];
