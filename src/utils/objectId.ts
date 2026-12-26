import { ObjectId } from "mongodb";
import { AppError } from "./errors";

export function parseObjectId(value: string, fieldName = "id"): ObjectId {
  if (!ObjectId.isValid(value)) {
    throw new AppError(400, "INVALID_OBJECT_ID", `${fieldName} tidak valid.`);
  }
  return new ObjectId(value);
}
