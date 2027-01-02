import { Collection, Db, ObjectId } from "mongodb";

export type UserRole = "admin" | "principal" | "teacher" | "student";
export type UserStatus = "active" | "inactive";
export type AuthTokenType = "refresh";
export type Gender = "L" | "P";
export type Semester = "ganjil" | "genap";
export type DayOfWeek = "senin" | "selasa" | "rabu" | "kamis" | "jumat" | "sabtu";
export type AttendanceStatus = "hadir" | "izin" | "sakit" | "alpa";
export type GradeType = "tugas" | "uts" | "uas";
export type ReportCardSubmissionStatus = "submitted" | "validated";
export type ReportCardStatus = "validated" | "forwarded_to_tu" | "published";
export type ReportCardMode = "semester" | "promotion";
export type PromotionDecision =
  | "naik_kelas"
  | "tinggal_kelas"
  | "lulus"
  | "tidak_lulus";

/** Admin DB (read-only) */
export interface SchoolDoc {
  _id: ObjectId;
  name: string;
  dbName?: string;
  status: string;
  [key: string]: unknown;
}

export interface InvoiceDoc {
  _id: ObjectId;
  schoolId: ObjectId;
  status?: string;
  [key: string]: unknown;
}

/** Tenant DB: <school.dbName> atau fallback sims_<schoolId> */
export interface UserDoc {
  _id?: ObjectId;
  identifier: string;
  name?: string;
  email?: string;
  passwordHash: string;
  securityPinHash?: string;
  role: UserRole;
  status: UserStatus;
  mustSetPassword: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface AuthTokenDoc {
  _id?: ObjectId;
  userId: ObjectId;
  type: AuthTokenType;
  tokenHash: string;
  expiresAt: Date;
  createdAt?: Date;
}

export interface StudentAdmissionInfo {
  className?: string;
  acceptedDate?: string;
  semester?: Semester;
}

export interface StudentPreviousEducation {
  schoolName?: string;
  schoolAddress?: string;
  certificateYear?: string;
  certificateNumber?: string;
  skhunYear?: string;
  skhunNumber?: string;
}

export interface StudentParentsInfo {
  fatherName?: string;
  motherName?: string;
  address?: string;
  phone?: string;
  fatherOccupation?: string;
  motherOccupation?: string;
}

export interface StudentGuardianInfo {
  name?: string;
  address?: string;
  phone?: string;
  occupation?: string;
}

export type GraduationStatus = "graduated";

export interface StudentGraduationInfo {
  status: GraduationStatus;
  academicYearId: ObjectId;
  academicYear: string;
  graduationYear: string;
  graduationDate: string; // YYYY-MM-DD
  classId: ObjectId;
  className: string;
  major?: string | null;
  certificateNumber?: string | null;
  sklNumber?: string | null;
  notes?: string | null;
  graduatedAt: Date;
  graduatedBy?: ObjectId;
}

export interface StudentDoc {
  _id?: ObjectId;
  userId: ObjectId;
  nisn: string;
  name: string;
  gender: Gender;
  status: UserStatus;
  tanggal_lahir: string;
  birthPlace?: string;
  religion?: string;
  childOrder?: number;
  familyStatus?: string;
  address?: string;
  phone?: string;
  admission?: StudentAdmissionInfo;
  previousEducation?: StudentPreviousEducation;
  parents?: StudentParentsInfo;
  guardian?: StudentGuardianInfo;
  graduation?: StudentGraduationInfo;
  pasFoto?: string;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface TeacherDoc {
  _id?: ObjectId;
  userId: ObjectId;
  nip?: string;
  name: string;
  subjectIds: ObjectId[];
  tanggal_lahir: string;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface AcademicYearDoc {
  _id?: ObjectId;
  year: string;
  activeSemester: Semester;
  isActive: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface ClassDoc {
  _id?: ObjectId;
  name: string;
  grade: string;
  major?: string;
  academicYearId: ObjectId;
  homeroomTeacherId?: ObjectId | null;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface EnrollmentDoc {
  _id?: ObjectId;
  studentId: ObjectId;
  classId: ObjectId;
  academicYearId: ObjectId;
  createdAt?: Date;
}

export interface SubjectDoc {
  _id?: ObjectId;
  code: string;
  name: string;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface ScheduleDoc {
  _id?: ObjectId;
  academicYearId: ObjectId;
  semester: Semester;
  classId: ObjectId;
  subjectId: ObjectId;
  teacherId: ObjectId;
  roomId?: ObjectId | null;
  room?: string | null;
  day: DayOfWeek;
  startTime: string;
  endTime: string;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface ScheduleSlotConfig {
  label: string;
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  isBreak: boolean;
}

export interface ScheduleSettingsDoc {
  _id?: ObjectId;
  activeDays: DayOfWeek[];
  slots: ScheduleSlotConfig[];
  updatedBy?: ObjectId;
  createdAt?: Date;
  updatedAt?: Date;
}

export type RoomType = "kelas" | "lab" | "lapangan" | "aula" | "lainnya";

export interface RoomDoc {
  _id?: ObjectId;
  name: string;
  code?: string;
  capacity?: number;
  type: RoomType;
  isActive: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

export type StudentMutationType = "masuk" | "keluar" | "pindah_kelas";
export type StudentMutationStatus = "draft" | "pending" | "approved" | "rejected";

export interface StudentMutationDoc {
  _id?: ObjectId;
  studentId: ObjectId;
  academicYearId?: ObjectId;
  type: StudentMutationType;
  status?: StudentMutationStatus;
  mutationDate: string; // YYYY-MM-DD
  fromClassId?: ObjectId | null;
  toClassId?: ObjectId | null;
  targetSchool?: string | null;
  originSchool?: string | null;
  letterNumber?: string | null;
  reason?: string | null;
  notes?: string | null;
  recordedBy: ObjectId;
  createdAt?: Date;
  updatedAt?: Date;
}

export type ExpenseCategory =
  | "operasional"
  | "sarpras"
  | "gaji_honor"
  | "kegiatan"
  | "lainnya";

export interface ExpenseDoc {
  _id?: ObjectId;
  title: string;
  category: ExpenseCategory;
  amount: number;
  expenseDate: string; // YYYY-MM-DD
  vendor?: string | null;
  referenceNumber?: string | null;
  notes?: string | null;
  recordedBy: ObjectId;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface AttendanceDoc {
  _id?: ObjectId;
  studentId: ObjectId;
  classId: ObjectId;
  date: string; // YYYY-MM-DD (Asia/Jakarta)
  status: AttendanceStatus;
  recordedBy: ObjectId; // userId
  createdAt?: Date;
  updatedAt?: Date;
}

export interface GradeDoc {
  _id?: ObjectId;
  studentId: ObjectId;
  subjectId: ObjectId;
  academicYearId: ObjectId;
  semester: Semester;
  type: GradeType;
  score: number; // 0-100
  createdAt?: Date;
  updatedAt?: Date;
}

export interface JournalDoc {
  _id?: ObjectId;
  teacherId: ObjectId;
  scheduleId: ObjectId;
  date: string; // YYYY-MM-DD (Asia/Jakarta)
  topic: string;
  notes?: string;
  createdAt?: Date;
  updatedAt?: Date;
}

export type AnnouncementStatus = "draft" | "published" | "archived";

export interface AnnouncementDoc {
  _id?: ObjectId;
  title: string;
  content: string;
  targetRoles: UserRole[];
  targetClassIds?: ObjectId[];
  status?: AnnouncementStatus;
  readCount?: number;
  createdBy: ObjectId; // userId
  publishedAt: Date;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface AuditLogDoc {
  _id?: ObjectId;
  userId: ObjectId;
  action: string;
  target: string;
  createdAt: Date;
}

export interface ReportCardGradeWeights {
  tugas: number;
  uts: number;
  uas: number;
}

export interface ReportCardSubmissionItem {
  studentId: ObjectId;
  tugasScore: number | null;
  utsScore: number | null;
  uasScore: number | null;
  finalScore: number;
  predicate: string;
  description?: string;
}

export interface ReportCardSubmissionDoc {
  _id?: ObjectId;
  academicYearId: ObjectId;
  semester: Semester;
  classId: ObjectId;
  subjectId: ObjectId;
  teacherId: ObjectId;
  submittedBy: ObjectId;
  status: ReportCardSubmissionStatus;
  weights: ReportCardGradeWeights;
  items: ReportCardSubmissionItem[];
  submittedAt: Date;
  validatedBy?: ObjectId;
  validatedAt?: Date;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface ReportCardSubjectEntry {
  subjectId: ObjectId;
  subjectCode: string;
  subjectName: string;
  teacherId: ObjectId;
  teacherName: string;
  tugasScore: number | null;
  utsScore: number | null;
  uasScore: number | null;
  finalScore: number;
  predicate: string;
  description?: string;
}

export interface ReportCardAttendanceSummary {
  hadir: number;
  izin: number;
  sakit: number;
  alpa: number;
  total: number;
}

export interface ReportCardDoc {
  _id?: ObjectId;
  studentId: ObjectId;
  classId: ObjectId;
  academicYearId: ObjectId;
  semester: Semester;
  homeroomTeacherId: ObjectId;
  status: ReportCardStatus;
  subjects: ReportCardSubjectEntry[];
  averageScore: number;
  attendanceSummary: ReportCardAttendanceSummary;
  homeroomNotes?: string;
  promotionDecision?: PromotionDecision;
  promotedToGrade?: string;
  validatedBy: ObjectId;
  validatedAt: Date;
  forwardedBy?: ObjectId;
  forwardedAt?: Date;
  printedBy?: ObjectId;
  printedAt?: Date;
  publishedAt?: Date;
  printCount: number;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface ReportCardSettingsDoc {
  _id?: ObjectId;
  raporMode?: ReportCardMode;
  assessmentDeadline?: string | null; // YYYY-MM-DD
  endorsementPlace?: string;
  endorsementDate?: string;
  principalTitle?: string;
  principalName?: string;
  principalNip?: string;
  principalSignature?: string;
  updatedBy?: ObjectId;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface SchoolProfileDoc {
  _id?: ObjectId;
  npsn?: string;
  fotoProfile?: string;
  logo_sekolah?: string;
  logoPemda?: string;
  logoGaruda?: string;
  logoTutWuriHandayani?: string;
  nomenklaturKementerian?: string;
  visi?: string;
  misi?: string | string[];
  kopBaris1?: string;
  kopBaris2?: string;
  alamatLengkap?: string;
  teleponEmailKop?: string;
  updatedBy?: string;
  createdAt?: Date;
  updatedAt?: Date;
  [key: string]: unknown;
}

export interface NotificationDoc {
  _id?: ObjectId;
  recipientUserId: ObjectId;
  senderUserId: ObjectId;
  type: "report_card_notify" | "announcement_notify";
  title: string;
  message: string;
  data?: {
    classId?: ObjectId;
    className?: string;
    academicYearId?: ObjectId;
    academicYear?: string;
    semester?: Semester;
    subjectId?: ObjectId;
    subjectName?: string;
    announcementId?: ObjectId;
  };
  isRead: boolean;
  readAt?: Date;
  createdAt: Date;
}

export const ADMIN_COLLECTIONS = {
  schools: "schools",
  invoices: "invoices",
} as const;

export const TENANT_COLLECTIONS = {
  users: "users",
  authTokens: "auth_tokens",
  students: "students",
  teachers: "teachers",
  academicYears: "academic_years",
  classes: "classes",
  enrollments: "enrollments",
  subjects: "subjects",
  schedules: "schedules",
  attendances: "attendances",
  grades: "grades",
  journals: "journals",
  announcements: "announcements",
  auditLogs: "audit_logs",
  reportCardSubmissions: "report_card_submissions",
  reportCards: "report_cards",
  reportCardSettings: "report_card_settings",
  schoolProfile: "school_profile",
  notifications: "notifications",
  scheduleSettings: "schedule_settings",
  rooms: "rooms",
  studentMutations: "student_mutations",
  expenses: "expenses",
} as const;

export function getAdminCollections(adminDb: Db): {
  schools: Collection<SchoolDoc>;
  invoices: Collection<InvoiceDoc>;
} {
  return {
    schools: adminDb.collection<SchoolDoc>(ADMIN_COLLECTIONS.schools),
    invoices: adminDb.collection<InvoiceDoc>(ADMIN_COLLECTIONS.invoices),
  };
}

export function getTenantCollections(db: Db) {
  return {
    users: db.collection<UserDoc>(TENANT_COLLECTIONS.users),
    authTokens: db.collection<AuthTokenDoc>(TENANT_COLLECTIONS.authTokens),
    students: db.collection<StudentDoc>(TENANT_COLLECTIONS.students),
    teachers: db.collection<TeacherDoc>(TENANT_COLLECTIONS.teachers),
    academicYears: db.collection<AcademicYearDoc>(TENANT_COLLECTIONS.academicYears),
    classes: db.collection<ClassDoc>(TENANT_COLLECTIONS.classes),
    enrollments: db.collection<EnrollmentDoc>(TENANT_COLLECTIONS.enrollments),
    subjects: db.collection<SubjectDoc>(TENANT_COLLECTIONS.subjects),
    schedules: db.collection<ScheduleDoc>(TENANT_COLLECTIONS.schedules),
    attendances: db.collection<AttendanceDoc>(TENANT_COLLECTIONS.attendances),
    grades: db.collection<GradeDoc>(TENANT_COLLECTIONS.grades),
    journals: db.collection<JournalDoc>(TENANT_COLLECTIONS.journals),
    announcements: db.collection<AnnouncementDoc>(TENANT_COLLECTIONS.announcements),
    auditLogs: db.collection<AuditLogDoc>(TENANT_COLLECTIONS.auditLogs),
    reportCardSubmissions: db.collection<ReportCardSubmissionDoc>(
      TENANT_COLLECTIONS.reportCardSubmissions
    ),
    reportCards: db.collection<ReportCardDoc>(TENANT_COLLECTIONS.reportCards),
    reportCardSettings: db.collection<ReportCardSettingsDoc>(
      TENANT_COLLECTIONS.reportCardSettings
    ),
    schoolProfile: db.collection<SchoolProfileDoc>(TENANT_COLLECTIONS.schoolProfile),
    notifications: db.collection<NotificationDoc>(TENANT_COLLECTIONS.notifications),
    scheduleSettings: db.collection<ScheduleSettingsDoc>(
      TENANT_COLLECTIONS.scheduleSettings
    ),
    rooms: db.collection<RoomDoc>(TENANT_COLLECTIONS.rooms),
    studentMutations: db.collection<StudentMutationDoc>(
      TENANT_COLLECTIONS.studentMutations
    ),
    expenses: db.collection<ExpenseDoc>(TENANT_COLLECTIONS.expenses),
  };
}
