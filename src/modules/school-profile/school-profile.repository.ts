import { Db, WithId } from "mongodb";
import { SchoolProfileDoc, getTenantCollections } from "../../database/collections";

export async function findSchoolProfile(
  db: Db
): Promise<WithId<SchoolProfileDoc> | null> {
  const { schoolProfile } = getTenantCollections(db);
  return schoolProfile.findOne({});
}

export type UpsertSchoolProfileFields = {
  [K in keyof Pick<
    SchoolProfileDoc,
    | "npsn"
    | "fotoProfile"
    | "logo_sekolah"
    | "logoPemda"
    | "logoGaruda"
    | "logoTutWuriHandayani"
    | "nomenklaturKementerian"
    | "visi"
    | "misi"
    | "kopBaris1"
    | "kopBaris2"
    | "alamatLengkap"
    | "teleponEmailKop"
  >]?: SchoolProfileDoc[K] | null;
};

export async function upsertSchoolProfile(
  db: Db,
  fields: UpsertSchoolProfileFields,
  updatedBy: string
): Promise<WithId<SchoolProfileDoc>> {
  const { schoolProfile } = getTenantCollections(db);
  const now = new Date();
  const existing = await schoolProfile.findOne({});

  const setFields: Partial<SchoolProfileDoc> = {};
  const unsetFields: Record<string, ""> = {};

  for (const [key, value] of Object.entries(fields)) {
    if (value === null) {
      unsetFields[key] = "";
    } else if (value !== undefined) {
      setFields[key] = value;
    }
  }

  if (existing) {
    const updateOps: {
      $set: Partial<SchoolProfileDoc>;
      $unset?: Record<string, "">;
    } = {
      $set: {
        ...setFields,
        updatedBy,
        updatedAt: now,
      },
    };
    if (Object.keys(unsetFields).length > 0) {
      updateOps.$unset = unsetFields;
    }

    const updated = await schoolProfile.findOneAndUpdate(
      { _id: existing._id },
      updateOps,
      { returnDocument: "after" }
    );
    if (!updated) {
      throw new Error("Gagal memperbarui school_profile.");
    }
    return updated;
  }

  const doc: Omit<SchoolProfileDoc, "_id"> = {
    ...setFields,
    updatedBy,
    createdAt: now,
    updatedAt: now,
  };
  const result = await schoolProfile.insertOne(doc);
  return { _id: result.insertedId, ...doc };
}
