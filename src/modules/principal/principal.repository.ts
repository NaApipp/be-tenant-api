import { Db, ObjectId, WithId } from "mongodb";
import {
  AcademicYearDoc,
  AnnouncementDoc,
  AttendanceStatus,
  Semester,
  getTenantCollections,
} from "../../database/collections";

export async function getActiveAcademicYear(
  db: Db
): Promise<WithId<AcademicYearDoc> | null> {
  const { academicYears } = getTenantCollections(db);
  return academicYears.findOne({ isActive: true });
}

export async function getEntityCounts(db: Db) {
  const c = getTenantCollections(db);
  const [
    totalStudents,
    activeStudents,
    totalTeachers,
    totalClasses,
    totalSubjects,
    totalSchedules,
    totalAnnouncements,
  ] = await Promise.all([
    c.students.countDocuments({}),
    c.students.countDocuments({ status: "active" }),
    c.teachers.countDocuments({}),
    c.classes.countDocuments({}),
    c.subjects.countDocuments({}),
    c.schedules.countDocuments({}),
    c.announcements.countDocuments({}),
  ]);

  return {
    totalStudents,
    activeStudents,
    totalTeachers,
    totalClasses,
    totalSubjects,
    totalSchedules,
    totalAnnouncements,
  };
}

export async function getAttendanceBreakdownByDate(
  db: Db,
  date: string
): Promise<Record<AttendanceStatus, number>> {
  const { attendances } = getTenantCollections(db);
  const rows = await attendances
    .aggregate<{ _id: AttendanceStatus; count: number }>([
      { $match: { date } },
      { $group: { _id: "$status", count: { $sum: 1 } } },
    ])
    .toArray();

  const summary: Record<AttendanceStatus, number> = {
    hadir: 0,
    izin: 0,
    sakit: 0,
    alpa: 0,
  };

  for (const row of rows) {
    if (row._id in summary) {
      summary[row._id] = row.count;
    }
  }

  return summary;
}

export async function countJournalsByDate(db: Db, date: string): Promise<number> {
  const { journals } = getTenantCollections(db);
  return journals.countDocuments({ date });
}

export async function getAverageGrade(
  db: Db,
  term?: { academicYearId: ObjectId; semester: Semester }
): Promise<number | null> {
  const { grades } = getTenantCollections(db);
  const match = term
    ? { academicYearId: term.academicYearId, semester: term.semester }
    : {};

  const rows = await grades
    .aggregate<{ _id: null; avgScore: number }>([
      { $match: match },
      { $group: { _id: null, avgScore: { $avg: "$score" } } },
    ])
    .toArray();

  if (rows.length === 0 || typeof rows[0].avgScore !== "number") {
    return null;
  }

  return Math.round(rows[0].avgScore * 100) / 100;
}

export async function getRecentAnnouncements(
  db: Db,
  limit = 5
): Promise<WithId<AnnouncementDoc>[]> {
  const { announcements } = getTenantCollections(db);
  return announcements
    .find({})
    .sort({ publishedAt: -1, createdAt: -1 })
    .limit(limit)
    .toArray();
}
