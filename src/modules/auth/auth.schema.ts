import { z } from "zod";

const emptyStrictQuery = z.object({}).strict();
const tenantParams = z.object({
  schoolSlug: z.string().min(1, "schoolSlug wajib diisi."),
});

const dobPasswordSchema = z
  .string()
  .regex(/^\d{6}$/, "Password wajib berformat tanggal lahir ddmmyy (6 digit angka).");

const securityPinSchema = z
  .string()
  .trim()
  .min(4, "Security PIN minimal 4 karakter.")
  .max(32, "Security PIN maksimal 32 karakter.");

export const loginSchema = z.object({
  params: tenantParams,
  query: emptyStrictQuery,
  body: z
    .object({
      identifier: z.string().trim().min(1, "Identifier wajib diisi.").max(150),
      password: dobPasswordSchema,
    })
    .strict(),
});

export const refreshSchema = z.object({
  params: tenantParams,
  query: emptyStrictQuery,
  body: z
    .object({
      refreshToken: z.string().trim().min(1, "refreshToken wajib diisi."),
    })
    .strict(),
});

export const logoutSchema = z.object({
  params: tenantParams,
  query: emptyStrictQuery,
  body: z
    .object({
      refreshToken: z.string().trim().min(1, "refreshToken wajib diisi."),
    })
    .strict(),
});

export const firstLoginChangeSchema = z.object({
  params: tenantParams,
  query: emptyStrictQuery,
  body: z
    .object({
      currentPassword: dobPasswordSchema,
      newPassword: dobPasswordSchema,
    })
    .strict(),
});

export const meSchema = z.object({
  params: tenantParams,
  query: emptyStrictQuery,
});

export const setSecurityPinSchema = z.object({
  params: tenantParams,
  query: emptyStrictQuery,
  body: z
    .object({
      currentPassword: dobPasswordSchema,
      securityPin: securityPinSchema,
    })
    .strict(),
});

export const forgotPasswordSchema = z.object({
  params: tenantParams,
  query: emptyStrictQuery,
  body: z
    .object({
      identifier: z.string().trim().min(1, "Identifier wajib diisi.").max(150),
      securityPin: securityPinSchema,
      newPassword: dobPasswordSchema,
    })
    .strict(),
});

export type LoginInput = z.infer<typeof loginSchema>["body"];
export type RefreshInput = z.infer<typeof refreshSchema>["body"];
export type LogoutInput = z.infer<typeof logoutSchema>["body"];
export type FirstLoginChangeInput = z.infer<typeof firstLoginChangeSchema>["body"];
export type SetSecurityPinInput = z.infer<typeof setSecurityPinSchema>["body"];
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>["body"];
