import { z } from "zod";

const tenantParams = z.object({
  schoolSlug: z.string().min(1, "schoolSlug wajib diisi."),
});

export const studentPortalSchema = z.object({
  params: tenantParams,
  query: z.object({}).strict(),
});
