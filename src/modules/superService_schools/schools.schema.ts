import { z } from "zod";

export const listSuperServiceSchoolsSchema = z.object({
  params: z.object({}).strict(),
  query: z
    .object({
      page: z.coerce.number().int().min(1).default(1),
      limit: z.coerce.number().int().min(1).max(100).default(50),
      search: z.string().trim().max(100).optional(),
      status: z.string().trim().min(1).max(50).optional().default("paid"),
    })
    .strict(),
});

export type ListSuperServiceSchoolsQuery = z.infer<
  typeof listSuperServiceSchoolsSchema
>["query"];
