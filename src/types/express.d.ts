import { Db } from "mongodb";
import { SchoolDoc } from "../database/collections";
import { AccessTokenPayload } from "../utils/token";

declare global {
  namespace Express {
    interface Locals {
      school?: SchoolDoc;
      db?: Db;
      user?: AccessTokenPayload;
      validatedQuery?: Record<string, unknown>;
      validatedParams?: Record<string, unknown>;
    }
  }
}

export {};
