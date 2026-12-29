import { z } from "zod";

const tenantParams = z.object({
  schoolSlug: z.string().min(1, "schoolSlug wajib diisi."),
});

export const schoolProfileParamsSchema = z.object({
  params: tenantParams,
  query: z.object({}).strict(),
});

export const updateSchoolProfileSchema = z.object({
  params: tenantParams,
  query: z.object({}).strict(),
  body: z
    .object({
      visi: z.string().trim().max(5000).optional(),
      misi: z
        .union([
          z.string().trim().max(5000),
          z.array(z.string().trim().min(1).max(1000)).max(50),
        ])
        .optional(),
    })
    .strict()
    .refine((data) => data.visi !== undefined || data.misi !== undefined, {
      message: "Minimal satu field (visi atau misi) harus diisi.",
    }),
});

export type UpdateSchoolProfileInput = z.infer<typeof updateSchoolProfileSchema>["body"];
