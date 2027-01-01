import { Db, ObjectId } from "mongodb";
import { SchoolDoc } from "../../database/collections";
import { toIdString } from "../../utils/objectId";
import { resolveSchoolIdentity } from "../school-profile/school-profile.constants";
import { findSchoolProfile } from "../school-profile/school-profile.repository";
import {
  PublicScheduleFilter,
  findPublicClassesByIds,
  findPublicSubjectsByIds,
  findPublicTeachersByIds,
  getActiveAcademicYear,
  listPublicSchedules,
} from "./public.repository";
import { PublicScheduleQuery } from "./public.schema";

export async function getPublicSchedule(db: Db, query: PublicScheduleQuery) {
  const filter: PublicScheduleFilter = {};
  if (query.classId) filter.classId = new ObjectId(query.classId);
  if (query.day) filter.day = query.day;

  if (query.academicYearId) {
    filter.academicYearId = new ObjectId(query.academicYearId);
    if (query.semester) filter.semester = query.semester;
  } else {
    const activeYear = await getActiveAcademicYear(db);
    if (activeYear) {
      filter.academicYearId = activeYear._id;
      filter.semester = query.semester ?? activeYear.activeSemester;
    } else if (query.semester) {
      filter.semester = query.semester;
    }
  }

  const { items, total } = await listPublicSchedules(db, filter, {
    page: query.page,
    limit: query.limit,
  });

  const classIdMap = new Map<string, ObjectId>();
  const subjectIdMap = new Map<string, ObjectId>();
  const teacherIdMap = new Map<string, ObjectId>();

  for (const s of items) {
    classIdMap.set(s.classId.toHexString(), s.classId);
    subjectIdMap.set(s.subjectId.toHexString(), s.subjectId);
    teacherIdMap.set(s.teacherId.toHexString(), s.teacherId);
  }

  const [classes, subjects, teachers] = await Promise.all([
    findPublicClassesByIds(db, Array.from(classIdMap.values())),
    findPublicSubjectsByIds(db, Array.from(subjectIdMap.values())),
    findPublicTeachersByIds(db, Array.from(teacherIdMap.values())),
  ]);

  const classMap = new Map(classes.map((c) => [c._id.toHexString(), c]));
  const subjectMap = new Map(subjects.map((s) => [s._id.toHexString(), s]));
  const teacherMap = new Map(teachers.map((t) => [t._id.toHexString(), t]));

  return {
    items: items.map((s) => {
      const cls = classMap.get(s.classId.toHexString());
      const subj = subjectMap.get(s.subjectId.toHexString());
      const tch = teacherMap.get(s.teacherId.toHexString());

      return {
        semester: s.semester,
        day: s.day,
        startTime: s.startTime,
        endTime: s.endTime,
        class: cls
          ? {
              name: cls.name,
              grade: cls.grade,
              major: cls.major ?? null,
            }
          : null,
        subject: subj
          ? {
              code: subj.code,
              name: subj.name,
            }
          : null,
        teacher: tch
          ? {
              name: tch.name,
            }
          : null,
        roomId: s.roomId ? s.roomId.toHexString() : null,
        room: s.room ?? null,
      };
    }),
    meta: {
      page: query.page,
      limit: query.limit,
      total,
    },
  };
}

export async function getPublicSchoolProfile(db: Db, school?: SchoolDoc) {
  const profile = await findSchoolProfile(db);
  const identity = resolveSchoolIdentity(profile);

  return {
    schoolId: school?._id ? toIdString(school._id) : null,
    schoolName: school?.name ?? null,
    npsn: identity.npsn,
    fotoProfile: profile?.fotoProfile ?? null,
    logo_sekolah: profile?.logo_sekolah ?? null,
    logoPemda: profile?.logoPemda ?? null,
    logoGaruda: identity.logoGaruda,
    logoTutWuriHandayani: identity.logoTutWuriHandayani,
    nomenklaturKementerian: identity.nomenklaturKementerian,
    visi: profile?.visi ?? null,
    misi: profile?.misi ?? null,
    kopBaris1: profile?.kopBaris1 ?? null,
    kopBaris2: profile?.kopBaris2 ?? null,
    alamatLengkap: profile?.alamatLengkap ?? null,
    teleponEmailKop: profile?.teleponEmailKop ?? null,
  };
}
