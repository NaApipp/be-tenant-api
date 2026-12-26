import { Db } from "mongodb";
import {
  countJournalsByDate,
  getActiveAcademicYear,
  getAttendanceBreakdownByDate,
  getAverageGrade,
  getEntityCounts,
  getRecentAnnouncements,
} from "./principal.repository";
import { DashboardSummaryQuery } from "./principal.schema";

function getTodayJakarta(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

export async function getDashboardSummary(db: Db, query: DashboardSummaryQuery) {
  const targetDate = query.date ?? getTodayJakarta();
  const activeYear = await getActiveAcademicYear(db);

  const [counts, attendanceBreakdown, journalsToday, averageGrade, recentAnnouncements] =
    await Promise.all([
      getEntityCounts(db),
      getAttendanceBreakdownByDate(db, targetDate),
      countJournalsByDate(db, targetDate),
      getAverageGrade(
        db,
        activeYear
          ? {
              academicYearId: activeYear._id,
              semester: activeYear.activeSemester,
            }
          : undefined
      ),
      getRecentAnnouncements(db, 5),
    ]);

  const totalAttendance =
    attendanceBreakdown.hadir +
    attendanceBreakdown.izin +
    attendanceBreakdown.sakit +
    attendanceBreakdown.alpa;

  return {
    timezone: "Asia/Jakarta",
    date: targetDate,
    activeAcademicYear: activeYear
      ? {
          id: activeYear._id.toHexString(),
          year: activeYear.year,
          activeSemester: activeYear.activeSemester,
        }
      : null,
    counts,
    attendanceToday: {
      date: targetDate,
      ...attendanceBreakdown,
      total: totalAttendance,
    },
    journalsToday,
    averageGrade,
    recentAnnouncements: recentAnnouncements.map((doc) => ({
      id: doc._id.toHexString(),
      title: doc.title,
      targetRoles: doc.targetRoles,
      publishedAt: doc.publishedAt,
    })),
  };
}
