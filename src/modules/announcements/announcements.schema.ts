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

export const userRoleSchema = z.enum(["admin", "principal", "teacher", "student"]);

export const listAnnouncementsSchema = z.object({
  params: tenantParams,
  query: z
    .object({
      page: z.coerce.number().int().min(1).default(1),
      limit: z.coerce.number().int().min(1).max(100).default(20),
      targetRole: userRoleSchema.optional(),
      classId: objectIdStringSchema.optional(),
      search: z.string().trim().max(100).optional(),
    })
    .strict(),
});

export const getAnnouncementTargetsSchema = z.object({
  params: tenantParams,
  query: z.object({}).strict(),
});

export const createAnnouncementSchema = z.object({
  params: tenantParams,
  query: z.object({}).strict(),
  body: z
    .object({
      title: z.string().trim().min(1, "Judul wajib diisi.").max(200),
      content: z.string().trim().min(1, "Isi pengumuman wajib diisi.").max(5000),
      targetRoles: z.array(userRoleSchema).min(1).max(4).optional(),
      targetClassIds: z.array(objectIdStringSchema).max(100).optional(),
      publishedAt: z.string().datetime({ offset: true }).optional(),
    })
    .strict(),
});

export const updateAnnouncementSchema = z.object({
  params: idParams,
  query: z.object({}).strict(),
  body: z
    .object({
      title: z.string().trim().min(1).max(200).optional(),
      content: z.string().trim().min(1).max(5000).optional(),
      targetRoles: z.array(userRoleSchema).min(1).max(4).optional(),
      targetClassIds: z.array(objectIdStringSchema).max(100).nullable().optional(),
      publishedAt: z.string().datetime({ offset: true }).optional(),
    })
    .strict()
    .refine((data) => Object.keys(data).length > 0, {
      message: "Minimal satu field harus diubah.",
    }),
});

export const getAnnouncementByIdSchema = z.object({
  params: idParams,
  query: z.object({}).strict(),
});

export const announcementActionSchema = z.object({
  params: idParams,
  query: z.object({}).strict(),
});

export const notifyAnnouncementSchema = z.object({
  params: idParams,
  query: z.object({}).strict(),
  body: z
    .object({
      channels: z
        .array(z.enum(["in_app", "wa", "email"]))
        .min(1)
        .default(["in_app"]),
    })
    .strict()
    .optional(),
});

export const deleteAnnouncementSchema = z.object({
  params: idParams,
  query: z.object({}).strict(),
});

export type ListAnnouncementsQuery = z.infer<typeof listAnnouncementsSchema>["query"];
export type CreateAnnouncementInput = z.infer<typeof createAnnouncementSchema>["body"];
export type UpdateAnnouncementInput = z.infer<typeof updateAnnouncementSchema>["body"];
export type NotifyAnnouncementInput = z.infer<typeof notifyAnnouncementSchema>["body"];
