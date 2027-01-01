import { z } from "zod";

const tenantParams = z.object({
  schoolSlug: z.string().min(1, "schoolSlug wajib diisi."),
});

const idParams = z.object({
  schoolSlug: z.string().min(1, "schoolSlug wajib diisi."),
  id: z.string().min(1, "id wajib diisi."),
});

const roleSchema = z.enum(["admin", "principal", "teacher", "student"]);
const statusSchema = z.enum(["active", "inactive"]);
const objectIdStringSchema = z
  .string()
  .regex(/^[a-fA-F0-9]{24}$/, "Format ObjectId tidak valid.");
const dobPasswordSchema = z
  .string()
  .regex(/^\d{6}$/, "Password wajib berformat tanggal lahir ddmmyy (6 digit angka).");

export const listAccountsSchema = z.object({
  params: tenantParams,
  query: z
    .object({
      page: z.coerce.number().int().min(1).default(1),
      limit: z.coerce.number().int().min(1).max(100).default(20),
      search: z.string().trim().max(100).optional(),
      role: roleSchema.optional(),
      status: statusSchema.optional(),
    })
    .strict(),
});

export const updateAccountSchema = z.object({
  params: idParams,
  query: z.object({}).strict(),
  body: z
    .object({
      name: z.string().trim().min(1, "Nama tidak boleh kosong.").max(150).optional(),
      status: statusSchema.optional(),
      role: roleSchema.optional(),
      email: z
        .string()
        .trim()
        .email("Format email tidak valid.")
        .max(150)
        .transform((v) => v.toLowerCase())
        .nullable()
        .optional(),
      password: dobPasswordSchema.optional(),
      mustSetPassword: z.boolean().optional(),
    })
    .strict()
    .refine((data) => Object.keys(data).length > 0, {
      message: "Minimal satu field harus diubah.",
    }),
});

export const bulkAccountsSchema = z.object({
  params: tenantParams,
  query: z.object({}).strict(),
  body: z
    .object({
      ids: z.array(objectIdStringSchema).min(1, "Minimal satu id wajib diisi.").max(100),
      action: z.enum(["activate", "deactivate", "revoke_tokens"]),
    })
    .strict(),
});

export const resetPasswordSchema = z.object({
  params: idParams,
  query: z.object({}).strict(),
  body: z
    .object({
      newPassword: dobPasswordSchema.optional(),
      mustSetPassword: z.boolean().optional(),
    })
    .strict()
    .optional()
    .default({}),
});

export const createTuAdminSchema = z.object({
  params: tenantParams,
  query: z.object({}).strict(),
  body: z
    .object({
      identifier: z.string().trim().min(3, "Identifier minimal 3 karakter.").max(100),
      name: z.string().trim().min(1, "Nama wajib diisi.").max(150),
      email: z
        .string()
        .trim()
        .email("Format email tidak valid.")
        .max(150)
        .transform((v) => v.toLowerCase())
        .optional(),
      password: dobPasswordSchema,
      mustSetPassword: z.boolean().optional().default(true),
    })
    .strict(),
});

export const deleteAccountSchema = z.object({
  params: idParams,
  query: z.object({}).strict(),
});

export type ListAccountsQuery = z.infer<typeof listAccountsSchema>["query"];
export type UpdateAccountInput = z.infer<typeof updateAccountSchema>["body"];
export type BulkAccountsInput = z.infer<typeof bulkAccountsSchema>["body"];
export type ResetAccountPasswordInput = z.infer<typeof resetPasswordSchema>["body"];
export type CreateTuAdminInput = z.infer<typeof createTuAdminSchema>["body"];
