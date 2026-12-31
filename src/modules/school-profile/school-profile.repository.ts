import { Db, WithId } from "mongodb";
import { SchoolProfileDoc, getTenantCollections } from "../../database/collections";

export async function findSchoolProfile(
  db: Db
): Promise<WithId<SchoolProfileDoc> | null> {
  const { schoolProfile } = getTenantCollections(db);
  return schoolProfile.findOne({});
}

export async function upsertSchoolProfile(
  db: Db,
  fields: Partial<
    Pick<
      SchoolProfileDoc,
      | "fotoProfile"
      | "logo_sekolah"
      | "logoPemda"
      | "visi"
      | "misi"
      | "kopBaris1"
      | "kopBaris2"
      | "alamatLengkap"
      | "teleponEmailKop"
    >
  >,
  updatedBy: string
): Promise<WithId<SchoolProfileDoc>> {
  const { schoolProfile } = getTenantCollections(db);
  const now = new Date();
  const existing = await schoolProfile.findOne({});

  if (existing) {
    const updated = await schoolProfile.findOneAndUpdate(
      { _id: existing._id },
      {
        $set: {
          ...fields,
          updatedBy,
          updatedAt: now,
        },
      },
      { returnDocument: "after" }
    );
    if (!updated) {
      throw new Error("Gagal memperbarui school_profile.");
    }
    return updated;
  }

  const doc: Omit<SchoolProfileDoc, "_id"> = {
    ...fields,
    updatedBy,
    createdAt: now,
    updatedAt: now,
  };
  const result = await schoolProfile.insertOne(doc);
  return { _id: result.insertedId, ...doc };
}
