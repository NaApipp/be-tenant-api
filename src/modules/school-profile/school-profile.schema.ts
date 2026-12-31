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
      npsn: z
        .string()
        .trim()
        .regex(/^\d{8}$/, "NPSN harus berupa tepat 8 digit angka.")
        .optional(),
      visi: z.string().trim().max(5000).optional(),
      misi: z
        .union([
          z.string().trim().max(5000),
          z.array(z.string().trim().min(1).max(1000)).max(50),
        ])
        .optional(),
      kopBaris1: z.string().trim().max(200).optional(),
      kopBaris2: z.string().trim().max(200).optional(),
      alamatLengkap: z.string().trim().max(500).optional(),
      teleponEmailKop: z.string().trim().max(200).optional(),
      logoGaruda: z.string().trim().max(5_000_000).nullable().optional(),
      logoTutWuriHandayani: z.string().trim().max(5_000_000).nullable().optional(),
      nomenklaturKementerian: z.string().trim().max(300).nullable().optional(),
    })
    .strict()
    .refine(
      (data) =>
        data.npsn !== undefined ||
        data.visi !== undefined ||
        data.misi !== undefined ||
        data.kopBaris1 !== undefined ||
        data.kopBaris2 !== undefined ||
        data.alamatLengkap !== undefined ||
        data.teleponEmailKop !== undefined ||
        data.logoGaruda !== undefined ||
        data.logoTutWuriHandayani !== undefined ||
        data.nomenklaturKementerian !== undefined,
      {
        message: "Minimal satu field profil/identitas sekolah harus diisi.",
      }
    ),
});

export type UpdateSchoolProfileInput = z.infer<typeof updateSchoolProfileSchema>["body"];
