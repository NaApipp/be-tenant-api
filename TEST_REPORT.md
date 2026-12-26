# API Test Report — Multi-Tenant School Platform (SIMS)

> **Tanggal Testing:** 2026-12-25T12:04:34.838Z
> **Target Sekolah:** `SMA TESTING` (slug: `sma-testing`, schoolId: `6b2d16687d43627f2158a4fe`, dbName: `sma_testing`)
> **Base URL:** `/api/v1/sma-testing`
> **Data Testing:** Tetap disimpan di database (tidak dihapus). Endpoint `DELETE` diuji memakai data dummy terpisah.

## Ringkasan Hasil

| Metrik | Jumlah |
|---|---|
| Total Request Diuji | **84** |
| Berhasil (PASS) | **84** |
| Gagal (FAIL) | **0** |
| Invoice di DB Admin untuk sekolah ini | **1** |

## Akun Seed Awal (`sma_testing.users`)

| Identifier | Email | Role | Password Awal | Status Seed |
|---|---|---|---|---|
| `admin_testing` | `admin.testing@sma-testing.sch.id` | `admin` | `010190` | baru dibuat |
| `principal_testing` | `principal.testing@sma-testing.sch.id` | `principal` | `020290` | baru dibuat |

## ID Data Testing yang Tersimpan di DB

| Resource | ObjectId / Nilai |
|---|---|
| academicYearId (main) | `6b2e5bc6507a1a9b1bfe4fa9` |
| subjectId (main) | `6b2e5bc7507a1a9b1bfe4faf` |
| teacherId (main) | `6b2e5bc7507a1a9b1bfe4fb6` |
| teacherUserId (main) | `6b2e5bc7507a1a9b1bfe4fb5` |
| studentId (main) | `6b2e5bc9507a1a9b1bfe4fbe` |
| studentUserId (main) | `6b2e5bc9507a1a9b1bfe4fbd` |
| classId (main) | `6b2e5bc9507a1a9b1bfe4fc5` |
| invoiceId (sample) | `6b2d16697d43627f2158a4ff` |
| scheduleId (main) | `6b2e5bce507a1a9b1bfe4fda` |
| attendanceId (main) | `6b2e5bcff50e4545b932a3ad` |
| gradeId (main) | `6b2e5bcf507a1a9b1bfe4fe1` |
| journalId (main) | `6b2e5bd0507a1a9b1bfe4fe7` |
| announcementId (main) | `6b2e5bd1507a1a9b1bfe4fed` |

## Perbaikan Kode Sebelum Testing

Sebelum testing dapat berjalan terhadap database MongoDB aktual, ditemukan mismatch pada lookup tenant dan nama DB:
1. `src/middlewares/tenant.ts`: query sebelumnya memakai field `schoolName`, padahal koleksi `schools` di DB admin memakai field `name`.
2. `src/config/mongo.ts`: koneksi tenant sebelumnya hardcode ke `sims_<schoolId>`, padahal DB tenant aktual memakai field `dbName` (`sma_testing`). Diperbarui agar memakai `school.dbName` dengan fallback ke `sims_<schoolId>`.
3. `src/database/collections.ts`: interface `SchoolDoc` diperbarui dari `schoolName` menjadi `name` + opsional `dbName`.

## Tabel Ringkasan Semua Test

| # | Modul | Test Case | Method | Endpoint | Role | Status | Hasil | Waktu |
|---:|---|---|---|---|---|---:|---|---:|
| 1 | 0. Health Check | Root Health Check | `GET` | `/` | `Publik` | **200** | PASS | 122ms |
| 2 | 1. Auth | Login Admin Testing | `POST` | `/api/v1/sma-testing/auth/login` | `Publik` | **200** | PASS | 655ms |
| 3 | 1. Auth | Get Profile Admin (Me) | `GET` | `/api/v1/sma-testing/auth/me` | `admin` | **200** | PASS | 68ms |
| 4 | 1. Auth | Refresh Token Admin | `POST` | `/api/v1/sma-testing/auth/refresh` | `Publik` | **200** | PASS | 151ms |
| 5 | 1. Auth | Login Admin Sesi Logout Testing | `POST` | `/api/v1/sma-testing/auth/login` | `Publik` | **200** | PASS | 237ms |
| 6 | 1. Auth | Logout (Revoke Refresh Token) | `POST` | `/api/v1/sma-testing/auth/logout` | `Publik` | **200** | PASS | 61ms |
| 7 | 1. Auth | Login Principal Testing | `POST` | `/api/v1/sma-testing/auth/login` | `Publik` | **200** | PASS | 250ms |
| 8 | 1. Auth | Get Profile Principal (Me) | `GET` | `/api/v1/sma-testing/auth/me` | `principal` | **200** | PASS | 58ms |
| 9 | 2. Academic Years | Tambah Tahun Ajaran Utama (testing) | `POST` | `/api/v1/sma-testing/academic-years` | `admin` | **201** | PASS | 171ms |
| 10 | 2. Academic Years | Tambah Tahun Ajaran Dummy (khusus DELETE) | `POST` | `/api/v1/sma-testing/academic-years` | `admin` | **201** | PASS | 118ms |
| 11 | 2. Academic Years | List Tahun Ajaran | `GET` | `/api/v1/sma-testing/academic-years?page=1&limit=20` | `admin` | **200** | PASS | 277ms |
| 12 | 2. Academic Years | Update Tahun Ajaran Utama | `PATCH` | `/api/v1/sma-testing/academic-years/6b2e5bc6507a1a9b1bfe4fa9` | `admin` | **200** | PASS | 157ms |
| 13 | 2. Academic Years | Delete Tahun Ajaran Dummy | `DELETE` | `/api/v1/sma-testing/academic-years/6b2e5bc6507a1a9b1bfe4fab` | `admin` | **200** | PASS | 150ms |
| 14 | 3. Subjects | Tambah Mata Pelajaran Utama (testing) | `POST` | `/api/v1/sma-testing/subjects` | `admin` | **201** | PASS | 142ms |
| 15 | 3. Subjects | Tambah Mata Pelajaran Dummy (khusus DELETE) | `POST` | `/api/v1/sma-testing/subjects` | `admin` | **201** | PASS | 113ms |
| 16 | 3. Subjects | List Mata Pelajaran | `GET` | `/api/v1/sma-testing/subjects?page=1&limit=20&search=testing` | `admin` | **200** | PASS | 60ms |
| 17 | 3. Subjects | Update Mata Pelajaran Utama | `PATCH` | `/api/v1/sma-testing/subjects/6b2e5bc7507a1a9b1bfe4faf` | `admin` | **200** | PASS | 121ms |
| 18 | 3. Subjects | Delete Mata Pelajaran Dummy | `DELETE` | `/api/v1/sma-testing/subjects/6b2e5bc7507a1a9b1bfe4fb1` | `admin` | **200** | PASS | 147ms |
| 19 | 4. Teachers | Tambah Guru Utama (testing) | `POST` | `/api/v1/sma-testing/teachers` | `admin` | **201** | PASS | 379ms |
| 20 | 4. Teachers | Tambah Guru Dummy (khusus DELETE) | `POST` | `/api/v1/sma-testing/teachers` | `admin` | **201** | PASS | 342ms |
| 21 | 4. Teachers | List Guru | `GET` | `/api/v1/sma-testing/teachers?page=1&limit=20&search=testing` | `admin` | **200** | PASS | 86ms |
| 22 | 4. Teachers | Detail Guru Utama | `GET` | `/api/v1/sma-testing/teachers/6b2e5bc7507a1a9b1bfe4fb6` | `admin` | **200** | PASS | 85ms |
| 23 | 4. Teachers | Update Guru Utama | `PATCH` | `/api/v1/sma-testing/teachers/6b2e5bc7507a1a9b1bfe4fb6` | `admin` | **200** | PASS | 172ms |
| 24 | 4. Teachers | Delete Guru Dummy | `DELETE` | `/api/v1/sma-testing/teachers/6b2e5bc8507a1a9b1bfe4fb9` | `admin` | **200** | PASS | 173ms |
| 25 | 5. Students | Tambah Siswa Utama (testing) | `POST` | `/api/v1/sma-testing/students` | `admin` | **201** | PASS | 340ms |
| 26 | 5. Students | Tambah Siswa Dummy (khusus DELETE) | `POST` | `/api/v1/sma-testing/students` | `admin` | **201** | PASS | 319ms |
| 27 | 5. Students | List Siswa | `GET` | `/api/v1/sma-testing/students?page=1&limit=20&search=testing` | `admin` | **200** | PASS | 59ms |
| 28 | 5. Students | Detail Siswa Utama | `GET` | `/api/v1/sma-testing/students/6b2e5bc9507a1a9b1bfe4fbe` | `admin` | **200** | PASS | 60ms |
| 29 | 5. Students | Update Siswa Utama | `PATCH` | `/api/v1/sma-testing/students/6b2e5bc9507a1a9b1bfe4fbe` | `admin` | **200** | PASS | 124ms |
| 30 | 5. Students | Delete Siswa Dummy | `DELETE` | `/api/v1/sma-testing/students/6b2e5bc9507a1a9b1bfe4fc1` | `admin` | **200** | PASS | 179ms |
| 31 | 6. Classes | Tambah Kelas Utama (testing) | `POST` | `/api/v1/sma-testing/classes` | `admin` | **201** | PASS | 150ms |
| 32 | 6. Classes | Tambah Kelas Dummy (khusus DELETE) | `POST` | `/api/v1/sma-testing/classes` | `admin` | **201** | PASS | 144ms |
| 33 | 6. Classes | List Kelas | `GET` | `/api/v1/sma-testing/classes?page=1&limit=20&search=testing` | `admin` | **200** | PASS | 61ms |
| 34 | 6. Classes | Update Kelas Utama | `PATCH` | `/api/v1/sma-testing/classes/6b2e5bc9507a1a9b1bfe4fc5` | `admin` | **200** | PASS | 126ms |
| 35 | 6. Classes | Set Wali Kelas | `PUT` | `/api/v1/sma-testing/classes/6b2e5bc9507a1a9b1bfe4fc5/homeroom` | `admin` | **200** | PASS | 151ms |
| 36 | 6. Classes | Daftarkan Siswa ke Kelas (Enroll) | `POST` | `/api/v1/sma-testing/classes/6b2e5bc9507a1a9b1bfe4fc5/students` | `admin` | **201** | PASS | 201ms |
| 37 | 6. Classes | List Siswa dalam Kelas | `GET` | `/api/v1/sma-testing/classes/6b2e5bc9507a1a9b1bfe4fc5/students?page=1&limit=20` | `admin` | **200** | PASS | 115ms |
| 38 | 6. Classes | Delete Kelas Dummy | `DELETE` | `/api/v1/sma-testing/classes/6b2e5bca507a1a9b1bfe4fc7` | `admin` | **200** | PASS | 145ms |
| 39 | 7. Accounts | List Akun User | `GET` | `/api/v1/sma-testing/accounts?page=1&limit=20` | `admin` | **200** | PASS | 64ms |
| 40 | 7. Accounts | Update Akun Siswa Testing | `PATCH` | `/api/v1/sma-testing/accounts/6b2e5bc9507a1a9b1bfe4fbd` | `admin` | **200** | PASS | 200ms |
| 41 | 7. Accounts | Bulk Action Akun (activate) | `POST` | `/api/v1/sma-testing/accounts/bulk` | `admin` | **200** | PASS | 150ms |
| 42 | 1. Auth | Login Guru Testing | `POST` | `/api/v1/sma-testing/auth/login` | `Publik` | **200** | PASS | 311ms |
| 43 | 1. Auth | First Login Change Password Guru | `POST` | `/api/v1/sma-testing/auth/first-login-change` | `teacher` | **200** | PASS | 488ms |
| 44 | 1. Auth | Login Ulang Guru (Password Baru) | `POST` | `/api/v1/sma-testing/auth/login` | `Publik` | **200** | PASS | 316ms |
| 45 | 1. Auth | Login Siswa Testing | `POST` | `/api/v1/sma-testing/auth/login` | `Publik` | **200** | PASS | 284ms |
| 46 | 1. Auth | First Login Change Password Siswa | `POST` | `/api/v1/sma-testing/auth/first-login-change` | `student` | **200** | PASS | 594ms |
| 47 | 1. Auth | Login Ulang Siswa (Password Baru) | `POST` | `/api/v1/sma-testing/auth/login` | `Publik` | **200** | PASS | 330ms |
| 48 | 8. Invoices | List Invoice Sekolah | `GET` | `/api/v1/sma-testing/invoices?page=1&limit=20` | `admin` | **200** | PASS | 59ms |
| 49 | 8. Invoices | Detail Invoice Sekolah | `GET` | `/api/v1/sma-testing/invoices/6b2d16697d43627f2158a4ff` | `admin` | **200** | PASS | 76ms |
| 50 | 9. Schedules | Tambah Jadwal Utama (testing) | `POST` | `/api/v1/sma-testing/schedules` | `admin` | **201** | PASS | 370ms |
| 51 | 9. Schedules | Tambah Jadwal Dummy (khusus DELETE) | `POST` | `/api/v1/sma-testing/schedules` | `admin` | **201** | PASS | 155ms |
| 52 | 9. Schedules | List Jadwal (Admin) | `GET` | `/api/v1/sma-testing/schedules?page=1&limit=20&academicYearId=6b2e5bc6507a1a9b1bfe4fa9` | `admin` | **200** | PASS | 64ms |
| 53 | 9. Schedules | List Jadwal (Teacher) | `GET` | `/api/v1/sma-testing/schedules?page=1&limit=20` | `teacher` | **200** | PASS | 87ms |
| 54 | 9. Schedules | List Jadwal (Student) | `GET` | `/api/v1/sma-testing/schedules?page=1&limit=20` | `student` | **200** | PASS | 114ms |
| 55 | 9. Schedules | Update Jadwal Utama | `PATCH` | `/api/v1/sma-testing/schedules/6b2e5bce507a1a9b1bfe4fda` | `admin` | **200** | PASS | 150ms |
| 56 | 9. Schedules | Delete Jadwal Dummy | `DELETE` | `/api/v1/sma-testing/schedules/6b2e5bce507a1a9b1bfe4fdc` | `admin` | **200** | PASS | 132ms |
| 57 | 10. Attendances | Input Absensi Massal (Wali Kelas) | `POST` | `/api/v1/sma-testing/attendances` | `teacher` | **200** | PASS | 195ms |
| 58 | 10. Attendances | List Absensi (Admin) | `GET` | `/api/v1/sma-testing/attendances?page=1&limit=20&date=2026-12-25` | `admin` | **200** | PASS | 61ms |
| 59 | 10. Attendances | List Absensi (Teacher) | `GET` | `/api/v1/sma-testing/attendances?page=1&limit=20` | `teacher` | **200** | PASS | 108ms |
| 60 | 10. Attendances | List Absensi (Student) | `GET` | `/api/v1/sma-testing/attendances?page=1&limit=20` | `student` | **200** | PASS | 105ms |
| 61 | 10. Attendances | Koreksi Status Absensi (Teacher) | `PATCH` | `/api/v1/sma-testing/attendances/6b2e5bcff50e4545b932a3ad` | `teacher` | **200** | PASS | 194ms |
| 62 | 11. Grades | Tambah Nilai Utama (Teacher) | `POST` | `/api/v1/sma-testing/grades` | `teacher` | **201** | PASS | 192ms |
| 63 | 11. Grades | Tambah Nilai Dummy (khusus DELETE) | `POST` | `/api/v1/sma-testing/grades` | `teacher` | **201** | PASS | 170ms |
| 64 | 11. Grades | List Nilai (Admin) | `GET` | `/api/v1/sma-testing/grades?page=1&limit=20` | `admin` | **200** | PASS | 63ms |
| 65 | 11. Grades | List Nilai (Teacher) | `GET` | `/api/v1/sma-testing/grades?page=1&limit=20` | `teacher` | **200** | PASS | 155ms |
| 66 | 11. Grades | List Nilai (Student) | `GET` | `/api/v1/sma-testing/grades?page=1&limit=20` | `student` | **200** | PASS | 87ms |
| 67 | 11. Grades | Update Nilai Utama (Teacher) | `PATCH` | `/api/v1/sma-testing/grades/6b2e5bcf507a1a9b1bfe4fe1` | `teacher` | **200** | PASS | 201ms |
| 68 | 11. Grades | Delete Nilai Dummy (Teacher) | `DELETE` | `/api/v1/sma-testing/grades/6b2e5bcf507a1a9b1bfe4fe3` | `teacher` | **200** | PASS | 202ms |
| 69 | 12. Journals | Tambah Jurnal Mengajar Utama (Teacher) | `POST` | `/api/v1/sma-testing/journals` | `teacher` | **201** | PASS | 210ms |
| 70 | 12. Journals | Tambah Jurnal Mengajar Dummy (khusus DELETE) | `POST` | `/api/v1/sma-testing/journals` | `teacher` | **201** | PASS | 180ms |
| 71 | 12. Journals | List Jurnal (Admin) | `GET` | `/api/v1/sma-testing/journals?page=1&limit=20` | `admin` | **200** | PASS | 81ms |
| 72 | 12. Journals | List Jurnal (Principal) | `GET` | `/api/v1/sma-testing/journals?page=1&limit=20` | `principal` | **200** | PASS | 57ms |
| 73 | 12. Journals | List Jurnal (Teacher) | `GET` | `/api/v1/sma-testing/journals?page=1&limit=20` | `teacher` | **200** | PASS | 93ms |
| 74 | 12. Journals | Update Jurnal Utama (Teacher) | `PATCH` | `/api/v1/sma-testing/journals/6b2e5bd0507a1a9b1bfe4fe7` | `teacher` | **200** | PASS | 155ms |
| 75 | 12. Journals | Delete Jurnal Dummy (Teacher) | `DELETE` | `/api/v1/sma-testing/journals/6b2e5bd0507a1a9b1bfe4fe9` | `teacher` | **200** | PASS | 150ms |
| 76 | 13. Announcements | Tambah Pengumuman Utama (Admin) | `POST` | `/api/v1/sma-testing/announcements` | `admin` | **201** | PASS | 125ms |
| 77 | 13. Announcements | Tambah Pengumuman Dummy (Principal, khusus DELETE) | `POST` | `/api/v1/sma-testing/announcements` | `principal` | **201** | PASS | 103ms |
| 78 | 13. Announcements | List Pengumuman (Admin) | `GET` | `/api/v1/sma-testing/announcements?page=1&limit=20&search=testing` | `admin` | **200** | PASS | 62ms |
| 79 | 13. Announcements | List Pengumuman (Student) | `GET` | `/api/v1/sma-testing/announcements?page=1&limit=20` | `student` | **200** | PASS | 78ms |
| 80 | 13. Announcements | Update Pengumuman Utama (Admin) | `PATCH` | `/api/v1/sma-testing/announcements/6b2e5bd1507a1a9b1bfe4fed` | `admin` | **200** | PASS | 126ms |
| 81 | 13. Announcements | Delete Pengumuman Dummy (Principal) | `DELETE` | `/api/v1/sma-testing/announcements/6b2e5bd1507a1a9b1bfe4fef` | `principal` | **200** | PASS | 143ms |
| 82 | 14. Principal Dashboard | Get Dashboard Summary (Principal) | `GET` | `/api/v1/sma-testing/principal/dashboard-summary?date=2026-12-25` | `principal` | **200** | PASS | 405ms |
| 83 | 15. Student Portal | Get Student Portal (Student) | `GET` | `/api/v1/sma-testing/student/portal` | `student` | **200** | PASS | 180ms |
| 84 | 16. Public Schedule | Get Public Schedule (Tanpa Auth) | `GET` | `/api/v1/sma-testing/public/schedule?page=1&limit=20` | `Publik` | **200** | PASS | 116ms |

---

## Detail Request & Response

### 0. Health Check

#### #1 — Root Health Check (PASS)
- **Endpoint:** `GET /`
- **Role / Auth:** `Publik`
- **Status:** `200` (expected: 200 / 201) · **Durasi:** 122 ms
- **Response Body:**
```json
{
  "message": "API Tenant SIMS Active"
}
```

### 1. Auth

#### #2 — Login Admin Testing (PASS)
- **Endpoint:** `POST /api/v1/sma-testing/auth/login`
- **Role / Auth:** `Publik`
- **Status:** `200` (expected: 200 / 201) · **Durasi:** 655 ms
- **Headers:**
```json
{
  "Content-Type": "application/json"
}
```
- **Request Body:**
```json
{
  "identifier": "admin_testing",
  "password": "010190"
}
```
- **Response Body:**
```json
{
  "success": true,
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1Ni...6YLmq64H4s",
    "refreshToken": "kCrxo_OEYJQZoLE8ft...RB9vzgu7r1",
    "user": {
      "id": "6b2e5bc4507a1a9b1bfe4fa0",
      "identifier": "admin_testing",
      "email": "admin.testing@sma-testing.sch.id",
      "role": "admin",
      "status": "active",
      "mustSetPassword": false
    }
  }
}
```

#### #3 — Get Profile Admin (Me) (PASS)
- **Endpoint:** `GET /api/v1/sma-testing/auth/me`
- **Role / Auth:** `admin`
- **Status:** `200` (expected: 200 / 201) · **Durasi:** 68 ms
- **Headers:**
```json
{
  "Authorization": "Bearer eyJhbGciOiJIUzI1...6YLmq64H4s"
}
```
- **Response Body:**
```json
{
  "success": true,
  "data": {
    "id": "6b2e5bc4507a1a9b1bfe4fa0",
    "identifier": "admin_testing",
    "email": "admin.testing@sma-testing.sch.id",
    "role": "admin",
    "status": "active",
    "mustSetPassword": false,
    "profile": null
  }
}
```

#### #4 — Refresh Token Admin (PASS)
- **Endpoint:** `POST /api/v1/sma-testing/auth/refresh`
- **Role / Auth:** `Publik`
- **Status:** `200` (expected: 200 / 201) · **Durasi:** 151 ms
- **Headers:**
```json
{
  "Content-Type": "application/json"
}
```
- **Request Body:**
```json
{
  "refreshToken": "kCrxo_OEYJQZoLE8fts_gr9uQ1JUq5C99AYPYOORlRbXwV_WiZ6NkvRB9vzgu7r1"
}
```
- **Response Body:**
```json
{
  "success": true,
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1Ni...6YLmq64H4s",
    "refreshToken": "FOLQkKT2MaKS_BvvHe...C52gp_g4Xi"
  }
}
```

#### #5 — Login Admin Sesi Logout Testing (PASS)
- **Endpoint:** `POST /api/v1/sma-testing/auth/login`
- **Role / Auth:** `Publik`
- **Status:** `200` (expected: 200 / 201) · **Durasi:** 237 ms
- **Catatan:** Sesi terpisah khusus untuk test logout.
- **Headers:**
```json
{
  "Content-Type": "application/json"
}
```
- **Request Body:**
```json
{
  "identifier": "admin_testing",
  "password": "010190"
}
```
- **Response Body:**
```json
{
  "success": true,
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1Ni...6YLmq64H4s",
    "refreshToken": "m0liLuKdpeaf_sKM0s...sMfRESODPn",
    "user": {
      "id": "6b2e5bc4507a1a9b1bfe4fa0",
      "identifier": "admin_testing",
      "email": "admin.testing@sma-testing.sch.id",
      "role": "admin",
      "status": "active",
      "mustSetPassword": false
    }
  }
}
```

#### #6 — Logout (Revoke Refresh Token) (PASS)
- **Endpoint:** `POST /api/v1/sma-testing/auth/logout`
- **Role / Auth:** `Publik`
- **Status:** `200` (expected: 200 / 201) · **Durasi:** 61 ms
- **Headers:**
```json
{
  "Content-Type": "application/json"
}
```
- **Request Body:**
```json
{
  "refreshToken": "m0liLuKdpeaf_sKM0stcLVrDDVTash9Up97q22NnYzaFQyuWPhrcPmsMfRESODPn"
}
```
- **Response Body:**
```json
{
  "success": true,
  "data": {
    "loggedOut": true
  }
}
```

#### #7 — Login Principal Testing (PASS)
- **Endpoint:** `POST /api/v1/sma-testing/auth/login`
- **Role / Auth:** `Publik`
- **Status:** `200` (expected: 200 / 201) · **Durasi:** 250 ms
- **Headers:**
```json
{
  "Content-Type": "application/json"
}
```
- **Request Body:**
```json
{
  "identifier": "principal_testing",
  "password": "020290"
}
```
- **Response Body:**
```json
{
  "success": true,
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1Ni...-vwPX8ifZs",
    "refreshToken": "nrkjcYdjqSlGDBy2y7...EYnSHOR_g0",
    "user": {
      "id": "6b2e5bc4507a1a9b1bfe4fa1",
      "identifier": "principal_testing",
      "email": "principal.testing@sma-testing.sch.id",
      "role": "principal",
      "status": "active",
      "mustSetPassword": false
    }
  }
}
```

#### #8 — Get Profile Principal (Me) (PASS)
- **Endpoint:** `GET /api/v1/sma-testing/auth/me`
- **Role / Auth:** `principal`
- **Status:** `200` (expected: 200 / 201) · **Durasi:** 58 ms
- **Headers:**
```json
{
  "Authorization": "Bearer eyJhbGciOiJIUzI1...-vwPX8ifZs"
}
```
- **Response Body:**
```json
{
  "success": true,
  "data": {
    "id": "6b2e5bc4507a1a9b1bfe4fa1",
    "identifier": "principal_testing",
    "email": "principal.testing@sma-testing.sch.id",
    "role": "principal",
    "status": "active",
    "mustSetPassword": false,
    "profile": null
  }
}
```

### 2. Academic Years

#### #9 — Tambah Tahun Ajaran Utama (testing) (PASS)
- **Endpoint:** `POST /api/v1/sma-testing/academic-years`
- **Role / Auth:** `admin`
- **Status:** `201` (expected: 200 / 201) · **Durasi:** 171 ms
- **Headers:**
```json
{
  "Content-Type": "application/json",
  "Authorization": "Bearer eyJhbGciOiJIUzI1...6YLmq64H4s"
}
```
- **Request Body:**
```json
{
  "year": "2026/2027",
  "activeSemester": "ganjil",
  "isActive": true
}
```
- **Response Body:**
```json
{
  "success": true,
  "data": {
    "id": "6b2e5bc6507a1a9b1bfe4fa9",
    "year": "2026/2027",
    "activeSemester": "ganjil",
    "isActive": true,
    "createdAt": "2026-12-25T12:04:22.235Z",
    "updatedAt": "2026-12-25T12:04:22.235Z"
  }
}
```

#### #10 — Tambah Tahun Ajaran Dummy (khusus DELETE) (PASS)
- **Endpoint:** `POST /api/v1/sma-testing/academic-years`
- **Role / Auth:** `admin`
- **Status:** `201` (expected: 200 / 201) · **Durasi:** 118 ms
- **Catatan:** Data dummy terpisah agar data utama tetap tersimpan.
- **Headers:**
```json
{
  "Content-Type": "application/json",
  "Authorization": "Bearer eyJhbGciOiJIUzI1...6YLmq64H4s"
}
```
- **Request Body:**
```json
{
  "year": "2099/2100",
  "activeSemester": "genap",
  "isActive": false
}
```
- **Response Body:**
```json
{
  "success": true,
  "data": {
    "id": "6b2e5bc6507a1a9b1bfe4fab",
    "year": "2099/2100",
    "activeSemester": "genap",
    "isActive": false,
    "createdAt": "2026-12-25T12:04:22.370Z",
    "updatedAt": "2026-12-25T12:04:22.370Z"
  }
}
```

#### #11 — List Tahun Ajaran (PASS)
- **Endpoint:** `GET /api/v1/sma-testing/academic-years?page=1&limit=20`
- **Role / Auth:** `admin`
- **Status:** `200` (expected: 200 / 201) · **Durasi:** 277 ms
- **Headers:**
```json
{
  "Authorization": "Bearer eyJhbGciOiJIUzI1...6YLmq64H4s"
}
```
- **Response Body:**
```json
{
  "success": true,
  "data": [
    {
      "id": "6b2e5bc6507a1a9b1bfe4fa9",
      "year": "2026/2027",
      "activeSemester": "ganjil",
      "isActive": true,
      "createdAt": "2026-12-25T12:04:22.235Z",
      "updatedAt": "2026-12-25T12:04:22.235Z"
    },
    {
      "id": "6b2e5bc6507a1a9b1bfe4fab",
      "year": "2099/2100",
      "activeSemester": "genap",
      "isActive": false,
      "createdAt": "2026-12-25T12:04:22.370Z",
      "updatedAt": "2026-12-25T12:04:22.370Z"
    }
  ],
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 2
  }
}
```

#### #12 — Update Tahun Ajaran Utama (PASS)
- **Endpoint:** `PATCH /api/v1/sma-testing/academic-years/6b2e5bc6507a1a9b1bfe4fa9`
- **Role / Auth:** `admin`
- **Status:** `200` (expected: 200 / 201) · **Durasi:** 157 ms
- **Headers:**
```json
{
  "Content-Type": "application/json",
  "Authorization": "Bearer eyJhbGciOiJIUzI1...6YLmq64H4s"
}
```
- **Request Body:**
```json
{
  "activeSemester": "ganjil",
  "isActive": true
}
```
- **Response Body:**
```json
{
  "success": true,
  "data": {
    "id": "6b2e5bc6507a1a9b1bfe4fa9",
    "year": "2026/2027",
    "activeSemester": "ganjil",
    "isActive": true,
    "createdAt": "2026-12-25T12:04:22.235Z",
    "updatedAt": "2026-12-25T12:04:22.801Z"
  }
}
```

#### #13 — Delete Tahun Ajaran Dummy (PASS)
- **Endpoint:** `DELETE /api/v1/sma-testing/academic-years/6b2e5bc6507a1a9b1bfe4fab`
- **Role / Auth:** `admin`
- **Status:** `200` (expected: 200 / 201) · **Durasi:** 150 ms
- **Headers:**
```json
{
  "Authorization": "Bearer eyJhbGciOiJIUzI1...6YLmq64H4s"
}
```
- **Response Body:**
```json
{
  "success": true,
  "data": {
    "deleted": true
  }
}
```

### 3. Subjects

#### #14 — Tambah Mata Pelajaran Utama (testing) (PASS)
- **Endpoint:** `POST /api/v1/sma-testing/subjects`
- **Role / Auth:** `admin`
- **Status:** `201` (expected: 200 / 201) · **Durasi:** 142 ms
- **Headers:**
```json
{
  "Content-Type": "application/json",
  "Authorization": "Bearer eyJhbGciOiJIUzI1...6YLmq64H4s"
}
```
- **Request Body:**
```json
{
  "code": "TST01",
  "name": "Matematika Testing"
}
```
- **Response Body:**
```json
{
  "success": true,
  "data": {
    "id": "6b2e5bc7507a1a9b1bfe4faf",
    "code": "TST01",
    "name": "Matematika Testing",
    "createdAt": "2026-12-25T12:04:23.075Z",
    "updatedAt": "2026-12-25T12:04:23.075Z"
  }
}
```

#### #15 — Tambah Mata Pelajaran Dummy (khusus DELETE) (PASS)
- **Endpoint:** `POST /api/v1/sma-testing/subjects`
- **Role / Auth:** `admin`
- **Status:** `201` (expected: 200 / 201) · **Durasi:** 113 ms
- **Headers:**
```json
{
  "Content-Type": "application/json",
  "Authorization": "Bearer eyJhbGciOiJIUzI1...6YLmq64H4s"
}
```
- **Request Body:**
```json
{
  "code": "TDEL01",
  "name": "Subject Testing Delete"
}
```
- **Response Body:**
```json
{
  "success": true,
  "data": {
    "id": "6b2e5bc7507a1a9b1bfe4fb1",
    "code": "TDEL01",
    "name": "Subject Testing Delete",
    "createdAt": "2026-12-25T12:04:23.213Z",
    "updatedAt": "2026-12-25T12:04:23.213Z"
  }
}
```

#### #16 — List Mata Pelajaran (PASS)
- **Endpoint:** `GET /api/v1/sma-testing/subjects?page=1&limit=20&search=testing`
- **Role / Auth:** `admin`
- **Status:** `200` (expected: 200 / 201) · **Durasi:** 60 ms
- **Headers:**
```json
{
  "Authorization": "Bearer eyJhbGciOiJIUzI1...6YLmq64H4s"
}
```
- **Response Body:**
```json
{
  "success": true,
  "data": [
    {
      "id": "6b2e5bc7507a1a9b1bfe4fb1",
      "code": "TDEL01",
      "name": "Subject Testing Delete",
      "createdAt": "2026-12-25T12:04:23.213Z",
      "updatedAt": "2026-12-25T12:04:23.213Z"
    },
    {
      "id": "6b2e5bc7507a1a9b1bfe4faf",
      "code": "TST01",
      "name": "Matematika Testing",
      "createdAt": "2026-12-25T12:04:23.075Z",
      "updatedAt": "2026-12-25T12:04:23.075Z"
    }
  ],
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 2
  }
}
```

#### #17 — Update Mata Pelajaran Utama (PASS)
- **Endpoint:** `PATCH /api/v1/sma-testing/subjects/6b2e5bc7507a1a9b1bfe4faf`
- **Role / Auth:** `admin`
- **Status:** `200` (expected: 200 / 201) · **Durasi:** 121 ms
- **Headers:**
```json
{
  "Content-Type": "application/json",
  "Authorization": "Bearer eyJhbGciOiJIUzI1...6YLmq64H4s"
}
```
- **Request Body:**
```json
{
  "name": "Matematika Testing Updated"
}
```
- **Response Body:**
```json
{
  "success": true,
  "data": {
    "id": "6b2e5bc7507a1a9b1bfe4faf",
    "code": "TST01",
    "name": "Matematika Testing Updated",
    "createdAt": "2026-12-25T12:04:23.075Z",
    "updatedAt": "2026-12-25T12:04:23.392Z"
  }
}
```

#### #18 — Delete Mata Pelajaran Dummy (PASS)
- **Endpoint:** `DELETE /api/v1/sma-testing/subjects/6b2e5bc7507a1a9b1bfe4fb1`
- **Role / Auth:** `admin`
- **Status:** `200` (expected: 200 / 201) · **Durasi:** 147 ms
- **Headers:**
```json
{
  "Authorization": "Bearer eyJhbGciOiJIUzI1...6YLmq64H4s"
}
```
- **Response Body:**
```json
{
  "success": true,
  "data": {
    "deleted": true
  }
}
```

### 4. Teachers

#### #19 — Tambah Guru Utama (testing) (PASS)
- **Endpoint:** `POST /api/v1/sma-testing/teachers`
- **Role / Auth:** `admin`
- **Status:** `201` (expected: 200 / 201) · **Durasi:** 379 ms
- **Headers:**
```json
{
  "Content-Type": "application/json",
  "Authorization": "Bearer eyJhbGciOiJIUzI1...6YLmq64H4s"
}
```
- **Request Body:**
```json
{
  "nip": "19900101TESTING01",
  "email": "guru.testing@sma-testing.sch.id",
  "name": "Guru Testing",
  "subjectIds": [
    "6b2e5bc7507a1a9b1bfe4faf"
  ],
  "tanggal_lahir": "150590"
}
```
- **Response Body:**
```json
{
  "success": true,
  "data": {
    "id": "6b2e5bc7507a1a9b1bfe4fb6",
    "userId": "6b2e5bc7507a1a9b1bfe4fb5",
    "nip": "19900101TESTING01",
    "email": "guru.testing@sma-testing.sch.id",
    "identifier": "19900101TESTING01",
    "status": "active",
    "name": "Guru Testing",
    "subjectIds": [
      "6b2e5bc7507a1a9b1bfe4faf"
    ],
    "tanggal_lahir": "150590",
    "createdAt": "2026-12-25T12:04:23.715Z",
    "updatedAt": "2026-12-25T12:04:23.715Z"
  }
}
```

#### #20 — Tambah Guru Dummy (khusus DELETE) (PASS)
- **Endpoint:** `POST /api/v1/sma-testing/teachers`
- **Role / Auth:** `admin`
- **Status:** `201` (expected: 200 / 201) · **Durasi:** 342 ms
- **Headers:**
```json
{
  "Content-Type": "application/json",
  "Authorization": "Bearer eyJhbGciOiJIUzI1...6YLmq64H4s"
}
```
- **Request Body:**
```json
{
  "nip": "19900101TESTING99",
  "email": "guru.delete.testing@sma-testing.sch.id",
  "name": "Guru Testing Delete",
  "subjectIds": [],
  "tanggal_lahir": "160590"
}
```
- **Response Body:**
```json
{
  "success": true,
  "data": {
    "id": "6b2e5bc8507a1a9b1bfe4fb9",
    "userId": "6b2e5bc8507a1a9b1bfe4fb8",
    "nip": "19900101TESTING99",
    "email": "guru.delete.testing@sma-testing.sch.id",
    "identifier": "19900101TESTING99",
    "status": "active",
    "name": "Guru Testing Delete",
    "subjectIds": [],
    "tanggal_lahir": "160590",
    "createdAt": "2026-12-25T12:04:24.065Z",
    "updatedAt": "2026-12-25T12:04:24.065Z"
  }
}
```

#### #21 — List Guru (PASS)
- **Endpoint:** `GET /api/v1/sma-testing/teachers?page=1&limit=20&search=testing`
- **Role / Auth:** `admin`
- **Status:** `200` (expected: 200 / 201) · **Durasi:** 86 ms
- **Headers:**
```json
{
  "Authorization": "Bearer eyJhbGciOiJIUzI1...6YLmq64H4s"
}
```
- **Response Body:**
```json
{
  "success": true,
  "data": [
    {
      "id": "6b2e5bc7507a1a9b1bfe4fb6",
      "userId": "6b2e5bc7507a1a9b1bfe4fb5",
      "nip": "19900101TESTING01",
      "email": "guru.testing@sma-testing.sch.id",
      "identifier": "19900101TESTING01",
      "status": "active",
      "name": "Guru Testing",
      "subjectIds": [
        "6b2e5bc7507a1a9b1bfe4faf"
      ],
      "tanggal_lahir": "150590",
      "createdAt": "2026-12-25T12:04:23.715Z",
      "updatedAt": "2026-12-25T12:04:23.715Z"
    },
    {
      "id": "6b2e5bc8507a1a9b1bfe4fb9",
      "userId": "6b2e5bc8507a1a9b1bfe4fb8",
      "nip": "19900101TESTING99",
      "email": "guru.delete.testing@sma-testing.sch.id",
      "identifier": "19900101TESTING99",
      "status": "active",
      "name": "Guru Testing Delete",
      "subjectIds": [],
      "tanggal_lahir": "160590",
      "createdAt": "2026-12-25T12:04:24.065Z",
      "updatedAt": "2026-12-25T12:04:24.065Z"
    }
  ],
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 2
  }
}
```

#### #22 — Detail Guru Utama (PASS)
- **Endpoint:** `GET /api/v1/sma-testing/teachers/6b2e5bc7507a1a9b1bfe4fb6`
- **Role / Auth:** `admin`
- **Status:** `200` (expected: 200 / 201) · **Durasi:** 85 ms
- **Headers:**
```json
{
  "Authorization": "Bearer eyJhbGciOiJIUzI1...6YLmq64H4s"
}
```
- **Response Body:**
```json
{
  "success": true,
  "data": {
    "id": "6b2e5bc7507a1a9b1bfe4fb6",
    "userId": "6b2e5bc7507a1a9b1bfe4fb5",
    "nip": "19900101TESTING01",
    "email": "guru.testing@sma-testing.sch.id",
    "identifier": "19900101TESTING01",
    "status": "active",
    "name": "Guru Testing",
    "subjectIds": [
      "6b2e5bc7507a1a9b1bfe4faf"
    ],
    "tanggal_lahir": "150590",
    "createdAt": "2026-12-25T12:04:23.715Z",
    "updatedAt": "2026-12-25T12:04:23.715Z"
  }
}
```

#### #23 — Update Guru Utama (PASS)
- **Endpoint:** `PATCH /api/v1/sma-testing/teachers/6b2e5bc7507a1a9b1bfe4fb6`
- **Role / Auth:** `admin`
- **Status:** `200` (expected: 200 / 201) · **Durasi:** 172 ms
- **Headers:**
```json
{
  "Content-Type": "application/json",
  "Authorization": "Bearer eyJhbGciOiJIUzI1...6YLmq64H4s"
}
```
- **Request Body:**
```json
{
  "name": "Guru Testing Updated"
}
```
- **Response Body:**
```json
{
  "success": true,
  "data": {
    "id": "6b2e5bc7507a1a9b1bfe4fb6",
    "userId": "6b2e5bc7507a1a9b1bfe4fb5",
    "nip": "19900101TESTING01",
    "email": "guru.testing@sma-testing.sch.id",
    "identifier": "19900101TESTING01",
    "status": "active",
    "name": "Guru Testing Updated",
    "subjectIds": [
      "6b2e5bc7507a1a9b1bfe4faf"
    ],
    "tanggal_lahir": "150590",
    "createdAt": "2026-12-25T12:04:23.715Z",
    "updatedAt": "2026-12-25T12:04:24.579Z"
  }
}
```

#### #24 — Delete Guru Dummy (PASS)
- **Endpoint:** `DELETE /api/v1/sma-testing/teachers/6b2e5bc8507a1a9b1bfe4fb9`
- **Role / Auth:** `admin`
- **Status:** `200` (expected: 200 / 201) · **Durasi:** 173 ms
- **Headers:**
```json
{
  "Authorization": "Bearer eyJhbGciOiJIUzI1...6YLmq64H4s"
}
```
- **Response Body:**
```json
{
  "success": true,
  "data": {
    "deleted": true
  }
}
```

### 5. Students

#### #25 — Tambah Siswa Utama (testing) (PASS)
- **Endpoint:** `POST /api/v1/sma-testing/students`
- **Role / Auth:** `admin`
- **Status:** `201` (expected: 200 / 201) · **Durasi:** 340 ms
- **Headers:**
```json
{
  "Content-Type": "application/json",
  "Authorization": "Bearer eyJhbGciOiJIUzI1...6YLmq64H4s"
}
```
- **Request Body:**
```json
{
  "nisn": "9900112201",
  "name": "Siswa Testing",
  "gender": "L",
  "status": "active",
  "tanggal_lahir": "101008"
}
```
- **Response Body:**
```json
{
  "success": true,
  "data": {
    "id": "6b2e5bc9507a1a9b1bfe4fbe",
    "userId": "6b2e5bc9507a1a9b1bfe4fbd",
    "nisn": "9900112201",
    "name": "Siswa Testing",
    "gender": "L",
    "status": "active",
    "tanggal_lahir": "101008",
    "createdAt": "2026-12-25T12:04:24.923Z",
    "updatedAt": "2026-12-25T12:04:24.923Z"
  }
}
```

#### #26 — Tambah Siswa Dummy (khusus DELETE) (PASS)
- **Endpoint:** `POST /api/v1/sma-testing/students`
- **Role / Auth:** `admin`
- **Status:** `201` (expected: 200 / 201) · **Durasi:** 319 ms
- **Headers:**
```json
{
  "Content-Type": "application/json",
  "Authorization": "Bearer eyJhbGciOiJIUzI1...6YLmq64H4s"
}
```
- **Request Body:**
```json
{
  "nisn": "9900112299",
  "name": "Siswa Testing Delete",
  "gender": "P",
  "status": "active",
  "tanggal_lahir": "111008"
}
```
- **Response Body:**
```json
{
  "success": true,
  "data": {
    "id": "6b2e5bc9507a1a9b1bfe4fc1",
    "userId": "6b2e5bc9507a1a9b1bfe4fc0",
    "nisn": "9900112299",
    "name": "Siswa Testing Delete",
    "gender": "P",
    "status": "active",
    "tanggal_lahir": "111008",
    "createdAt": "2026-12-25T12:04:25.263Z",
    "updatedAt": "2026-12-25T12:04:25.263Z"
  }
}
```

#### #27 — List Siswa (PASS)
- **Endpoint:** `GET /api/v1/sma-testing/students?page=1&limit=20&search=testing`
- **Role / Auth:** `admin`
- **Status:** `200` (expected: 200 / 201) · **Durasi:** 59 ms
- **Headers:**
```json
{
  "Authorization": "Bearer eyJhbGciOiJIUzI1...6YLmq64H4s"
}
```
- **Response Body:**
```json
{
  "success": true,
  "data": [
    {
      "id": "6b2e5bc9507a1a9b1bfe4fbe",
      "userId": "6b2e5bc9507a1a9b1bfe4fbd",
      "nisn": "9900112201",
      "name": "Siswa Testing",
      "gender": "L",
      "status": "active",
      "tanggal_lahir": "101008",
      "createdAt": "2026-12-25T12:04:24.923Z",
      "updatedAt": "2026-12-25T12:04:24.923Z"
    },
    {
      "id": "6b2e5bc9507a1a9b1bfe4fc1",
      "userId": "6b2e5bc9507a1a9b1bfe4fc0",
      "nisn": "9900112299",
      "name": "Siswa Testing Delete",
      "gender": "P",
      "status": "active",
      "tanggal_lahir": "111008",
      "createdAt": "2026-12-25T12:04:25.263Z",
      "updatedAt": "2026-12-25T12:04:25.263Z"
    }
  ],
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 2
  }
}
```

#### #28 — Detail Siswa Utama (PASS)
- **Endpoint:** `GET /api/v1/sma-testing/students/6b2e5bc9507a1a9b1bfe4fbe`
- **Role / Auth:** `admin`
- **Status:** `200` (expected: 200 / 201) · **Durasi:** 60 ms
- **Headers:**
```json
{
  "Authorization": "Bearer eyJhbGciOiJIUzI1...6YLmq64H4s"
}
```
- **Response Body:**
```json
{
  "success": true,
  "data": {
    "id": "6b2e5bc9507a1a9b1bfe4fbe",
    "userId": "6b2e5bc9507a1a9b1bfe4fbd",
    "nisn": "9900112201",
    "name": "Siswa Testing",
    "gender": "L",
    "status": "active",
    "tanggal_lahir": "101008",
    "createdAt": "2026-12-25T12:04:24.923Z",
    "updatedAt": "2026-12-25T12:04:24.923Z"
  }
}
```

#### #29 — Update Siswa Utama (PASS)
- **Endpoint:** `PATCH /api/v1/sma-testing/students/6b2e5bc9507a1a9b1bfe4fbe`
- **Role / Auth:** `admin`
- **Status:** `200` (expected: 200 / 201) · **Durasi:** 124 ms
- **Headers:**
```json
{
  "Content-Type": "application/json",
  "Authorization": "Bearer eyJhbGciOiJIUzI1...6YLmq64H4s"
}
```
- **Request Body:**
```json
{
  "name": "Siswa Testing Updated"
}
```
- **Response Body:**
```json
{
  "success": true,
  "data": {
    "id": "6b2e5bc9507a1a9b1bfe4fbe",
    "userId": "6b2e5bc9507a1a9b1bfe4fbd",
    "nisn": "9900112201",
    "name": "Siswa Testing Updated",
    "gender": "L",
    "status": "active",
    "tanggal_lahir": "101008",
    "createdAt": "2026-12-25T12:04:24.923Z",
    "updatedAt": "2026-12-25T12:04:25.683Z"
  }
}
```

#### #30 — Delete Siswa Dummy (PASS)
- **Endpoint:** `DELETE /api/v1/sma-testing/students/6b2e5bc9507a1a9b1bfe4fc1`
- **Role / Auth:** `admin`
- **Status:** `200` (expected: 200 / 201) · **Durasi:** 179 ms
- **Headers:**
```json
{
  "Authorization": "Bearer eyJhbGciOiJIUzI1...6YLmq64H4s"
}
```
- **Response Body:**
```json
{
  "success": true,
  "data": {
    "deleted": true
  }
}
```

### 6. Classes

#### #31 — Tambah Kelas Utama (testing) (PASS)
- **Endpoint:** `POST /api/v1/sma-testing/classes`
- **Role / Auth:** `admin`
- **Status:** `201` (expected: 200 / 201) · **Durasi:** 150 ms
- **Headers:**
```json
{
  "Content-Type": "application/json",
  "Authorization": "Bearer eyJhbGciOiJIUzI1...6YLmq64H4s"
}
```
- **Request Body:**
```json
{
  "name": "X Testing 1",
  "grade": "10",
  "major": "IPA Testing",
  "academicYearId": "6b2e5bc6507a1a9b1bfe4fa9"
}
```
- **Response Body:**
```json
{
  "success": true,
  "data": {
    "id": "6b2e5bc9507a1a9b1bfe4fc5",
    "name": "X Testing 1",
    "grade": "10",
    "major": "IPA Testing",
    "academicYearId": "6b2e5bc6507a1a9b1bfe4fa9",
    "homeroomTeacherId": null,
    "createdAt": "2026-12-25T12:04:25.984Z",
    "updatedAt": "2026-12-25T12:04:25.984Z"
  }
}
```

#### #32 — Tambah Kelas Dummy (khusus DELETE) (PASS)
- **Endpoint:** `POST /api/v1/sma-testing/classes`
- **Role / Auth:** `admin`
- **Status:** `201` (expected: 200 / 201) · **Durasi:** 144 ms
- **Headers:**
```json
{
  "Content-Type": "application/json",
  "Authorization": "Bearer eyJhbGciOiJIUzI1...6YLmq64H4s"
}
```
- **Request Body:**
```json
{
  "name": "X Testing Delete",
  "grade": "10",
  "major": "IPS Testing",
  "academicYearId": "6b2e5bc6507a1a9b1bfe4fa9"
}
```
- **Response Body:**
```json
{
  "success": true,
  "data": {
    "id": "6b2e5bca507a1a9b1bfe4fc7",
    "name": "X Testing Delete",
    "grade": "10",
    "major": "IPS Testing",
    "academicYearId": "6b2e5bc6507a1a9b1bfe4fa9",
    "homeroomTeacherId": null,
    "createdAt": "2026-12-25T12:04:26.159Z",
    "updatedAt": "2026-12-25T12:04:26.159Z"
  }
}
```

#### #33 — List Kelas (PASS)
- **Endpoint:** `GET /api/v1/sma-testing/classes?page=1&limit=20&search=testing`
- **Role / Auth:** `admin`
- **Status:** `200` (expected: 200 / 201) · **Durasi:** 61 ms
- **Headers:**
```json
{
  "Authorization": "Bearer eyJhbGciOiJIUzI1...6YLmq64H4s"
}
```
- **Response Body:**
```json
{
  "success": true,
  "data": [
    {
      "id": "6b2e5bc9507a1a9b1bfe4fc5",
      "name": "X Testing 1",
      "grade": "10",
      "major": "IPA Testing",
      "academicYearId": "6b2e5bc6507a1a9b1bfe4fa9",
      "homeroomTeacherId": null,
      "createdAt": "2026-12-25T12:04:25.984Z",
      "updatedAt": "2026-12-25T12:04:25.984Z"
    },
    {
      "id": "6b2e5bca507a1a9b1bfe4fc7",
      "name": "X Testing Delete",
      "grade": "10",
      "major": "IPS Testing",
      "academicYearId": "6b2e5bc6507a1a9b1bfe4fa9",
      "homeroomTeacherId": null,
      "createdAt": "2026-12-25T12:04:26.159Z",
      "updatedAt": "2026-12-25T12:04:26.159Z"
    }
  ],
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 2
  }
}
```

#### #34 — Update Kelas Utama (PASS)
- **Endpoint:** `PATCH /api/v1/sma-testing/classes/6b2e5bc9507a1a9b1bfe4fc5`
- **Role / Auth:** `admin`
- **Status:** `200` (expected: 200 / 201) · **Durasi:** 126 ms
- **Headers:**
```json
{
  "Content-Type": "application/json",
  "Authorization": "Bearer eyJhbGciOiJIUzI1...6YLmq64H4s"
}
```
- **Request Body:**
```json
{
  "major": "IPA Testing Updated"
}
```
- **Response Body:**
```json
{
  "success": true,
  "data": {
    "id": "6b2e5bc9507a1a9b1bfe4fc5",
    "name": "X Testing 1",
    "grade": "10",
    "major": "IPA Testing Updated",
    "academicYearId": "6b2e5bc6507a1a9b1bfe4fa9",
    "homeroomTeacherId": null,
    "createdAt": "2026-12-25T12:04:25.984Z",
    "updatedAt": "2026-12-25T12:04:26.346Z"
  }
}
```

#### #35 — Set Wali Kelas (PASS)
- **Endpoint:** `PUT /api/v1/sma-testing/classes/6b2e5bc9507a1a9b1bfe4fc5/homeroom`
- **Role / Auth:** `admin`
- **Status:** `200` (expected: 200 / 201) · **Durasi:** 151 ms
- **Headers:**
```json
{
  "Content-Type": "application/json",
  "Authorization": "Bearer eyJhbGciOiJIUzI1...6YLmq64H4s"
}
```
- **Request Body:**
```json
{
  "homeroomTeacherId": "6b2e5bc7507a1a9b1bfe4fb6"
}
```
- **Response Body:**
```json
{
  "success": true,
  "data": {
    "id": "6b2e5bc9507a1a9b1bfe4fc5",
    "name": "X Testing 1",
    "grade": "10",
    "major": "IPA Testing Updated",
    "academicYearId": "6b2e5bc6507a1a9b1bfe4fa9",
    "homeroomTeacherId": "6b2e5bc7507a1a9b1bfe4fb6",
    "createdAt": "2026-12-25T12:04:25.984Z",
    "updatedAt": "2026-12-25T12:04:26.495Z"
  }
}
```

#### #36 — Daftarkan Siswa ke Kelas (Enroll) (PASS)
- **Endpoint:** `POST /api/v1/sma-testing/classes/6b2e5bc9507a1a9b1bfe4fc5/students`
- **Role / Auth:** `admin`
- **Status:** `201` (expected: 200 / 201) · **Durasi:** 201 ms
- **Headers:**
```json
{
  "Content-Type": "application/json",
  "Authorization": "Bearer eyJhbGciOiJIUzI1...6YLmq64H4s"
}
```
- **Request Body:**
```json
{
  "studentIds": [
    "6b2e5bc9507a1a9b1bfe4fbe"
  ]
}
```
- **Response Body:**
```json
{
  "success": true,
  "data": {
    "classId": "6b2e5bc9507a1a9b1bfe4fc5",
    "academicYearId": "6b2e5bc6507a1a9b1bfe4fa9",
    "enrolledCount": 1,
    "studentIds": [
      "6b2e5bc9507a1a9b1bfe4fbe"
    ]
  }
}
```

#### #37 — List Siswa dalam Kelas (PASS)
- **Endpoint:** `GET /api/v1/sma-testing/classes/6b2e5bc9507a1a9b1bfe4fc5/students?page=1&limit=20`
- **Role / Auth:** `admin`
- **Status:** `200` (expected: 200 / 201) · **Durasi:** 115 ms
- **Headers:**
```json
{
  "Authorization": "Bearer eyJhbGciOiJIUzI1...6YLmq64H4s"
}
```
- **Response Body:**
```json
{
  "success": true,
  "data": [
    {
      "id": "6b2e5bc9507a1a9b1bfe4fbe",
      "userId": "6b2e5bc9507a1a9b1bfe4fbd",
      "nisn": "9900112201",
      "name": "Siswa Testing Updated",
      "gender": "L",
      "status": "active",
      "tanggal_lahir": "101008"
    }
  ],
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 1
  }
}
```

#### #38 — Delete Kelas Dummy (PASS)
- **Endpoint:** `DELETE /api/v1/sma-testing/classes/6b2e5bca507a1a9b1bfe4fc7`
- **Role / Auth:** `admin`
- **Status:** `200` (expected: 200 / 201) · **Durasi:** 145 ms
- **Headers:**
```json
{
  "Authorization": "Bearer eyJhbGciOiJIUzI1...6YLmq64H4s"
}
```
- **Response Body:**
```json
{
  "success": true,
  "data": {
    "deleted": true
  }
}
```

### 7. Accounts

#### #39 — List Akun User (PASS)
- **Endpoint:** `GET /api/v1/sma-testing/accounts?page=1&limit=20`
- **Role / Auth:** `admin`
- **Status:** `200` (expected: 200 / 201) · **Durasi:** 64 ms
- **Headers:**
```json
{
  "Authorization": "Bearer eyJhbGciOiJIUzI1...6YLmq64H4s"
}
```
- **Response Body:**
```json
{
  "success": true,
  "data": [
    {
      "id": "6b2e5bc9507a1a9b1bfe4fbd",
      "identifier": "9900112201",
      "email": null,
      "role": "student",
      "status": "active",
      "mustSetPassword": false,
      "createdAt": "2026-12-25T12:04:24.923Z",
      "updatedAt": "2026-12-25T12:04:24.923Z"
    },
    {
      "id": "6b2e5bc7507a1a9b1bfe4fb5",
      "identifier": "19900101TESTING01",
      "email": "guru.testing@sma-testing.sch.id",
      "role": "teacher",
      "status": "active",
      "mustSetPassword": false,
      "createdAt": "2026-12-25T12:04:23.715Z",
      "updatedAt": "2026-12-25T12:04:23.715Z"
    },
    {
      "id": "6b2e5bc4507a1a9b1bfe4fa0",
      "identifier": "admin_testing",
      "email": "admin.testing@sma-testing.sch.id",
      "role": "admin",
      "status": "active",
      "mustSetPassword": false,
      "createdAt": "2026-12-25T12:04:20.071Z",
      "updatedAt": "2026-12-25T12:04:20.071Z"
    },
    {
      "id": "6b2e5bc4507a1a9b1bfe4fa1",
      "identifier": "principal_testing",
      "email": "principal.testing@sma-testing.sch.id",
      "role": "principal",
      "status": "active",
      "mustSetPassword": false,
      "createdAt": "2026-12-25T12:04:20.071Z",
      "updatedAt": "2026-12-25T12:04:20.071Z"
    }
  ],
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 4
  }
}
```

#### #40 — Update Akun Siswa Testing (PASS)
- **Endpoint:** `PATCH /api/v1/sma-testing/accounts/6b2e5bc9507a1a9b1bfe4fbd`
- **Role / Auth:** `admin`
- **Status:** `200` (expected: 200 / 201) · **Durasi:** 200 ms
- **Headers:**
```json
{
  "Content-Type": "application/json",
  "Authorization": "Bearer eyJhbGciOiJIUzI1...6YLmq64H4s"
}
```
- **Request Body:**
```json
{
  "email": "siswa.testing@sma-testing.sch.id",
  "status": "active"
}
```
- **Response Body:**
```json
{
  "success": true,
  "data": {
    "id": "6b2e5bc9507a1a9b1bfe4fbd",
    "identifier": "9900112201",
    "email": "siswa.testing@sma-testing.sch.id",
    "role": "student",
    "status": "active",
    "mustSetPassword": false,
    "createdAt": "2026-12-25T12:04:24.923Z",
    "updatedAt": "2026-12-25T12:04:27.177Z"
  }
}
```

#### #41 — Bulk Action Akun (activate) (PASS)
- **Endpoint:** `POST /api/v1/sma-testing/accounts/bulk`
- **Role / Auth:** `admin`
- **Status:** `200` (expected: 200 / 201) · **Durasi:** 150 ms
- **Headers:**
```json
{
  "Content-Type": "application/json",
  "Authorization": "Bearer eyJhbGciOiJIUzI1...6YLmq64H4s"
}
```
- **Request Body:**
```json
{
  "ids": [
    "6b2e5bc9507a1a9b1bfe4fbd"
  ],
  "action": "activate"
}
```
- **Response Body:**
```json
{
  "success": true,
  "data": {
    "action": "activate",
    "requestedCount": 1,
    "affectedCount": 1
  }
}
```

### 1. Auth

#### #42 — Login Guru Testing (PASS)
- **Endpoint:** `POST /api/v1/sma-testing/auth/login`
- **Role / Auth:** `Publik`
- **Status:** `200` (expected: 200 / 201) · **Durasi:** 311 ms
- **Headers:**
```json
{
  "Content-Type": "application/json"
}
```
- **Request Body:**
```json
{
  "identifier": "guru.testing@sma-testing.sch.id",
  "password": "150590"
}
```
- **Response Body:**
```json
{
  "success": true,
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1Ni...vCiISPt_ww",
    "refreshToken": "xazOo6aTWq6ON8ILFx...b8bZkFa2yE",
    "user": {
      "id": "6b2e5bc7507a1a9b1bfe4fb5",
      "identifier": "19900101TESTING01",
      "email": "guru.testing@sma-testing.sch.id",
      "role": "teacher",
      "status": "active",
      "mustSetPassword": false
    }
  }
}
```

#### #43 — First Login Change Password Guru (PASS)
- **Endpoint:** `POST /api/v1/sma-testing/auth/first-login-change`
- **Role / Auth:** `teacher`
- **Status:** `200` (expected: 200 / 201) · **Durasi:** 488 ms
- **Headers:**
```json
{
  "Content-Type": "application/json",
  "Authorization": "Bearer eyJhbGciOiJIUzI1...vCiISPt_ww"
}
```
- **Request Body:**
```json
{
  "currentPassword": "150590",
  "newPassword": "150591"
}
```
- **Response Body:**
```json
{
  "success": true,
  "data": {
    "changed": true
  }
}
```

#### #44 — Login Ulang Guru (Password Baru) (PASS)
- **Endpoint:** `POST /api/v1/sma-testing/auth/login`
- **Role / Auth:** `Publik`
- **Status:** `200` (expected: 200 / 201) · **Durasi:** 316 ms
- **Headers:**
```json
{
  "Content-Type": "application/json"
}
```
- **Request Body:**
```json
{
  "identifier": "guru.testing@sma-testing.sch.id",
  "password": "150591"
}
```
- **Response Body:**
```json
{
  "success": true,
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1Ni...DxmAHDGHDs",
    "refreshToken": "a66YBqfpvf-BwmMGwN...L50tezBaYE",
    "user": {
      "id": "6b2e5bc7507a1a9b1bfe4fb5",
      "identifier": "19900101TESTING01",
      "email": "guru.testing@sma-testing.sch.id",
      "role": "teacher",
      "status": "active",
      "mustSetPassword": false
    }
  }
}
```

#### #45 — Login Siswa Testing (PASS)
- **Endpoint:** `POST /api/v1/sma-testing/auth/login`
- **Role / Auth:** `Publik`
- **Status:** `200` (expected: 200 / 201) · **Durasi:** 284 ms
- **Headers:**
```json
{
  "Content-Type": "application/json"
}
```
- **Request Body:**
```json
{
  "identifier": "9900112201",
  "password": "101008"
}
```
- **Response Body:**
```json
{
  "success": true,
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1Ni...TSyCDzL8ZY",
    "refreshToken": "hFZAeKakmtsQZUzhfx...heo-Ag-lhU",
    "user": {
      "id": "6b2e5bc9507a1a9b1bfe4fbd",
      "identifier": "9900112201",
      "email": "siswa.testing@sma-testing.sch.id",
      "role": "student",
      "status": "active",
      "mustSetPassword": false
    }
  }
}
```

#### #46 — First Login Change Password Siswa (PASS)
- **Endpoint:** `POST /api/v1/sma-testing/auth/first-login-change`
- **Role / Auth:** `student`
- **Status:** `200` (expected: 200 / 201) · **Durasi:** 594 ms
- **Headers:**
```json
{
  "Content-Type": "application/json",
  "Authorization": "Bearer eyJhbGciOiJIUzI1...TSyCDzL8ZY"
}
```
- **Request Body:**
```json
{
  "currentPassword": "101008",
  "newPassword": "101009"
}
```
- **Response Body:**
```json
{
  "success": true,
  "data": {
    "changed": true
  }
}
```

#### #47 — Login Ulang Siswa (Password Baru) (PASS)
- **Endpoint:** `POST /api/v1/sma-testing/auth/login`
- **Role / Auth:** `Publik`
- **Status:** `200` (expected: 200 / 201) · **Durasi:** 330 ms
- **Headers:**
```json
{
  "Content-Type": "application/json"
}
```
- **Request Body:**
```json
{
  "identifier": "9900112201",
  "password": "101009"
}
```
- **Response Body:**
```json
{
  "success": true,
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1Ni...s_cKsz5Brg",
    "refreshToken": "YG0SBnGVqXrNmufGRy...Er5xSl1kx2",
    "user": {
      "id": "6b2e5bc9507a1a9b1bfe4fbd",
      "identifier": "9900112201",
      "email": "siswa.testing@sma-testing.sch.id",
      "role": "student",
      "status": "active",
      "mustSetPassword": false
    }
  }
}
```

### 8. Invoices

#### #48 — List Invoice Sekolah (PASS)
- **Endpoint:** `GET /api/v1/sma-testing/invoices?page=1&limit=20`
- **Role / Auth:** `admin`
- **Status:** `200` (expected: 200 / 201) · **Durasi:** 59 ms
- **Headers:**
```json
{
  "Authorization": "Bearer eyJhbGciOiJIUzI1...6YLmq64H4s"
}
```
- **Response Body:**
```json
{
  "success": true,
  "data": [
    {
      "id": "6b2d16697d43627f2158a4ff",
      "schoolId": "6b2d16687d43627f2158a4fe",
      "number": "INV/SIMS/2026/12/0006",
      "schoolName": "SMA TESTING",
      "billingCycle": "yearly",
      "discountPercent": 15,
      "taxPercent": 11,
      "items": [
        {
          "moduleId": "core",
          "name": "Data Induk Siswa & Guru (Inti)",
          "unitPrice": 350000,
          "type": "monthly",
          "amount": 3570000
        },
        {
          "moduleId": "schedule",
          "name": "Jadwal Pelajaran Terpusat",
          "unitPrice": 150000,
          "type": "monthly",
          "amount": 1530000
        },
        {
          "moduleId": "attendance",
          "name": "Absensi Digital & Rekap",
          "unitPrice": 150000,
          "type": "monthly",
          "amount": 1530000
        },
        {
          "moduleId": "grading",
          "name": "Penilaian, Leger & Rapor",
          "unitPrice": 200000,
          "type": "monthly",
          "amount": 2040000
        },
        {
          "moduleId": "mobile",
          "name": "Portal Siswa Mobile",
          "unitPrice": 200000,
          "type": "monthly",
          "amount": 2040000
        },
        {
          "moduleId": "dapodik",
          "name": "Pendampingan Migrasi Dapodik",
          "unitPrice": 500000,
          "type": "one_time",
          "amount": 500000
        },
        {
          "moduleId": "homeroom_account",
          "name": "Manajemen Wali Kelas & Akun",
          "unitPrice": 150000,
          "type": "monthly",
          "amount": 1530000
        }
      ],
      "subtotal": 12740000,
      "tax": 1401400,
      "total": 14141400,
      "status": "paid",
      "issuedDate": "2026-12-24",
      "issuedAt": "2026-12-24T12:56:08.699Z",
      "dueDate": "2027-01-07",
      "paidAt": "2026-12-24T00:00:00.000Z",
      "paidDate": "2026-12-24",
      "createdAt": "2026-12-24T12:56:08.699Z",
      "updatedAt": "2026-12-24T13:24:54.295Z"
    }
  ],
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 1
  }
}
```

#### #49 — Detail Invoice Sekolah (PASS)
- **Endpoint:** `GET /api/v1/sma-testing/invoices/6b2d16697d43627f2158a4ff`
- **Role / Auth:** `admin`
- **Status:** `200` (expected: 200 / 201) · **Durasi:** 76 ms
- **Headers:**
```json
{
  "Authorization": "Bearer eyJhbGciOiJIUzI1...6YLmq64H4s"
}
```
- **Response Body:**
```json
{
  "success": true,
  "data": {
    "id": "6b2d16697d43627f2158a4ff",
    "schoolId": "6b2d16687d43627f2158a4fe",
    "number": "INV/SIMS/2026/12/0006",
    "schoolName": "SMA TESTING",
    "billingCycle": "yearly",
    "discountPercent": 15,
    "taxPercent": 11,
    "items": [
      {
        "moduleId": "core",
        "name": "Data Induk Siswa & Guru (Inti)",
        "unitPrice": 350000,
        "type": "monthly",
        "amount": 3570000
      },
      {
        "moduleId": "schedule",
        "name": "Jadwal Pelajaran Terpusat",
        "unitPrice": 150000,
        "type": "monthly",
        "amount": 1530000
      },
      {
        "moduleId": "attendance",
        "name": "Absensi Digital & Rekap",
        "unitPrice": 150000,
        "type": "monthly",
        "amount": 1530000
      },
      {
        "moduleId": "grading",
        "name": "Penilaian, Leger & Rapor",
        "unitPrice": 200000,
        "type": "monthly",
        "amount": 2040000
      },
      {
        "moduleId": "mobile",
        "name": "Portal Siswa Mobile",
        "unitPrice": 200000,
        "type": "monthly",
        "amount": 2040000
      },
      {
        "moduleId": "dapodik",
        "name": "Pendampingan Migrasi Dapodik",
        "unitPrice": 500000,
        "type": "one_time",
        "amount": 500000
      },
      {
        "moduleId": "homeroom_account",
        "name": "Manajemen Wali Kelas & Akun",
        "unitPrice": 150000,
        "type": "monthly",
        "amount": 1530000
      }
    ],
    "subtotal": 12740000,
    "tax": 1401400,
    "total": 14141400,
    "status": "paid",
    "issuedDate": "2026-12-24",
    "issuedAt": "2026-12-24T12:56:08.699Z",
    "dueDate": "2027-01-07",
    "paidAt": "2026-12-24T00:00:00.000Z",
    "paidDate": "2026-12-24",
    "createdAt": "2026-12-24T12:56:08.699Z",
    "updatedAt": "2026-12-24T13:24:54.295Z"
  }
}
```

### 9. Schedules

#### #50 — Tambah Jadwal Utama (testing) (PASS)
- **Endpoint:** `POST /api/v1/sma-testing/schedules`
- **Role / Auth:** `admin`
- **Status:** `201` (expected: 200 / 201) · **Durasi:** 370 ms
- **Headers:**
```json
{
  "Content-Type": "application/json",
  "Authorization": "Bearer eyJhbGciOiJIUzI1...6YLmq64H4s"
}
```
- **Request Body:**
```json
{
  "academicYearId": "6b2e5bc6507a1a9b1bfe4fa9",
  "semester": "ganjil",
  "classId": "6b2e5bc9507a1a9b1bfe4fc5",
  "subjectId": "6b2e5bc7507a1a9b1bfe4faf",
  "teacherId": "6b2e5bc7507a1a9b1bfe4fb6",
  "day": "senin",
  "startTime": "07:30",
  "endTime": "09:00"
}
```
- **Response Body:**
```json
{
  "success": true,
  "data": {
    "id": "6b2e5bce507a1a9b1bfe4fda",
    "academicYearId": "6b2e5bc6507a1a9b1bfe4fa9",
    "semester": "ganjil",
    "classId": "6b2e5bc9507a1a9b1bfe4fc5",
    "subjectId": "6b2e5bc7507a1a9b1bfe4faf",
    "teacherId": "6b2e5bc7507a1a9b1bfe4fb6",
    "day": "senin",
    "startTime": "07:30",
    "endTime": "09:00",
    "createdAt": "2026-12-25T12:04:30.186Z",
    "updatedAt": "2026-12-25T12:04:30.186Z"
  }
}
```

#### #51 — Tambah Jadwal Dummy (khusus DELETE) (PASS)
- **Endpoint:** `POST /api/v1/sma-testing/schedules`
- **Role / Auth:** `admin`
- **Status:** `201` (expected: 200 / 201) · **Durasi:** 155 ms
- **Headers:**
```json
{
  "Content-Type": "application/json",
  "Authorization": "Bearer eyJhbGciOiJIUzI1...6YLmq64H4s"
}
```
- **Request Body:**
```json
{
  "academicYearId": "6b2e5bc6507a1a9b1bfe4fa9",
  "semester": "ganjil",
  "classId": "6b2e5bc9507a1a9b1bfe4fc5",
  "subjectId": "6b2e5bc7507a1a9b1bfe4faf",
  "teacherId": "6b2e5bc7507a1a9b1bfe4fb6",
  "day": "sabtu",
  "startTime": "13:00",
  "endTime": "14:00"
}
```
- **Response Body:**
```json
{
  "success": true,
  "data": {
    "id": "6b2e5bce507a1a9b1bfe4fdc",
    "academicYearId": "6b2e5bc6507a1a9b1bfe4fa9",
    "semester": "ganjil",
    "classId": "6b2e5bc9507a1a9b1bfe4fc5",
    "subjectId": "6b2e5bc7507a1a9b1bfe4faf",
    "teacherId": "6b2e5bc7507a1a9b1bfe4fb6",
    "day": "sabtu",
    "startTime": "13:00",
    "endTime": "14:00",
    "createdAt": "2026-12-25T12:04:30.361Z",
    "updatedAt": "2026-12-25T12:04:30.361Z"
  }
}
```

#### #52 — List Jadwal (Admin) (PASS)
- **Endpoint:** `GET /api/v1/sma-testing/schedules?page=1&limit=20&academicYearId=6b2e5bc6507a1a9b1bfe4fa9`
- **Role / Auth:** `admin`
- **Status:** `200` (expected: 200 / 201) · **Durasi:** 64 ms
- **Headers:**
```json
{
  "Authorization": "Bearer eyJhbGciOiJIUzI1...6YLmq64H4s"
}
```
- **Response Body:**
```json
{
  "success": true,
  "data": [
    {
      "id": "6b2e5bce507a1a9b1bfe4fdc",
      "academicYearId": "6b2e5bc6507a1a9b1bfe4fa9",
      "semester": "ganjil",
      "classId": "6b2e5bc9507a1a9b1bfe4fc5",
      "subjectId": "6b2e5bc7507a1a9b1bfe4faf",
      "teacherId": "6b2e5bc7507a1a9b1bfe4fb6",
      "day": "sabtu",
      "startTime": "13:00",
      "endTime": "14:00",
      "createdAt": "2026-12-25T12:04:30.361Z",
      "updatedAt": "2026-12-25T12:04:30.361Z"
    },
    {
      "id": "6b2e5bce507a1a9b1bfe4fda",
      "academicYearId": "6b2e5bc6507a1a9b1bfe4fa9",
      "semester": "ganjil",
      "classId": "6b2e5bc9507a1a9b1bfe4fc5",
      "subjectId": "6b2e5bc7507a1a9b1bfe4faf",
      "teacherId": "6b2e5bc7507a1a9b1bfe4fb6",
      "day": "senin",
      "startTime": "07:30",
      "endTime": "09:00",
      "createdAt": "2026-12-25T12:04:30.186Z",
      "updatedAt": "2026-12-25T12:04:30.186Z"
    }
  ],
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 2
  }
}
```

#### #53 — List Jadwal (Teacher) (PASS)
- **Endpoint:** `GET /api/v1/sma-testing/schedules?page=1&limit=20`
- **Role / Auth:** `teacher`
- **Status:** `200` (expected: 200 / 201) · **Durasi:** 87 ms
- **Headers:**
```json
{
  "Authorization": "Bearer eyJhbGciOiJIUzI1...DxmAHDGHDs"
}
```
- **Response Body:**
```json
{
  "success": true,
  "data": [
    {
      "id": "6b2e5bce507a1a9b1bfe4fdc",
      "academicYearId": "6b2e5bc6507a1a9b1bfe4fa9",
      "semester": "ganjil",
      "classId": "6b2e5bc9507a1a9b1bfe4fc5",
      "subjectId": "6b2e5bc7507a1a9b1bfe4faf",
      "teacherId": "6b2e5bc7507a1a9b1bfe4fb6",
      "day": "sabtu",
      "startTime": "13:00",
      "endTime": "14:00",
      "createdAt": "2026-12-25T12:04:30.361Z",
      "updatedAt": "2026-12-25T12:04:30.361Z"
    },
    {
      "id": "6b2e5bce507a1a9b1bfe4fda",
      "academicYearId": "6b2e5bc6507a1a9b1bfe4fa9",
      "semester": "ganjil",
      "classId": "6b2e5bc9507a1a9b1bfe4fc5",
      "subjectId": "6b2e5bc7507a1a9b1bfe4faf",
      "teacherId": "6b2e5bc7507a1a9b1bfe4fb6",
      "day": "senin",
      "startTime": "07:30",
      "endTime": "09:00",
      "createdAt": "2026-12-25T12:04:30.186Z",
      "updatedAt": "2026-12-25T12:04:30.186Z"
    }
  ],
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 2
  }
}
```

#### #54 — List Jadwal (Student) (PASS)
- **Endpoint:** `GET /api/v1/sma-testing/schedules?page=1&limit=20`
- **Role / Auth:** `student`
- **Status:** `200` (expected: 200 / 201) · **Durasi:** 114 ms
- **Headers:**
```json
{
  "Authorization": "Bearer eyJhbGciOiJIUzI1...s_cKsz5Brg"
}
```
- **Response Body:**
```json
{
  "success": true,
  "data": [
    {
      "id": "6b2e5bce507a1a9b1bfe4fdc",
      "academicYearId": "6b2e5bc6507a1a9b1bfe4fa9",
      "semester": "ganjil",
      "classId": "6b2e5bc9507a1a9b1bfe4fc5",
      "subjectId": "6b2e5bc7507a1a9b1bfe4faf",
      "teacherId": "6b2e5bc7507a1a9b1bfe4fb6",
      "day": "sabtu",
      "startTime": "13:00",
      "endTime": "14:00",
      "createdAt": "2026-12-25T12:04:30.361Z",
      "updatedAt": "2026-12-25T12:04:30.361Z"
    },
    {
      "id": "6b2e5bce507a1a9b1bfe4fda",
      "academicYearId": "6b2e5bc6507a1a9b1bfe4fa9",
      "semester": "ganjil",
      "classId": "6b2e5bc9507a1a9b1bfe4fc5",
      "subjectId": "6b2e5bc7507a1a9b1bfe4faf",
      "teacherId": "6b2e5bc7507a1a9b1bfe4fb6",
      "day": "senin",
      "startTime": "07:30",
      "endTime": "09:00",
      "createdAt": "2026-12-25T12:04:30.186Z",
      "updatedAt": "2026-12-25T12:04:30.186Z"
    }
  ],
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 2
  }
}
```

#### #55 — Update Jadwal Utama (PASS)
- **Endpoint:** `PATCH /api/v1/sma-testing/schedules/6b2e5bce507a1a9b1bfe4fda`
- **Role / Auth:** `admin`
- **Status:** `200` (expected: 200 / 201) · **Durasi:** 150 ms
- **Headers:**
```json
{
  "Content-Type": "application/json",
  "Authorization": "Bearer eyJhbGciOiJIUzI1...6YLmq64H4s"
}
```
- **Request Body:**
```json
{
  "endTime": "09:30"
}
```
- **Response Body:**
```json
{
  "success": true,
  "data": {
    "id": "6b2e5bce507a1a9b1bfe4fda",
    "academicYearId": "6b2e5bc6507a1a9b1bfe4fa9",
    "semester": "ganjil",
    "classId": "6b2e5bc9507a1a9b1bfe4fc5",
    "subjectId": "6b2e5bc7507a1a9b1bfe4faf",
    "teacherId": "6b2e5bc7507a1a9b1bfe4fb6",
    "day": "senin",
    "startTime": "07:30",
    "endTime": "09:30",
    "createdAt": "2026-12-25T12:04:30.186Z",
    "updatedAt": "2026-12-25T12:04:30.780Z"
  }
}
```

#### #56 — Delete Jadwal Dummy (PASS)
- **Endpoint:** `DELETE /api/v1/sma-testing/schedules/6b2e5bce507a1a9b1bfe4fdc`
- **Role / Auth:** `admin`
- **Status:** `200` (expected: 200 / 201) · **Durasi:** 132 ms
- **Headers:**
```json
{
  "Authorization": "Bearer eyJhbGciOiJIUzI1...6YLmq64H4s"
}
```
- **Response Body:**
```json
{
  "success": true,
  "data": {
    "deleted": true
  }
}
```

### 10. Attendances

#### #57 — Input Absensi Massal (Wali Kelas) (PASS)
- **Endpoint:** `POST /api/v1/sma-testing/attendances`
- **Role / Auth:** `teacher`
- **Status:** `200` (expected: 200 / 201) · **Durasi:** 195 ms
- **Headers:**
```json
{
  "Content-Type": "application/json",
  "Authorization": "Bearer eyJhbGciOiJIUzI1...DxmAHDGHDs"
}
```
- **Request Body:**
```json
{
  "classId": "6b2e5bc9507a1a9b1bfe4fc5",
  "date": "2026-12-25",
  "records": [
    {
      "studentId": "6b2e5bc9507a1a9b1bfe4fbe",
      "status": "hadir"
    }
  ]
}
```
- **Response Body:**
```json
{
  "success": true,
  "data": {
    "classId": "6b2e5bc9507a1a9b1bfe4fc5",
    "date": "2026-12-25",
    "totalProcessed": 1,
    "insertedCount": 1,
    "updatedCount": 0
  }
}
```

#### #58 — List Absensi (Admin) (PASS)
- **Endpoint:** `GET /api/v1/sma-testing/attendances?page=1&limit=20&date=2026-12-25`
- **Role / Auth:** `admin`
- **Status:** `200` (expected: 200 / 201) · **Durasi:** 61 ms
- **Headers:**
```json
{
  "Authorization": "Bearer eyJhbGciOiJIUzI1...6YLmq64H4s"
}
```
- **Response Body:**
```json
{
  "success": true,
  "data": [
    {
      "id": "6b2e5bcff50e4545b932a3ad",
      "studentId": "6b2e5bc9507a1a9b1bfe4fbe",
      "classId": "6b2e5bc9507a1a9b1bfe4fc5",
      "date": "2026-12-25",
      "status": "hadir",
      "recordedBy": "6b2e5bc7507a1a9b1bfe4fb5",
      "createdAt": "2026-12-25T12:04:31.088Z",
      "updatedAt": "2026-12-25T12:04:31.088Z"
    }
  ],
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 1
  }
}
```

#### #59 — List Absensi (Teacher) (PASS)
- **Endpoint:** `GET /api/v1/sma-testing/attendances?page=1&limit=20`
- **Role / Auth:** `teacher`
- **Status:** `200` (expected: 200 / 201) · **Durasi:** 108 ms
- **Headers:**
```json
{
  "Authorization": "Bearer eyJhbGciOiJIUzI1...DxmAHDGHDs"
}
```
- **Response Body:**
```json
{
  "success": true,
  "data": [
    {
      "id": "6b2e5bcff50e4545b932a3ad",
      "studentId": "6b2e5bc9507a1a9b1bfe4fbe",
      "classId": "6b2e5bc9507a1a9b1bfe4fc5",
      "date": "2026-12-25",
      "status": "hadir",
      "recordedBy": "6b2e5bc7507a1a9b1bfe4fb5",
      "createdAt": "2026-12-25T12:04:31.088Z",
      "updatedAt": "2026-12-25T12:04:31.088Z"
    }
  ],
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 1
  }
}
```

#### #60 — List Absensi (Student) (PASS)
- **Endpoint:** `GET /api/v1/sma-testing/attendances?page=1&limit=20`
- **Role / Auth:** `student`
- **Status:** `200` (expected: 200 / 201) · **Durasi:** 105 ms
- **Headers:**
```json
{
  "Authorization": "Bearer eyJhbGciOiJIUzI1...s_cKsz5Brg"
}
```
- **Response Body:**
```json
{
  "success": true,
  "data": [
    {
      "id": "6b2e5bcff50e4545b932a3ad",
      "studentId": "6b2e5bc9507a1a9b1bfe4fbe",
      "classId": "6b2e5bc9507a1a9b1bfe4fc5",
      "date": "2026-12-25",
      "status": "hadir",
      "recordedBy": "6b2e5bc7507a1a9b1bfe4fb5",
      "createdAt": "2026-12-25T12:04:31.088Z",
      "updatedAt": "2026-12-25T12:04:31.088Z"
    }
  ],
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 1
  }
}
```

#### #61 — Koreksi Status Absensi (Teacher) (PASS)
- **Endpoint:** `PATCH /api/v1/sma-testing/attendances/6b2e5bcff50e4545b932a3ad`
- **Role / Auth:** `teacher`
- **Status:** `200` (expected: 200 / 201) · **Durasi:** 194 ms
- **Catatan:** Diuji ulang menggunakan field `id` dari response `GET /attendances` (sebelumnya script membaca `_id` sehingga URL kosong).
- **Headers:**
```json
{
  "Content-Type": "application/json",
  "Authorization": "Bearer eyJhbGciOiJIUzI1...DxmAHDGHDs"
}
```
- **Request Body:**
```json
{
  "status": "izin"
}
```
- **Response Body:**
```json
{
  "success": true,
  "data": {
    "id": "6b2e5bcff50e4545b932a3ad",
    "studentId": "6b2e5bc9507a1a9b1bfe4fbe",
    "classId": "6b2e5bc9507a1a9b1bfe4fc5",
    "date": "2026-12-25",
    "status": "izin",
    "recordedBy": "6b2e5bc7507a1a9b1bfe4fb5",
    "createdAt": "2026-12-25T12:04:31.088Z",
    "updatedAt": "2026-12-25T12:07:34.179Z"
  }
}
```

### 11. Grades

#### #62 — Tambah Nilai Utama (Teacher) (PASS)
- **Endpoint:** `POST /api/v1/sma-testing/grades`
- **Role / Auth:** `teacher`
- **Status:** `201` (expected: 200 / 201) · **Durasi:** 192 ms
- **Headers:**
```json
{
  "Content-Type": "application/json",
  "Authorization": "Bearer eyJhbGciOiJIUzI1...DxmAHDGHDs"
}
```
- **Request Body:**
```json
{
  "studentId": "6b2e5bc9507a1a9b1bfe4fbe",
  "subjectId": "6b2e5bc7507a1a9b1bfe4faf",
  "academicYearId": "6b2e5bc6507a1a9b1bfe4fa9",
  "semester": "ganjil",
  "type": "tugas",
  "score": 88
}
```
- **Response Body:**
```json
{
  "success": true,
  "data": {
    "id": "6b2e5bcf507a1a9b1bfe4fe1",
    "studentId": "6b2e5bc9507a1a9b1bfe4fbe",
    "subjectId": "6b2e5bc7507a1a9b1bfe4faf",
    "academicYearId": "6b2e5bc6507a1a9b1bfe4fa9",
    "semester": "ganjil",
    "type": "tugas",
    "score": 88,
    "createdAt": "2026-12-25T12:04:31.599Z",
    "updatedAt": "2026-12-25T12:04:31.599Z"
  }
}
```

#### #63 — Tambah Nilai Dummy (khusus DELETE) (PASS)
- **Endpoint:** `POST /api/v1/sma-testing/grades`
- **Role / Auth:** `teacher`
- **Status:** `201` (expected: 200 / 201) · **Durasi:** 170 ms
- **Headers:**
```json
{
  "Content-Type": "application/json",
  "Authorization": "Bearer eyJhbGciOiJIUzI1...DxmAHDGHDs"
}
```
- **Request Body:**
```json
{
  "studentId": "6b2e5bc9507a1a9b1bfe4fbe",
  "subjectId": "6b2e5bc7507a1a9b1bfe4faf",
  "academicYearId": "6b2e5bc6507a1a9b1bfe4fa9",
  "semester": "ganjil",
  "type": "uts",
  "score": 77
}
```
- **Response Body:**
```json
{
  "success": true,
  "data": {
    "id": "6b2e5bcf507a1a9b1bfe4fe3",
    "studentId": "6b2e5bc9507a1a9b1bfe4fbe",
    "subjectId": "6b2e5bc7507a1a9b1bfe4faf",
    "academicYearId": "6b2e5bc6507a1a9b1bfe4fa9",
    "semester": "ganjil",
    "type": "uts",
    "score": 77,
    "createdAt": "2026-12-25T12:04:31.792Z",
    "updatedAt": "2026-12-25T12:04:31.792Z"
  }
}
```

#### #64 — List Nilai (Admin) (PASS)
- **Endpoint:** `GET /api/v1/sma-testing/grades?page=1&limit=20`
- **Role / Auth:** `admin`
- **Status:** `200` (expected: 200 / 201) · **Durasi:** 63 ms
- **Headers:**
```json
{
  "Authorization": "Bearer eyJhbGciOiJIUzI1...6YLmq64H4s"
}
```
- **Response Body:**
```json
{
  "success": true,
  "data": [
    {
      "id": "6b2e5bcf507a1a9b1bfe4fe1",
      "studentId": "6b2e5bc9507a1a9b1bfe4fbe",
      "subjectId": "6b2e5bc7507a1a9b1bfe4faf",
      "academicYearId": "6b2e5bc6507a1a9b1bfe4fa9",
      "semester": "ganjil",
      "type": "tugas",
      "score": 88,
      "createdAt": "2026-12-25T12:04:31.599Z",
      "updatedAt": "2026-12-25T12:04:31.599Z"
    },
    {
      "id": "6b2e5bcf507a1a9b1bfe4fe3",
      "studentId": "6b2e5bc9507a1a9b1bfe4fbe",
      "subjectId": "6b2e5bc7507a1a9b1bfe4faf",
      "academicYearId": "6b2e5bc6507a1a9b1bfe4fa9",
      "semester": "ganjil",
      "type": "uts",
      "score": 77,
      "createdAt": "2026-12-25T12:04:31.792Z",
      "updatedAt": "2026-12-25T12:04:31.792Z"
    }
  ],
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 2
  }
}
```

#### #65 — List Nilai (Teacher) (PASS)
- **Endpoint:** `GET /api/v1/sma-testing/grades?page=1&limit=20`
- **Role / Auth:** `teacher`
- **Status:** `200` (expected: 200 / 201) · **Durasi:** 155 ms
- **Headers:**
```json
{
  "Authorization": "Bearer eyJhbGciOiJIUzI1...DxmAHDGHDs"
}
```
- **Response Body:**
```json
{
  "success": true,
  "data": [
    {
      "id": "6b2e5bcf507a1a9b1bfe4fe1",
      "studentId": "6b2e5bc9507a1a9b1bfe4fbe",
      "subjectId": "6b2e5bc7507a1a9b1bfe4faf",
      "academicYearId": "6b2e5bc6507a1a9b1bfe4fa9",
      "semester": "ganjil",
      "type": "tugas",
      "score": 88,
      "createdAt": "2026-12-25T12:04:31.599Z",
      "updatedAt": "2026-12-25T12:04:31.599Z"
    },
    {
      "id": "6b2e5bcf507a1a9b1bfe4fe3",
      "studentId": "6b2e5bc9507a1a9b1bfe4fbe",
      "subjectId": "6b2e5bc7507a1a9b1bfe4faf",
      "academicYearId": "6b2e5bc6507a1a9b1bfe4fa9",
      "semester": "ganjil",
      "type": "uts",
      "score": 77,
      "createdAt": "2026-12-25T12:04:31.792Z",
      "updatedAt": "2026-12-25T12:04:31.792Z"
    }
  ],
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 2
  }
}
```

#### #66 — List Nilai (Student) (PASS)
- **Endpoint:** `GET /api/v1/sma-testing/grades?page=1&limit=20`
- **Role / Auth:** `student`
- **Status:** `200` (expected: 200 / 201) · **Durasi:** 87 ms
- **Headers:**
```json
{
  "Authorization": "Bearer eyJhbGciOiJIUzI1...s_cKsz5Brg"
}
```
- **Response Body:**
```json
{
  "success": true,
  "data": [
    {
      "id": "6b2e5bcf507a1a9b1bfe4fe1",
      "studentId": "6b2e5bc9507a1a9b1bfe4fbe",
      "subjectId": "6b2e5bc7507a1a9b1bfe4faf",
      "academicYearId": "6b2e5bc6507a1a9b1bfe4fa9",
      "semester": "ganjil",
      "type": "tugas",
      "score": 88,
      "createdAt": "2026-12-25T12:04:31.599Z",
      "updatedAt": "2026-12-25T12:04:31.599Z"
    },
    {
      "id": "6b2e5bcf507a1a9b1bfe4fe3",
      "studentId": "6b2e5bc9507a1a9b1bfe4fbe",
      "subjectId": "6b2e5bc7507a1a9b1bfe4faf",
      "academicYearId": "6b2e5bc6507a1a9b1bfe4fa9",
      "semester": "ganjil",
      "type": "uts",
      "score": 77,
      "createdAt": "2026-12-25T12:04:31.792Z",
      "updatedAt": "2026-12-25T12:04:31.792Z"
    }
  ],
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 2
  }
}
```

#### #67 — Update Nilai Utama (Teacher) (PASS)
- **Endpoint:** `PATCH /api/v1/sma-testing/grades/6b2e5bcf507a1a9b1bfe4fe1`
- **Role / Auth:** `teacher`
- **Status:** `200` (expected: 200 / 201) · **Durasi:** 201 ms
- **Headers:**
```json
{
  "Content-Type": "application/json",
  "Authorization": "Bearer eyJhbGciOiJIUzI1...DxmAHDGHDs"
}
```
- **Request Body:**
```json
{
  "score": 92
}
```
- **Response Body:**
```json
{
  "success": true,
  "data": {
    "id": "6b2e5bcf507a1a9b1bfe4fe1",
    "studentId": "6b2e5bc9507a1a9b1bfe4fbe",
    "subjectId": "6b2e5bc7507a1a9b1bfe4faf",
    "academicYearId": "6b2e5bc6507a1a9b1bfe4fa9",
    "semester": "ganjil",
    "type": "tugas",
    "score": 92,
    "createdAt": "2026-12-25T12:04:31.599Z",
    "updatedAt": "2026-12-25T12:04:32.300Z"
  }
}
```

#### #68 — Delete Nilai Dummy (Teacher) (PASS)
- **Endpoint:** `DELETE /api/v1/sma-testing/grades/6b2e5bcf507a1a9b1bfe4fe3`
- **Role / Auth:** `teacher`
- **Status:** `200` (expected: 200 / 201) · **Durasi:** 202 ms
- **Headers:**
```json
{
  "Authorization": "Bearer eyJhbGciOiJIUzI1...DxmAHDGHDs"
}
```
- **Response Body:**
```json
{
  "success": true,
  "data": {
    "deleted": true
  }
}
```

### 12. Journals

#### #69 — Tambah Jurnal Mengajar Utama (Teacher) (PASS)
- **Endpoint:** `POST /api/v1/sma-testing/journals`
- **Role / Auth:** `teacher`
- **Status:** `201` (expected: 200 / 201) · **Durasi:** 210 ms
- **Headers:**
```json
{
  "Content-Type": "application/json",
  "Authorization": "Bearer eyJhbGciOiJIUzI1...DxmAHDGHDs"
}
```
- **Request Body:**
```json
{
  "scheduleId": "6b2e5bce507a1a9b1bfe4fda",
  "date": "2026-12-25",
  "topic": "Materi Pengantar Testing",
  "notes": "Catatan jurnal mengajar testing."
}
```
- **Response Body:**
```json
{
  "success": true,
  "data": {
    "id": "6b2e5bd0507a1a9b1bfe4fe7",
    "teacherId": "6b2e5bc7507a1a9b1bfe4fb6",
    "scheduleId": "6b2e5bce507a1a9b1bfe4fda",
    "date": "2026-12-25",
    "topic": "Materi Pengantar Testing",
    "notes": "Catatan jurnal mengajar testing.",
    "createdAt": "2026-12-25T12:04:32.692Z",
    "updatedAt": "2026-12-25T12:04:32.692Z"
  }
}
```

#### #70 — Tambah Jurnal Mengajar Dummy (khusus DELETE) (PASS)
- **Endpoint:** `POST /api/v1/sma-testing/journals`
- **Role / Auth:** `teacher`
- **Status:** `201` (expected: 200 / 201) · **Durasi:** 180 ms
- **Headers:**
```json
{
  "Content-Type": "application/json",
  "Authorization": "Bearer eyJhbGciOiJIUzI1...DxmAHDGHDs"
}
```
- **Request Body:**
```json
{
  "scheduleId": "6b2e5bce507a1a9b1bfe4fda",
  "date": "2026-12-26",
  "topic": "Materi Testing Delete",
  "notes": "Data dummy khusus test DELETE."
}
```
- **Response Body:**
```json
{
  "success": true,
  "data": {
    "id": "6b2e5bd0507a1a9b1bfe4fe9",
    "teacherId": "6b2e5bc7507a1a9b1bfe4fb6",
    "scheduleId": "6b2e5bce507a1a9b1bfe4fda",
    "date": "2026-12-26",
    "topic": "Materi Testing Delete",
    "notes": "Data dummy khusus test DELETE.",
    "createdAt": "2026-12-25T12:04:32.886Z",
    "updatedAt": "2026-12-25T12:04:32.886Z"
  }
}
```

#### #71 — List Jurnal (Admin) (PASS)
- **Endpoint:** `GET /api/v1/sma-testing/journals?page=1&limit=20`
- **Role / Auth:** `admin`
- **Status:** `200` (expected: 200 / 201) · **Durasi:** 81 ms
- **Headers:**
```json
{
  "Authorization": "Bearer eyJhbGciOiJIUzI1...6YLmq64H4s"
}
```
- **Response Body:**
```json
{
  "success": true,
  "data": [
    {
      "id": "6b2e5bd0507a1a9b1bfe4fe9",
      "teacherId": "6b2e5bc7507a1a9b1bfe4fb6",
      "scheduleId": "6b2e5bce507a1a9b1bfe4fda",
      "date": "2026-12-26",
      "topic": "Materi Testing Delete",
      "notes": "Data dummy khusus test DELETE.",
      "createdAt": "2026-12-25T12:04:32.886Z",
      "updatedAt": "2026-12-25T12:04:32.886Z"
    },
    {
      "id": "6b2e5bd0507a1a9b1bfe4fe7",
      "teacherId": "6b2e5bc7507a1a9b1bfe4fb6",
      "scheduleId": "6b2e5bce507a1a9b1bfe4fda",
      "date": "2026-12-25",
      "topic": "Materi Pengantar Testing",
      "notes": "Catatan jurnal mengajar testing.",
      "createdAt": "2026-12-25T12:04:32.692Z",
      "updatedAt": "2026-12-25T12:04:32.692Z"
    }
  ],
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 2
  }
}
```

#### #72 — List Jurnal (Principal) (PASS)
- **Endpoint:** `GET /api/v1/sma-testing/journals?page=1&limit=20`
- **Role / Auth:** `principal`
- **Status:** `200` (expected: 200 / 201) · **Durasi:** 57 ms
- **Headers:**
```json
{
  "Authorization": "Bearer eyJhbGciOiJIUzI1...-vwPX8ifZs"
}
```
- **Response Body:**
```json
{
  "success": true,
  "data": [
    {
      "id": "6b2e5bd0507a1a9b1bfe4fe9",
      "teacherId": "6b2e5bc7507a1a9b1bfe4fb6",
      "scheduleId": "6b2e5bce507a1a9b1bfe4fda",
      "date": "2026-12-26",
      "topic": "Materi Testing Delete",
      "notes": "Data dummy khusus test DELETE.",
      "createdAt": "2026-12-25T12:04:32.886Z",
      "updatedAt": "2026-12-25T12:04:32.886Z"
    },
    {
      "id": "6b2e5bd0507a1a9b1bfe4fe7",
      "teacherId": "6b2e5bc7507a1a9b1bfe4fb6",
      "scheduleId": "6b2e5bce507a1a9b1bfe4fda",
      "date": "2026-12-25",
      "topic": "Materi Pengantar Testing",
      "notes": "Catatan jurnal mengajar testing.",
      "createdAt": "2026-12-25T12:04:32.692Z",
      "updatedAt": "2026-12-25T12:04:32.692Z"
    }
  ],
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 2
  }
}
```

#### #73 — List Jurnal (Teacher) (PASS)
- **Endpoint:** `GET /api/v1/sma-testing/journals?page=1&limit=20`
- **Role / Auth:** `teacher`
- **Status:** `200` (expected: 200 / 201) · **Durasi:** 93 ms
- **Headers:**
```json
{
  "Authorization": "Bearer eyJhbGciOiJIUzI1...DxmAHDGHDs"
}
```
- **Response Body:**
```json
{
  "success": true,
  "data": [
    {
      "id": "6b2e5bd0507a1a9b1bfe4fe9",
      "teacherId": "6b2e5bc7507a1a9b1bfe4fb6",
      "scheduleId": "6b2e5bce507a1a9b1bfe4fda",
      "date": "2026-12-26",
      "topic": "Materi Testing Delete",
      "notes": "Data dummy khusus test DELETE.",
      "createdAt": "2026-12-25T12:04:32.886Z",
      "updatedAt": "2026-12-25T12:04:32.886Z"
    },
    {
      "id": "6b2e5bd0507a1a9b1bfe4fe7",
      "teacherId": "6b2e5bc7507a1a9b1bfe4fb6",
      "scheduleId": "6b2e5bce507a1a9b1bfe4fda",
      "date": "2026-12-25",
      "topic": "Materi Pengantar Testing",
      "notes": "Catatan jurnal mengajar testing.",
      "createdAt": "2026-12-25T12:04:32.692Z",
      "updatedAt": "2026-12-25T12:04:32.692Z"
    }
  ],
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 2
  }
}
```

#### #74 — Update Jurnal Utama (Teacher) (PASS)
- **Endpoint:** `PATCH /api/v1/sma-testing/journals/6b2e5bd0507a1a9b1bfe4fe7`
- **Role / Auth:** `teacher`
- **Status:** `200` (expected: 200 / 201) · **Durasi:** 155 ms
- **Headers:**
```json
{
  "Content-Type": "application/json",
  "Authorization": "Bearer eyJhbGciOiJIUzI1...DxmAHDGHDs"
}
```
- **Request Body:**
```json
{
  "topic": "Materi Pengantar Testing Updated",
  "notes": "Catatan testing diperbarui."
}
```
- **Response Body:**
```json
{
  "success": true,
  "data": {
    "id": "6b2e5bd0507a1a9b1bfe4fe7",
    "teacherId": "6b2e5bc7507a1a9b1bfe4fb6",
    "scheduleId": "6b2e5bce507a1a9b1bfe4fda",
    "date": "2026-12-25",
    "topic": "Materi Pengantar Testing Updated",
    "notes": "Catatan testing diperbarui.",
    "createdAt": "2026-12-25T12:04:32.692Z",
    "updatedAt": "2026-12-25T12:04:33.279Z"
  }
}
```

#### #75 — Delete Jurnal Dummy (Teacher) (PASS)
- **Endpoint:** `DELETE /api/v1/sma-testing/journals/6b2e5bd0507a1a9b1bfe4fe9`
- **Role / Auth:** `teacher`
- **Status:** `200` (expected: 200 / 201) · **Durasi:** 150 ms
- **Headers:**
```json
{
  "Authorization": "Bearer eyJhbGciOiJIUzI1...DxmAHDGHDs"
}
```
- **Response Body:**
```json
{
  "success": true,
  "data": {
    "deleted": true
  }
}
```

### 13. Announcements

#### #76 — Tambah Pengumuman Utama (Admin) (PASS)
- **Endpoint:** `POST /api/v1/sma-testing/announcements`
- **Role / Auth:** `admin`
- **Status:** `201` (expected: 200 / 201) · **Durasi:** 125 ms
- **Headers:**
```json
{
  "Content-Type": "application/json",
  "Authorization": "Bearer eyJhbGciOiJIUzI1...6YLmq64H4s"
}
```
- **Request Body:**
```json
{
  "title": "Pengumuman Testing",
  "content": "Ini adalah isi pengumuman testing untuk semua role.",
  "targetRoles": [
    "admin",
    "principal",
    "teacher",
    "student"
  ]
}
```
- **Response Body:**
```json
{
  "success": true,
  "data": {
    "id": "6b2e5bd1507a1a9b1bfe4fed",
    "title": "Pengumuman Testing",
    "content": "Ini adalah isi pengumuman testing untuk semua role.",
    "targetRoles": [
      "admin",
      "principal",
      "teacher",
      "student"
    ],
    "createdBy": "6b2e5bc4507a1a9b1bfe4fa0",
    "publishedAt": "2026-12-25T12:04:33.542Z",
    "createdAt": "2026-12-25T12:04:33.542Z",
    "updatedAt": "2026-12-25T12:04:33.542Z"
  }
}
```

#### #77 — Tambah Pengumuman Dummy (Principal, khusus DELETE) (PASS)
- **Endpoint:** `POST /api/v1/sma-testing/announcements`
- **Role / Auth:** `principal`
- **Status:** `201` (expected: 200 / 201) · **Durasi:** 103 ms
- **Headers:**
```json
{
  "Content-Type": "application/json",
  "Authorization": "Bearer eyJhbGciOiJIUzI1...-vwPX8ifZs"
}
```
- **Request Body:**
```json
{
  "title": "Pengumuman Testing Delete",
  "content": "Dummy khusus test DELETE.",
  "targetRoles": [
    "teacher"
  ]
}
```
- **Response Body:**
```json
{
  "success": true,
  "data": {
    "id": "6b2e5bd1507a1a9b1bfe4fef",
    "title": "Pengumuman Testing Delete",
    "content": "Dummy khusus test DELETE.",
    "targetRoles": [
      "teacher"
    ],
    "createdBy": "6b2e5bc4507a1a9b1bfe4fa1",
    "publishedAt": "2026-12-25T12:04:33.658Z",
    "createdAt": "2026-12-25T12:04:33.658Z",
    "updatedAt": "2026-12-25T12:04:33.658Z"
  }
}
```

#### #78 — List Pengumuman (Admin) (PASS)
- **Endpoint:** `GET /api/v1/sma-testing/announcements?page=1&limit=20&search=testing`
- **Role / Auth:** `admin`
- **Status:** `200` (expected: 200 / 201) · **Durasi:** 62 ms
- **Headers:**
```json
{
  "Authorization": "Bearer eyJhbGciOiJIUzI1...6YLmq64H4s"
}
```
- **Response Body:**
```json
{
  "success": true,
  "data": [
    {
      "id": "6b2e5bd1507a1a9b1bfe4fef",
      "title": "Pengumuman Testing Delete",
      "content": "Dummy khusus test DELETE.",
      "targetRoles": [
        "teacher"
      ],
      "createdBy": "6b2e5bc4507a1a9b1bfe4fa1",
      "publishedAt": "2026-12-25T12:04:33.658Z",
      "createdAt": "2026-12-25T12:04:33.658Z",
      "updatedAt": "2026-12-25T12:04:33.658Z"
    },
    {
      "id": "6b2e5bd1507a1a9b1bfe4fed",
      "title": "Pengumuman Testing",
      "content": "Ini adalah isi pengumuman testing untuk semua role.",
      "targetRoles": [
        "admin",
        "principal",
        "teacher",
        "student"
      ],
      "createdBy": "6b2e5bc4507a1a9b1bfe4fa0",
      "publishedAt": "2026-12-25T12:04:33.542Z",
      "createdAt": "2026-12-25T12:04:33.542Z",
      "updatedAt": "2026-12-25T12:04:33.542Z"
    }
  ],
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 2
  }
}
```

#### #79 — List Pengumuman (Student) (PASS)
- **Endpoint:** `GET /api/v1/sma-testing/announcements?page=1&limit=20`
- **Role / Auth:** `student`
- **Status:** `200` (expected: 200 / 201) · **Durasi:** 78 ms
- **Headers:**
```json
{
  "Authorization": "Bearer eyJhbGciOiJIUzI1...s_cKsz5Brg"
}
```
- **Response Body:**
```json
{
  "success": true,
  "data": [
    {
      "id": "6b2e5bd1507a1a9b1bfe4fed",
      "title": "Pengumuman Testing",
      "content": "Ini adalah isi pengumuman testing untuk semua role.",
      "targetRoles": [
        "admin",
        "principal",
        "teacher",
        "student"
      ],
      "createdBy": "6b2e5bc4507a1a9b1bfe4fa0",
      "publishedAt": "2026-12-25T12:04:33.542Z",
      "createdAt": "2026-12-25T12:04:33.542Z",
      "updatedAt": "2026-12-25T12:04:33.542Z"
    }
  ],
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 1
  }
}
```

#### #80 — Update Pengumuman Utama (Admin) (PASS)
- **Endpoint:** `PATCH /api/v1/sma-testing/announcements/6b2e5bd1507a1a9b1bfe4fed`
- **Role / Auth:** `admin`
- **Status:** `200` (expected: 200 / 201) · **Durasi:** 126 ms
- **Headers:**
```json
{
  "Content-Type": "application/json",
  "Authorization": "Bearer eyJhbGciOiJIUzI1...6YLmq64H4s"
}
```
- **Request Body:**
```json
{
  "title": "Pengumuman Testing Updated"
}
```
- **Response Body:**
```json
{
  "success": true,
  "data": {
    "id": "6b2e5bd1507a1a9b1bfe4fed",
    "title": "Pengumuman Testing Updated",
    "content": "Ini adalah isi pengumuman testing untuk semua role.",
    "targetRoles": [
      "admin",
      "principal",
      "teacher",
      "student"
    ],
    "createdBy": "6b2e5bc4507a1a9b1bfe4fa0",
    "publishedAt": "2026-12-25T12:04:33.542Z",
    "createdAt": "2026-12-25T12:04:33.542Z",
    "updatedAt": "2026-12-25T12:04:33.925Z"
  }
}
```

#### #81 — Delete Pengumuman Dummy (Principal) (PASS)
- **Endpoint:** `DELETE /api/v1/sma-testing/announcements/6b2e5bd1507a1a9b1bfe4fef`
- **Role / Auth:** `principal`
- **Status:** `200` (expected: 200 / 201) · **Durasi:** 143 ms
- **Headers:**
```json
{
  "Authorization": "Bearer eyJhbGciOiJIUzI1...-vwPX8ifZs"
}
```
- **Response Body:**
```json
{
  "success": true,
  "data": {
    "deleted": true
  }
}
```

### 14. Principal Dashboard

#### #82 — Get Dashboard Summary (Principal) (PASS)
- **Endpoint:** `GET /api/v1/sma-testing/principal/dashboard-summary?date=2026-12-25`
- **Role / Auth:** `principal`
- **Status:** `200` (expected: 200 / 201) · **Durasi:** 405 ms
- **Headers:**
```json
{
  "Authorization": "Bearer eyJhbGciOiJIUzI1...-vwPX8ifZs"
}
```
- **Response Body:**
```json
{
  "success": true,
  "data": {
    "timezone": "Asia/Jakarta",
    "date": "2026-12-25",
    "activeAcademicYear": {
      "id": "6b2e5bc6507a1a9b1bfe4fa9",
      "year": "2026/2027",
      "activeSemester": "ganjil"
    },
    "counts": {
      "totalStudents": 1,
      "activeStudents": 1,
      "totalTeachers": 1,
      "totalClasses": 1,
      "totalSubjects": 1,
      "totalSchedules": 1,
      "totalAnnouncements": 1
    },
    "attendanceToday": {
      "date": "2026-12-25",
      "hadir": 1,
      "izin": 0,
      "sakit": 0,
      "alpa": 0,
      "total": 1
    },
    "journalsToday": 1,
    "averageGrade": 92,
    "recentAnnouncements": [
      {
        "id": "6b2e5bd1507a1a9b1bfe4fed",
        "title": "Pengumuman Testing Updated",
        "targetRoles": [
          "admin",
          "principal",
          "teacher",
          "student"
        ],
        "publishedAt": "2026-12-25T12:04:33.542Z"
      }
    ]
  }
}
```

### 15. Student Portal

#### #83 — Get Student Portal (Student) (PASS)
- **Endpoint:** `GET /api/v1/sma-testing/student/portal`
- **Role / Auth:** `student`
- **Status:** `200` (expected: 200 / 201) · **Durasi:** 180 ms
- **Headers:**
```json
{
  "Authorization": "Bearer eyJhbGciOiJIUzI1...s_cKsz5Brg"
}
```
- **Response Body:**
```json
{
  "success": true,
  "data": {
    "profile": {
      "id": "6b2e5bc9507a1a9b1bfe4fbe",
      "nisn": "9900112201",
      "name": "Siswa Testing Updated",
      "gender": "L",
      "status": "active"
    },
    "academicYear": {
      "id": "6b2e5bc6507a1a9b1bfe4fa9",
      "year": "2026/2027",
      "activeSemester": "ganjil"
    },
    "class": {
      "id": "6b2e5bc9507a1a9b1bfe4fc5",
      "name": "X Testing 1",
      "grade": "10",
      "major": "IPA Testing Updated"
    },
    "schedules": [
      {
        "id": "6b2e5bce507a1a9b1bfe4fda",
        "day": "senin",
        "startTime": "07:30",
        "endTime": "09:30",
        "subject": {
          "code": "TST01",
          "name": "Matematika Testing Updated"
        },
        "teacher": {
          "name": "Guru Testing Updated"
        }
      }
    ],
    "attendanceSummary": {
      "hadir": 1,
      "izin": 0,
      "sakit": 0,
      "alpa": 0,
      "total": 1
    },
    "recentAttendances": [
      {
        "id": "6b2e5bcff50e4545b932a3ad",
        "date": "2026-12-25",
        "status": "hadir"
      }
    ],
    "grades": [
      {
        "id": "6b2e5bcf507a1a9b1bfe4fe1",
        "semester": "ganjil",
        "type": "tugas",
        "score": 92,
        "subject": {
          "code": "TST01",
          "name": "Matematika Testing Updated"
        }
      }
    ],
    "announcements": [
      {
        "id": "6b2e5bd1507a1a9b1bfe4fed",
        "title": "Pengumuman Testing Updated",
        "content": "Ini adalah isi pengumuman testing untuk semua role.",
        "publishedAt": "2026-12-25T12:04:33.542Z"
      }
    ]
  }
}
```

### 16. Public Schedule

#### #84 — Get Public Schedule (Tanpa Auth) (PASS)
- **Endpoint:** `GET /api/v1/sma-testing/public/schedule?page=1&limit=20`
- **Role / Auth:** `Publik`
- **Status:** `200` (expected: 200 / 201) · **Durasi:** 116 ms
- **Response Body:**
```json
{
  "success": true,
  "data": [
    {
      "semester": "ganjil",
      "day": "senin",
      "startTime": "07:30",
      "endTime": "09:30",
      "class": {
        "name": "X Testing 1",
        "grade": "10",
        "major": "IPA Testing Updated"
      },
      "subject": {
        "code": "TST01",
        "name": "Matematika Testing Updated"
      },
      "teacher": {
        "name": "Guru Testing Updated"
      }
    }
  ],
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 1
  }
}
```
