import jwt from "jsonwebtoken";
import { env } from "../config/env";
import { UserRole } from "../database/collections";

export interface AccessTokenPayload {
  sub: string; // userId (ObjectId hex)
  schoolId: string; // school _id (ObjectId hex)
  role: UserRole;
  identifier: string;
}

export function signAccessToken(payload: AccessTokenPayload): string {
  if (!env.jwtSecret) {
    throw new Error("Environment variable JWT_SECRET belum diset.");
  }

  return jwt.sign(payload, env.jwtSecret, {
    expiresIn: env.accessTokenTtl as jwt.SignOptions["expiresIn"],
  });
}

export function verifyAccessToken(token: string): AccessTokenPayload {
  if (!env.jwtSecret) {
    throw new Error("Environment variable JWT_SECRET belum diset.");
  }

  const decoded = jwt.verify(token, env.jwtSecret);
  if (typeof decoded === "string" || decoded === null) {
    throw new Error("Payload token tidak valid.");
  }

  const { sub, schoolId, role, identifier } = decoded as Record<string, unknown>;
  if (
    typeof sub !== "string" ||
    typeof schoolId !== "string" ||
    typeof role !== "string" ||
    typeof identifier !== "string"
  ) {
    throw new Error("Payload token tidak lengkap.");
  }

  return {
    sub,
    schoolId,
    role: role as UserRole,
    identifier,
  };
}
