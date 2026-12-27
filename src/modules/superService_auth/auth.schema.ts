import { z } from "zod";

export const loginSchema = z
  .object({
    username: z.string().trim().min(1, "Username tidak boleh kosong.").optional(),
    email: z.string().trim().email("Format email tidak valid.").optional(),
    password: z.string().min(1, "Password wajib diisi."),
  })
  .refine((data) => Boolean(data.username || data.email), {
    message: "Username atau email wajib diisi.",
  });

export const changePasswordSchema = z.object({
  oldPassword: z.string().min(1, "Password lama wajib diisi."),
  newPassword: z
    .string()
    .min(6, "Password baru minimal 6 karakter.")
    .max(100, "Password baru maksimal 100 karakter."),
});
