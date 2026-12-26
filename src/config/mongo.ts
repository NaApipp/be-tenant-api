import { Db, MongoClient } from "mongodb";
import { env } from "./env";

let clientPromise: Promise<MongoClient> | null = null;

function getClientPromise(): Promise<MongoClient> {
  if (!env.mongodbUri) {
    throw new Error("Environment variable MONGODB_URI belum diset.");
  }

  if (clientPromise) {
    return clientPromise;
  }

  if (env.nodeEnv === "development") {
    const globalWithMongo = global as typeof globalThis & {
      _simsTenantMongoClientPromise?: Promise<MongoClient>;
    };

    if (!globalWithMongo._simsTenantMongoClientPromise) {
      const client = new MongoClient(env.mongodbUri);
      globalWithMongo._simsTenantMongoClientPromise = client.connect();
    }
    clientPromise = globalWithMongo._simsTenantMongoClientPromise;
  } else {
    const client = new MongoClient(env.mongodbUri);
    clientPromise = client.connect();
  }

  return clientPromise;
}

export async function getMongoClient(): Promise<MongoClient> {
  return getClientPromise();
}

export async function getAdminDb(): Promise<Db> {
  if (!env.adminDbName) {
    throw new Error("Environment variable DB_DASHBOARD_ADMIN belum diset.");
  }
  const client = await getMongoClient();
  return client.db(env.adminDbName);
}

export async function getTenantDb(schoolId: string, dbName?: string): Promise<Db> {
  const client = await getMongoClient();
  if (dbName && typeof dbName === "string" && /^[a-zA-Z0-9_-]+$/.test(dbName)) {
    return client.db(dbName);
  }
  if (!/^[a-fA-F0-9]{24}$/.test(schoolId)) {
    throw new Error("schoolId tidak valid untuk nama database tenant.");
  }
  return client.db(`sims_${schoolId}`);
}
