import { z } from "zod";

const tenantParams = z.object({
  schoolSlug: z.string().min(1, "schoolSlug wajib diisi."),
});

const idParams = z.object({
  schoolSlug: z.string().min(1, "schoolSlug wajib diisi."),
  id: z.string().min(1, "id wajib diisi."),
});

export const listInvoicesSchema = z.object({
  params: tenantParams,
  query: z
    .object({
      page: z.coerce.number().int().min(1).default(1),
      limit: z.coerce.number().int().min(1).max(100).default(20),
      search: z.string().trim().max(100).optional(),
      status: z.string().trim().max(50).optional(),
    })
    .strict(),
});

export const getInvoiceSchema = z.object({
  params: idParams,
  query: z.object({}).strict(),
});

export type ListInvoicesQuery = z.infer<typeof listInvoicesSchema>["query"];
