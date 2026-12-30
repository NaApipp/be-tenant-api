import { Db, ObjectId } from "mongodb";
import { AppError } from "../../utils/errors";
import {
  findClassById,
  findEnrollmentForStudent,
  findSchedulesForClass,
  findStudentByUserId,
  findSubjectsByIds,
  findTeachersByIds,
  getActiveAcademicYear,
  getRecentStudentAttendances,
  getStudentAnnouncements,
  getStudentAttendanceSummary,
  getStudentGrades,
} from "./student-portal.repository";

export async function getStudentPortalData(db: Db, actorUserIdHex: string) {
  const actorUserId = new ObjectId(actorUserIdHex);
  const student = await findStudentByUserId(db, actorUserId);
  if (!student) {
    throw new AppError(404, "STUDENT_NOT_FOUND", "Profil siswa untuk akun ini tidak ditemukan.");
  }

  const activeYear = await getActiveAcademicYear(db);
  const enrollment = await findEnrollmentForStudent(
    db,
    student._id,
    activeYear?._id
  );

  const [classDoc, rawSchedules, attendanceBreakdown, recentAttendances, rawGrades, announcements] =
    await Promise.all([
      enrollment ? findClassById(db, enrollment.classId) : Promise.resolve(null),
      enrollment && activeYear
        ? findSchedulesForClass(db, enrollment.classId, activeYear._id, activeYear.activeSemester)
        : Promise.resolve([]),
      getStudentAttendanceSummary(db, student._id),
      getRecentStudentAttendances(db, student._id, 10),
      getStudentGrades(
        db,
        student._id,
        activeYear
          ? { academicYearId: activeYear._id, semester: activeYear.activeSemester }
          : undefined
      ),
      getStudentAnnouncements(db, 10, enrollment?.classId),
    ]);

  const subjectIdMap = new Map<string, ObjectId>();
  const teacherIdMap = new Map<string, ObjectId>();
  for (const s of rawSchedules) {
    subjectIdMap.set(s.subjectId.toHexString(), s.subjectId);
    teacherIdMap.set(s.teacherId.toHexString(), s.teacherId);
  }
  for (const g of rawGrades) {
    subjectIdMap.set(g.subjectId.toHexString(), g.subjectId);
  }

  const [subjects, teachers] = await Promise.all([
    findSubjectsByIds(db, Array.from(subjectIdMap.values())),
    findTeachersByIds(db, Array.from(teacherIdMap.values())),
  ]);

  const subjectMap = new Map(subjects.map((s) => [s._id.toHexString(), s]));
  const teacherMap = new Map(teachers.map((t) => [t._id.toHexString(), t]));

  const totalAttendance =
    attendanceBreakdown.hadir +
    attendanceBreakdown.izin +
    attendanceBreakdown.sakit +
    attendanceBreakdown.alpa;

  return {
    profile: {
      id: student._id.toHexString(),
      nisn: student.nisn,
      name: student.name,
      gender: student.gender,
      status: student.status,
    },
    academicYear: activeYear
      ? {
          id: activeYear._id.toHexString(),
          year: activeYear.year,
          activeSemester: activeYear.activeSemester,
        }
      : null,
    class: classDoc
      ? {
          id: classDoc._id.toHexString(),
          name: classDoc.name,
          grade: classDoc.grade,
          major: classDoc.major ?? null,
        }
      : null,
    schedules: rawSchedules.map((s) => {
      const subject = subjectMap.get(s.subjectId.toHexString());
      const teacher = teacherMap.get(s.teacherId.toHexString());
      return {
        id: s._id.toHexString(),
        day: s.day,
        startTime: s.startTime,
        endTime: s.endTime,
        subject: subject ? { code: subject.code, name: subject.name } : null,
        teacher: teacher ? { name: teacher.name } : null,
      };
    }),
    attendanceSummary: {
      ...attendanceBreakdown,
      total: totalAttendance,
    },
    recentAttendances: recentAttendances.map((a) => ({
      id: a._id.toHexString(),
      date: a.date,
      status: a.status,
    })),
    grades: rawGrades.map((g) => {
      const subject = subjectMap.get(g.subjectId.toHexString());
      return {
        id: g._id.toHexString(),
        semester: g.semester,
        type: g.type,
        score: g.score,
        subject: subject ? { code: subject.code, name: subject.name } : null,
      };
    }),
    announcements: announcements.map((ann) => ({
      id: ann._id.toHexString(),
      title: ann.title,
      content: ann.content,
      publishedAt: ann.publishedAt,
    })),
  };
}
