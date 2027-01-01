import { Db } from "mongodb";
import { DayOfWeek, ScheduleSettingsDoc } from "../../database/collections";
import { AppError } from "../../utils/errors";
import { parseObjectId } from "../../utils/objectId";
import {
  findScheduleSettings,
  upsertScheduleSettings,
} from "./schedule-settings.repository";
import { UpsertScheduleSettingsInput } from "./schedule-settings.schema";

export const DEFAULT_ACTIVE_DAYS: DayOfWeek[] = [
  "senin",
  "selasa",
  "rabu",
  "kamis",
  "jumat",
  "sabtu",
];

function formatSettings(doc: ScheduleSettingsDoc | null) {
  if (!doc) {
    return {
      activeDays: DEFAULT_ACTIVE_DAYS,
      slots: [],
      isDefault: true,
      updatedAt: null,
    };
  }

  return {
    activeDays: doc.activeDays,
    slots: doc.slots,
    isDefault: false,
    updatedAt: doc.updatedAt ?? null,
  };
}

export async function getScheduleSettings(db: Db) {
  const doc = await findScheduleSettings(db);
  return formatSettings(doc);
}

export async function saveScheduleSettings(
  db: Db,
  actorUserId: string,
  input: UpsertScheduleSettingsInput
) {
  const sortedSlots = [...input.slots].sort((a, b) =>
    a.startTime.localeCompare(b.startTime)
  );

  for (let i = 1; i < sortedSlots.length; i += 1) {
    const prev = sortedSlots[i - 1];
    const curr = sortedSlots[i];
    if (curr.startTime < prev.endTime) {
      throw new AppError(
        400,
        "SLOT_OVERLAP",
        `Slot "${curr.label}" (${curr.startTime}-${curr.endTime}) bertumpuk dengan "${prev.label}" (${prev.startTime}-${prev.endTime}).`
      );
    }
  }

  const updated = await upsertScheduleSettings(db, {
    activeDays: input.activeDays,
    slots: sortedSlots,
    updatedBy: parseObjectId(actorUserId, "userId"),
  });

  return formatSettings(updated);
}
