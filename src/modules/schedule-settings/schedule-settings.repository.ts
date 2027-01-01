import { Db, ObjectId, WithId } from "mongodb";
import {
  DayOfWeek,
  ScheduleSettingsDoc,
  ScheduleSlotConfig,
  getTenantCollections,
} from "../../database/collections";

export async function findScheduleSettings(
  db: Db
): Promise<WithId<ScheduleSettingsDoc> | null> {
  const { scheduleSettings } = getTenantCollections(db);
  return scheduleSettings.findOne({});
}

export async function upsertScheduleSettings(
  db: Db,
  data: { activeDays: DayOfWeek[]; slots: ScheduleSlotConfig[]; updatedBy: ObjectId }
): Promise<WithId<ScheduleSettingsDoc>> {
  const { scheduleSettings } = getTenantCollections(db);
  const now = new Date();
  const existing = await scheduleSettings.findOne({});

  if (existing) {
    const updated = await scheduleSettings.findOneAndUpdate(
      { _id: existing._id },
      {
        $set: {
          activeDays: data.activeDays,
          slots: data.slots,
          updatedBy: data.updatedBy,
          updatedAt: now,
        },
      },
      { returnDocument: "after" }
    );
    if (!updated) {
      throw new Error("Gagal memperbarui schedule_settings.");
    }
    return updated;
  }

  const doc: Omit<ScheduleSettingsDoc, "_id"> = {
    activeDays: data.activeDays,
    slots: data.slots,
    updatedBy: data.updatedBy,
    createdAt: now,
    updatedAt: now,
  };
  const result = await scheduleSettings.insertOne(doc);
  return { _id: result.insertedId, ...doc };
}
