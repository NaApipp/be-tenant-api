import { z } from "zod";

const tenantParams = z.object({
  schoolSlug: z.string().min(1, "schoolSlug wajib diisi."),
});

const idParams = z.object({
  schoolSlug: z.string().min(1, "schoolSlug wajib diisi."),
  id: z.string().min(1, "id wajib diisi."),
});

export const roomTypeSchema = z.enum([
  "kelas",
  "lab",
  "lapangan",
  "aula",
  "lainnya",
]);

export const listRoomsSchema = z.object({
  params: tenantParams,
  query: z
    .object({
      page: z.coerce.number().int().min(1).default(1),
      limit: z.coerce.number().int().min(1).max(100).default(20),
      type: roomTypeSchema.optional(),
      isActive: z
        .enum(["true", "false"])
        .transform((v) => v === "true")
        .optional(),
      search: z.string().trim().max(100).optional(),
    })
    .strict(),
});

export const createRoomSchema = z.object({
  params: tenantParams,
  query: z.object({}).strict(),
  body: z
    .object({
      name: z.string().trim().min(1, "Nama ruang wajib diisi.").max(100),
      code: z.string().trim().max(30).optional(),
      capacity: z.coerce.number().int().min(1).max(5000).optional(),
      type: roomTypeSchema.default("kelas"),
      isActive: z.boolean().default(true),
    })
    .strict(),
});

export const updateRoomSchema = z.object({
  params: idParams,
  query: z.object({}).strict(),
  body: z
    .object({
      name: z.string().trim().min(1).max(100).optional(),
      code: z.string().trim().max(30).nullable().optional(),
      capacity: z.coerce.number().int().min(1).max(5000).nullable().optional(),
      type: roomTypeSchema.optional(),
      isActive: z.boolean().optional(),
    })
    .strict()
    .refine((data) => Object.keys(data).length > 0, {
      message: "Minimal satu field harus diubah.",
    }),
});

export const deleteRoomSchema = z.object({
  params: idParams,
  query: z.object({}).strict(),
});

export type ListRoomsQuery = z.infer<typeof listRoomsSchema>["query"];
export type CreateRoomInput = z.infer<typeof createRoomSchema>["body"];
export type UpdateRoomInput = z.infer<typeof updateRoomSchema>["body"];
