import "dotenv/config";
import { Db, ObjectId } from "mongodb";
import { getAdminDb, getMongoClient, getTenantDb } from "../config/mongo";
import {
  DayOfWeek,
  Semester,
  getAdminCollections,
  getTenantCollections,
} from "../database/collections";
import { ensureTenantIndexes } from "../database/indexes";
import { hashPassword } from "../utils/crypto";

interface SubjectSeed {
  code: string;
  name: string;
}

interface TeacherSeed {
  nip: string;
  name: string;
  email: string;
  tanggal_lahir: string; // ddmmyy
  subjectCodes: string[];
}

interface ClassSeed {
  name: string;
  grade: string;
  major?: string;
  homeroomNip: string;
}

interface TimeSlot {
  startTime: string;
  endTime: string;
}

const REAL_SUBJECTS: SubjectSeed[] = [
  { code: "PAI", name: "Pendidikan Agama Islam dan Budi Pekerti" },
  { code: "PKN", name: "Pendidikan Pancasila dan Kewarganegaraan" },
  { code: "BIN", name: "Bahasa Indonesia" },
  { code: "MTK", name: "Matematika" },
  { code: "MTK-L", name: "Matematika Tingkat Lanjut" },
  { code: "BIG", name: "Bahasa Inggris" },
  { code: "SEJ", name: "Sejarah" },
  { code: "FIS", name: "Fisika" },
  { code: "KIM", name: "Kimia" },
  { code: "BIO", name: "Biologi" },
  { code: "EKO", name: "Ekonomi" },
  { code: "GEO", name: "Geografi" },
  { code: "SOS", name: "Sosiologi" },
  { code: "INF", name: "Informatika" },
  { code: "SBD", name: "Seni Budaya" },
  { code: "PJOK", name: "Pendidikan Jasmani, Olahraga, dan Kesehatan" },
  { code: "PKWU", name: "Prakarya dan Kewirausahaan" },
  { code: "BDR", name: "Bahasa Daerah (Bahasa Jawa)" },
];

const REAL_TEACHERS: TeacherSeed[] = [
  {
    nip: "197803122005011004",
    name: "Drs. H. Miftahul Huda, M.Pd.I.",
    email: "miftahul.huda@sekolah.sch.id",
    tanggal_lahir: "120378",
    subjectCodes: ["PAI"],
  },
  {
    nip: "198607192011012009",
    name: "Umi Kalsum, S.Ag., M.Pd.",
    email: "umi.kalsum@sekolah.sch.id",
    tanggal_lahir: "190786",
    subjectCodes: ["PAI"],
  },
  {
    nip: "198005142006041007",
    name: "Bambang Sutrisno, S.Pd., M.H.",
    email: "bambang.sutrisno@sekolah.sch.id",
    tanggal_lahir: "140580",
    subjectCodes: ["PKN"],
  },
  {
    nip: "198911032014022003",
    name: "Lestari Wulandari, S.Pd.",
    email: "lestari.wulandari@sekolah.sch.id",
    tanggal_lahir: "031189",
    subjectCodes: ["PKN", "SOS"],
  },
  {
    nip: "198208212008012011",
    name: "Dra. Sri Wahyuni, M.Pd.",
    email: "sri.wahyuni@sekolah.sch.id",
    tanggal_lahir: "210882",
    subjectCodes: ["BIN"],
  },
  {
    nip: "199104152019032012",
    name: "Nadia Putri Permatasari, S.Pd.",
    email: "nadia.permatasari@sekolah.sch.id",
    tanggal_lahir: "150491",
    subjectCodes: ["BIN", "BDR"],
  },
  {
    nip: "197912082005011008",
    name: "Agus Setiawan, S.Pd., M.Si.",
    email: "agus.setiawan@sekolah.sch.id",
    tanggal_lahir: "081279",
    subjectCodes: ["MTK", "MTK-L"],
  },
  {
    nip: "198802272014021002",
    name: "Rizky Ramadhan, M.Pd.",
    email: "rizky.ramadhan@sekolah.sch.id",
    tanggal_lahir: "270288",
    subjectCodes: ["MTK", "MTK-L"],
  },
  {
    nip: "199306102020122014",
    name: "Fitriani Handayani, S.Pd.",
    email: "fitriani.handayani@sekolah.sch.id",
    tanggal_lahir: "100693",
    subjectCodes: ["MTK"],
  },
  {
    nip: "198409172009022005",
    name: "Dian Kusumawardhani, S.S., M.Pd.",
    email: "dian.kusuma@sekolah.sch.id",
    tanggal_lahir: "170984",
    subjectCodes: ["BIG"],
  },
  {
    nip: "199201252019031006",
    name: "Fajar Nugroho, S.Pd.",
    email: "fajar.nugroho@sekolah.sch.id",
    tanggal_lahir: "250192",
    subjectCodes: ["BIG"],
  },
  {
    nip: "198106302008011009",
    name: "Hendra Wijaya, S.Pd., M.Hum.",
    email: "hendra.wijaya@sekolah.sch.id",
    tanggal_lahir: "300681",
    subjectCodes: ["SEJ"],
  },
  {
    nip: "199010122015022004",
    name: "Ratna Sari Dewi, S.Pd.",
    email: "ratna.dewi@sekolah.sch.id",
    tanggal_lahir: "121090",
    subjectCodes: ["SEJ", "GEO"],
  },
  {
    nip: "198304092009011010",
    name: "Irwan Kurniawan, S.Si., M.Pd.",
    email: "irwan.kurniawan@sekolah.sch.id",
    tanggal_lahir: "090483",
    subjectCodes: ["FIS"],
  },
  {
    nip: "199403182022032007",
    name: "Ayu Puspitasari, S.Pd.",
    email: "ayu.puspitasari@sekolah.sch.id",
    tanggal_lahir: "180394",
    subjectCodes: ["FIS", "PKWU"],
  },
  {
    nip: "198511222010012008",
    name: "Dr. Endang Sulistyowati, M.Si.",
    email: "endang.sulistyowati@sekolah.sch.id",
    tanggal_lahir: "221185",
    subjectCodes: ["KIM"],
  },
  {
    nip: "199208042019031011",
    name: "Bayu Pradana, S.Si.",
    email: "bayu.pradana@sekolah.sch.id",
    tanggal_lahir: "040892",
    subjectCodes: ["KIM", "BIO"],
  },
  {
    nip: "198705162011012013",
    name: "Kartika Wulansari, S.Pd., M.Pd.",
    email: "kartika.wulansari@sekolah.sch.id",
    tanggal_lahir: "160587",
    subjectCodes: ["BIO"],
  },
  {
    nip: "198309022009012006",
    name: "Yulianti Rahayu, S.E., M.Pd.",
    email: "yulianti.rahayu@sekolah.sch.id",
    tanggal_lahir: "020983",
    subjectCodes: ["EKO", "PKWU"],
  },
  {
    nip: "199107142018011005",
    name: "Arif Budiman, S.E.",
    email: "arif.budiman@sekolah.sch.id",
    tanggal_lahir: "140791",
    subjectCodes: ["EKO"],
  },
  {
    nip: "198601282012011003",
    name: "Teguh Santoso, S.Pd.",
    email: "teguh.santoso@sekolah.sch.id",
    tanggal_lahir: "280186",
    subjectCodes: ["GEO"],
  },
  {
    nip: "198904062015022002",
    name: "Maya Anggraini, S.Sos., M.Pd.",
    email: "maya.anggraini@sekolah.sch.id",
    tanggal_lahir: "060489",
    subjectCodes: ["SOS"],
  },
  {
    nip: "199312112020121008",
    name: "Ilham Akbar, S.Kom., M.Cs.",
    email: "ilham.akbar@sekolah.sch.id",
    tanggal_lahir: "111293",
    subjectCodes: ["INF"],
  },
  {
    nip: "199502202022031004",
    name: "Galih Pratama, S.Kom.",
    email: "galih.pratama@sekolah.sch.id",
    tanggal_lahir: "200295",
    subjectCodes: ["INF", "PKWU"],
  },
  {
    nip: "198808192014022007",
    name: "Sinta Dewi Maharani, S.Sn.",
    email: "sinta.maharani@sekolah.sch.id",
    tanggal_lahir: "190888",
    subjectCodes: ["SBD"],
  },
  {
    nip: "198703252012011006",
    name: "Dedi Kurnia, S.Pd., M.Or.",
    email: "dedi.kurnia@sekolah.sch.id",
    tanggal_lahir: "250387",
    subjectCodes: ["PJOK"],
  },
  {
    nip: "199409082020121003",
    name: "Yoga Pratama Putra, S.Pd.",
    email: "yoga.pratama@sekolah.sch.id",
    tanggal_lahir: "080994",
    subjectCodes: ["PJOK"],
  },
  {
    nip: "198506152010012015",
    name: "Wulan Purnamasari, S.Pd.",
    email: "wulan.purnamasari@sekolah.sch.id",
    tanggal_lahir: "150685",
    subjectCodes: ["BDR", "BIN"],
  },
];

const REAL_CLASSES: ClassSeed[] = [
  { name: "X-1", grade: "X", major: "Umum", homeroomNip: "197803122005011004" },
  { name: "X-2", grade: "X", major: "Umum", homeroomNip: "198005142006041007" },
  { name: "X-3", grade: "X", major: "Umum", homeroomNip: "198208212008012011" },
  { name: "X-4", grade: "X", major: "Umum", homeroomNip: "199306102020122014" },
  { name: "XI IPA 1", grade: "XI", major: "IPA", homeroomNip: "198304092009011010" },
  { name: "XI IPA 2", grade: "XI", major: "IPA", homeroomNip: "198511222010012008" },
  { name: "XI IPS 1", grade: "XI", major: "IPS", homeroomNip: "198309022009012006" },
  { name: "XI IPS 2", grade: "XI", major: "IPS", homeroomNip: "198904062015022002" },
  { name: "XII IPA 1", grade: "XII", major: "IPA", homeroomNip: "197912082005011008" },
  { name: "XII IPA 2", grade: "XII", major: "IPA", homeroomNip: "198705162011012013" },
  { name: "XII IPS 1", grade: "XII", major: "IPS", homeroomNip: "198106302008011009" },
  { name: "XII IPS 2", grade: "XII", major: "IPS", homeroomNip: "198601282012011003" },
];

const WEEKDAY_SLOTS: Record<Exclude<DayOfWeek, "sabtu">, TimeSlot[]> = {
  senin: [
    { startTime: "07:00", endTime: "08:30" },
    { startTime: "08:30", endTime: "10:00" },
    { startTime: "10:15", endTime: "11:45" },
    { startTime: "12:30", endTime: "14:00" },
    { startTime: "14:00", endTime: "15:30" },
  ],
  selasa: [
    { startTime: "07:00", endTime: "08:30" },
    { startTime: "08:30", endTime: "10:00" },
    { startTime: "10:15", endTime: "11:45" },
    { startTime: "12:30", endTime: "14:00" },
    { startTime: "14:00", endTime: "15:30" },
  ],
  rabu: [
    { startTime: "07:00", endTime: "08:30" },
    { startTime: "08:30", endTime: "10:00" },
    { startTime: "10:15", endTime: "11:45" },
    { startTime: "12:30", endTime: "14:00" },
    { startTime: "14:00", endTime: "15:30" },
  ],
  kamis: [
    { startTime: "07:00", endTime: "08:30" },
    { startTime: "08:30", endTime: "10:00" },
    { startTime: "10:15", endTime: "11:45" },
    { startTime: "12:30", endTime: "14:00" },
    { startTime: "14:00", endTime: "15:30" },
  ],
  jumat: [
    { startTime: "07:00", endTime: "08:30" },
    { startTime: "08:30", endTime: "10:00" },
    { startTime: "10:15", endTime: "11:30" },
  ],
};

function getSubjectPlanForClass(grade: string, major?: string): string[] {
  // Total 20–22 blok pelajaran per minggu (cocok dengan 23 slot Senin–Jumat)
  if (grade === "X") {
    return [
      "PAI", "PKN", "BIN", "BIN", "MTK", "MTK", "BIG", "BIG",
      "SEJ", "FIS", "KIM", "BIO", "EKO", "GEO", "SOS", "INF",
      "SBD", "PJOK", "PKWU", "BDR",
    ];
  }
  if (major === "IPA") {
    return [
      "PAI", "PKN", "BIN", "BIN", "MTK", "MTK", "MTK-L", "MTK-L",
      "BIG", "BIG", "SEJ", "FIS", "FIS", "KIM", "KIM", "BIO",
      "BIO", "INF", "SBD", "PJOK", "PKWU", "BDR",
    ];
  }
  // IPS
  return [
    "PAI", "PKN", "BIN", "BIN", "MTK", "MTK", "BIG", "BIG",
    "SEJ", "SEJ", "EKO", "EKO", "GEO", "GEO", "SOS", "SOS",
    "INF", "SBD", "PJOK", "PKWU", "BDR",
  ];
}

function timesOverlap(a: TimeSlot, b: TimeSlot): boolean {
  return a.startTime < b.endTime && b.startTime < a.endTime;
}

async function seedTenant(db: Db): Promise<void> {
  await ensureTenantIndexes(db);
  const cols = getTenantCollections(db);
  const now = new Date();

  // 1. Pastikan ada tahun ajaran aktif
  let activeYear = await cols.academicYears.findOne({ isActive: true });
  if (!activeYear) {
    const existingYear = await cols.academicYears.findOne({ year: "2026/2027" });
    if (existingYear) {
      await cols.academicYears.updateOne(
        { _id: existingYear._id },
        { $set: { isActive: true, updatedAt: now } }
      );
      activeYear = await cols.academicYears.findOne({ _id: existingYear._id });
    } else {
      const res = await cols.academicYears.insertOne({
        year: "2026/2027",
        activeSemester: "genap",
        isActive: true,
        createdAt: now,
        updatedAt: now,
      });
      activeYear = await cols.academicYears.findOne({ _id: res.insertedId });
    }
  }
  if (!activeYear) throw new Error("Gagal mendapatkan tahun ajaran aktif.");

  const academicYearId = activeYear._id;
  const activeSemester: Semester = activeYear.activeSemester;

  // 2. Upsert semua mata pelajaran real
  const subjectIdByCode = new Map<string, ObjectId>();
  let subjectsCreated = 0;

  for (const subj of REAL_SUBJECTS) {
    const existing = await cols.subjects.findOne({ code: subj.code });
    if (existing) {
      subjectIdByCode.set(subj.code, existing._id);
    } else {
      const res = await cols.subjects.insertOne({
        code: subj.code,
        name: subj.name,
        createdAt: now,
        updatedAt: now,
      });
      subjectIdByCode.set(subj.code, res.insertedId);
      subjectsCreated++;
    }
  }

  // 3. Upsert semua guru real + akun user-nya
  const teacherIdByNip = new Map<string, ObjectId>();
  const teachersBySubjectCode = new Map<string, ObjectId[]>();
  let teachersCreated = 0;

  for (const t of REAL_TEACHERS) {
    const subjectIds = t.subjectCodes
      .map((code) => subjectIdByCode.get(code))
      .filter((id): id is ObjectId => Boolean(id));

    let teacherDoc = await cols.teachers.findOne({ nip: t.nip });
    if (!teacherDoc) {
      let userDoc = await cols.users.findOne({
        $or: [{ identifier: t.nip }, { email: t.email }],
      });
      if (!userDoc) {
        const passwordHash = await hashPassword(t.tanggal_lahir);
        const userRes = await cols.users.insertOne({
          identifier: t.nip,
          email: t.email,
          name: t.name,
          passwordHash,
          role: "teacher",
          status: "active",
          mustSetPassword: false,
          createdAt: now,
          updatedAt: now,
        });
        userDoc = await cols.users.findOne({ _id: userRes.insertedId });
      }
      if (!userDoc) throw new Error(`Gagal membuat user untuk guru ${t.name}`);

      const teacherRes = await cols.teachers.insertOne({
        userId: userDoc._id,
        nip: t.nip,
        name: t.name,
        subjectIds,
        tanggal_lahir: t.tanggal_lahir,
        createdAt: now,
        updatedAt: now,
      });
      teacherDoc = await cols.teachers.findOne({ _id: teacherRes.insertedId });
      teachersCreated++;
    }

    if (teacherDoc) {
      teacherIdByNip.set(t.nip, teacherDoc._id);
      for (const code of t.subjectCodes) {
        const list = teachersBySubjectCode.get(code) ?? [];
        list.push(teacherDoc._id);
        teachersBySubjectCode.set(code, list);
      }
    }
  }

  // 4. Upsert kelas real untuk tahun ajaran aktif
  const classDocs: Array<{ _id: ObjectId; name: string; grade: string; major?: string }> = [];
  let classesCreated = 0;

  for (const cls of REAL_CLASSES) {
    const homeroomTeacherId = teacherIdByNip.get(cls.homeroomNip) ?? null;
    const existing = await cols.classes.findOne({
      name: cls.name,
      academicYearId,
    });
    if (existing) {
      classDocs.push({
        _id: existing._id,
        name: existing.name,
        grade: existing.grade,
        major: existing.major,
      });
    } else {
      const res = await cols.classes.insertOne({
        name: cls.name,
        grade: cls.grade,
        ...(cls.major ? { major: cls.major } : {}),
        academicYearId,
        homeroomTeacherId,
        createdAt: now,
        updatedAt: now,
      });
      classDocs.push({
        _id: res.insertedId,
        name: cls.name,
        grade: cls.grade,
        major: cls.major,
      });
      classesCreated++;
    }
  }

  // 5. Generate jadwal pelajaran anti-bentrok untuk semua kelas real
  const existingSchedules = await cols.schedules
    .find({ academicYearId, semester: activeSemester })
    .toArray();

  // Track slot terpakai agar tidak bentrok kelas maupun bentrok guru
  const classBusy = new Map<string, Array<{ day: DayOfWeek; slot: TimeSlot }>>();
  const teacherBusy = new Map<string, Array<{ day: DayOfWeek; slot: TimeSlot }>>();

  for (const s of existingSchedules) {
    const cKey = s.classId.toHexString();
    const tKey = s.teacherId.toHexString();
    const slot = { startTime: s.startTime, endTime: s.endTime };

    const cList = classBusy.get(cKey) ?? [];
    cList.push({ day: s.day, slot });
    classBusy.set(cKey, cList);

    const tList = teacherBusy.get(tKey) ?? [];
    tList.push({ day: s.day, slot });
    teacherBusy.set(tKey, tList);
  }

  const days: Array<Exclude<DayOfWeek, "sabtu">> = [
    "senin",
    "selasa",
    "rabu",
    "kamis",
    "jumat",
  ];

  // Bangun daftar semua slot (day, slot) yang tersedia dalam seminggu
  const allWeekSlots: Array<{ day: Exclude<DayOfWeek, "sabtu">; slot: TimeSlot }> = [];
  const maxSlotsPerDay = 5;
  for (let slotIdx = 0; slotIdx < maxSlotsPerDay; slotIdx++) {
    for (const day of days) {
      const slot = WEEKDAY_SLOTS[day][slotIdx];
      if (slot) {
        allWeekSlots.push({ day, slot });
      }
    }
  }

  const newSchedules: Array<{
    academicYearId: ObjectId;
    semester: Semester;
    classId: ObjectId;
    subjectId: ObjectId;
    teacherId: ObjectId;
    day: DayOfWeek;
    startTime: string;
    endTime: string;
    createdAt: Date;
    updatedAt: Date;
  }> = [];

  for (let classIdx = 0; classIdx < classDocs.length; classIdx++) {
    const cls = classDocs[classIdx];
    const cKey = cls._id.toHexString();

    // Lewati kelas yang sudah punya jadwal lengkap (>= 15 slot) agar idempotent
    const existingCountForClass = (classBusy.get(cKey) ?? []).length;
    if (existingCountForClass >= 15) {
      continue;
    }

    const plan = getSubjectPlanForClass(cls.grade, cls.major);
    // Rotasi starting slot per kelas supaya distribusi mapel merata
    const rotatedSlots = [
      ...allWeekSlots.slice((classIdx * 2) % allWeekSlots.length),
      ...allWeekSlots.slice(0, (classIdx * 2) % allWeekSlots.length),
    ];

    for (let i = 0; i < plan.length; i++) {
      const subjCode = plan[i];
      const subjectId = subjectIdByCode.get(subjCode);
      const candidateTeachers = teachersBySubjectCode.get(subjCode) ?? [];
      if (!subjectId || candidateTeachers.length === 0) continue;

      let placed = false;
      for (const { day, slot } of rotatedSlots) {
        const cSlots = classBusy.get(cKey) ?? [];
        const classConflict = cSlots.some(
          (item) => item.day === day && timesOverlap(item.slot, slot)
        );
        if (classConflict) continue;

        // Pilih guru mapel yang tidak bentrok di slot ini (rotasi berdasarkan classIdx)
        let chosenTeacher: ObjectId | null = null;
        for (let tOffset = 0; tOffset < candidateTeachers.length; tOffset++) {
          const candidate =
            candidateTeachers[(classIdx + tOffset) % candidateTeachers.length];
          const tKey = candidate.toHexString();
          const tSlots = teacherBusy.get(tKey) ?? [];
          const teacherConflict = tSlots.some(
            (item) => item.day === day && timesOverlap(item.slot, slot)
          );
          if (!teacherConflict) {
            chosenTeacher = candidate;
            break;
          }
        }

        if (!chosenTeacher) continue;

        newSchedules.push({
          academicYearId,
          semester: activeSemester,
          classId: cls._id,
          subjectId,
          teacherId: chosenTeacher,
          day,
          startTime: slot.startTime,
          endTime: slot.endTime,
          createdAt: now,
          updatedAt: now,
        });

        cSlots.push({ day, slot });
        classBusy.set(cKey, cSlots);

        const tKey = chosenTeacher.toHexString();
        const tSlots = teacherBusy.get(tKey) ?? [];
        tSlots.push({ day, slot });
        teacherBusy.set(tKey, tSlots);

        placed = true;
        break;
      }

      if (!placed) {
        console.warn(
          `Peringatan: Tidak menemukan slot bebas untuk ${subjCode} di kelas ${cls.name}`
        );
      }
    }
  }

  if (newSchedules.length > 0) {
    await cols.schedules.insertMany(newSchedules);
  }

  const [totalSubjects, totalTeachers, totalClasses, totalSchedules] = await Promise.all([
    cols.subjects.countDocuments(),
    cols.teachers.countDocuments(),
    cols.classes.countDocuments(),
    cols.schedules.countDocuments({ academicYearId, semester: activeSemester }),
  ]);

  console.log(`Seed selesai untuk database: ${db.databaseName}`);
  console.log(`  Tahun ajaran aktif : ${activeYear.year} (${activeSemester})`);
  console.log(`  Mapel baru         : ${subjectsCreated} (total: ${totalSubjects})`);
  console.log(`  Guru baru          : ${teachersCreated} (total: ${totalTeachers})`);
  console.log(`  Kelas baru         : ${classesCreated} (total: ${totalClasses})`);
  console.log(`  Jadwal baru        : ${newSchedules.length} (total semester ini: ${totalSchedules})`);
}

async function main() {
  const dbArg = process.argv.find((arg) => arg.startsWith("--db="));
  const targetDbName = dbArg ? dbArg.slice("--db=".length) : "sma_testing_new";

  const adminDb = await getAdminDb();
  const { schools } = getAdminCollections(adminDb);
  const school = await schools.findOne({ dbName: targetDbName });

  if (!school) {
    throw new Error(`Sekolah dengan dbName "${targetDbName}" tidak ditemukan di admin DB.`);
  }

  const tenantDb = await getTenantDb(String(school._id), school.dbName);
  await seedTenant(tenantDb);

  const client = await getMongoClient();
  await client.close();
}

main().catch((err) => {
  console.error("Seed gagal:", err);
  process.exit(1);
});
