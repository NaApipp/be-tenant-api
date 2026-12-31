import { ObjectId } from "mongodb";
import { AppError } from "./errors";

export function parseObjectId(value: string, fieldName = "id"): ObjectId {
  if (!ObjectId.isValid(value)) {
    throw new AppError(400, "INVALID_OBJECT_ID", `${fieldName} tidak valid.`);
  }
  return new ObjectId(value);
}

/** Mengonversi ObjectId atau string ID menjadi string secara aman. */
export function toIdString(value: ObjectId | string): string {
  if (typeof value === "string") {
    return value;
  }
  if (value && typeof value.toHexString === "function") {
    return value.toHexString();
  }
  return String(value);
}
