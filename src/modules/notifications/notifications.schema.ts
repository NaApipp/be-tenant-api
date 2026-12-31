import { z } from "zod";

const tenantParams = z.object({
  schoolSlug: z.string().min(1, "schoolSlug wajib diisi."),
});

const idParams = z.object({
  schoolSlug: z.string().min(1, "schoolSlug wajib diisi."),
  id: z.string().min(1, "id wajib diisi."),
});

export const listNotificationsSchema = z.object({
  params: tenantParams,
  query: z
    .object({
      page: z.coerce.number().int().min(1).default(1),
      limit: z.coerce.number().int().min(1).max(100).default(20),
      unreadOnly: z
        .enum(["true", "false"])
        .transform((v) => v === "true")
        .optional(),
    })
    .strict(),
});

export const notificationParamsSchema = z.object({
  params: tenantParams,
  query: z.object({}).strict(),
});

export const markNotificationReadSchema = z.object({
  params: idParams,
  query: z.object({}).strict(),
});

export type ListNotificationsQuery = z.infer<typeof listNotificationsSchema>["query"];
