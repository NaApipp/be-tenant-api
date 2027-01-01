# API Tenant SIMS

Backend REST API **Multi-Tenant School Platform (SIMS)** berbasis **Express 5**, **TypeScript**, dan **MongoDB Native Driver**, dengan validasi input **Zod**, ekspor/impor **Excel/CSV**, notifikasi email **Resend**, serta dokumentasi interaktif **OpenAPI 3.0.3 (Swagger UI)**. Project ini mendukung eksekusi lokal maupun deployment serverless di **Vercel**.

---

## Tech Stack

- **Runtime & Framework:** Node.js, Express (`^5.3.0`), TypeScript
- **Database:** MongoDB Native Driver (`mongodb ^7.10.1`) — satu `MongoClient` terpusat dengan isolasi database per sekolah (`school.dbName` atau fallback `sims_<schoolId>`)
- **Validasi Schema:** Zod (`^4.6.7`) dengan `.strict()` pada `params`, `query`, dan `body`
- **Autentikasi & Keamanan:**
  - `jsonwebtoken` / `jose` (JWT Bearer `accessToken` short-lived + `refreshToken` tersimpan hash di DB tenant)
  - `bcryptjs` untuk hashing password & `securityPin`
  - Isolasi tenant ketat (`schoolId` JWT wajib cocok dengan `:schoolSlug` → `403 TENANT_MISMATCH`)
  - Autentikasi lintas tenant `super_service` dengan token revocation di Admin DB
- **File & Dokumen:** `multer` (upload gambar maks 2 MB & Excel/CSV), `xlsx` (import guru/siswa & ekspor rekap absensi `.xlsx`/`.csv`)
- **Email Notifikasi:** `resend` (opsional untuk pengiriman email pengingat validasi E-Rapor ke wali kelas)
- **Dokumentasi API:** OpenAPI 3.0.3 (`src/docs/openapi.ts` & `swagger-ui-express`), Markdown (`API_DOCS.md` & `FE_INTEGRATION_API.md`)
- **Deployment:** Vercel (`vercel.json` & `api/index.ts`)

---

## Arsitektur Multi-Tenant & Alur Request

### Pemisahan Database
| Database | Koleksi Utama | Akses |
|---|---|---|
| **Admin DB** (`DB_DASHBOARD_ADMIN`) | `schools`, `invoices`, `vendor_admin`, `super_service_revoked_tokens` | **Read-only** untuk data sekolah/invois; baca/tulis hanya untuk sesi auth `super_service` |
| **Tenant DB** (`<school.dbName>` atau `sims_<schoolId>`) | `users`, `auth_tokens`, `students`, `teachers`, `academic_years`, `classes`, `enrollments`, `subjects`, `schedules`, `schedule_settings`, `rooms`, `attendances`, `grades`, `journals`, `announcements`, `report_card_submissions`, `report_cards`, `report_card_settings`, `school_profile`, `notifications`, `student_mutations`, `expenses`, `audit_logs` | **Baca & Tulis** (terisolasi per sekolah) |

### Pipeline Middleware
Setiap request ke `/api/v1/:schoolSlug/*` melewati alur:
1. `CORS` (`src/utils/origin.ts` + `localhost`/`127.0.0.1` otomatis diizinkan)
2. `tenantMiddleware` — mencocokkan `:schoolSlug` terhadap sekolah berstatus `"paid"` di Admin DB, lalu menyuntikkan `res.locals.school` dan `res.locals.db`
3. `authMiddleware` — memverifikasi Bearer JWT dan mencocokkan `schoolId` token dengan tenant aktif (`403 TENANT_MISMATCH` jika berbeda)
4. `requireRole(...)` — Role-Based Access Control (`admin`, `principal`, `teacher`, `student`)
5. `validate(zodSchema)` — validasi `params`, `query`, dan `body`
6. `controller` → `service` (aturan bisnis & ownership check) → `repository` (query MongoDB)
7. `errorMiddleware` — format error terstandar tanpa membocorkan stack trace

---

## Struktur Direktori

```text
api-tenant/
├── api/
│   └── index.ts                    # Entry point serverless untuk Vercel
├── src/
│   ├── app.ts                      # Konfigurasi Express, CORS, routing utama & error handler
│   ├── server.ts                   # Entry point server pengembangan lokal
│   ├── config/
│   │   ├── env.ts                  # Validasi & pemetaan environment variable
│   │   └── mongo.ts                # Koneksi tunggal MongoClient (getAdminDb & getTenantDb)
│   ├── database/
│   │   ├── collections.ts          # Tipe dokumen TypeScript & helper koleksi Admin/Tenant
│   │   └── indexes.ts              # Pembuatan index MongoDB idempotent per tenant
│   ├── docs/
│   │   ├── API_DOCS.md             # Ringkasan endpoint, role, & aturan bisnis lengkap
│   │   ├── FE_INTEGRATION_API.md   # Panduan integrasi Frontend (payload, response, error code)
│   │   ├── openapi.ts              # Spesifikasi OpenAPI 3.0.3 untuk Swagger UI
│   │   └── swagger.ts              # Router Swagger UI (/api-docs & /api-docs.json)
│   ├── middlewares/
│   │   ├── auth.ts                 # Verifikasi JWT tenant & cek TENANT_MISMATCH
│   │   ├── error.ts                # Global error handler
│   │   ├── role.ts                 # Middleware RBAC
│   │   ├── superServiceAuth.ts     # Autentikasi & cek token revocation super_service
│   │   ├── tenant.ts               # Resolusi :schoolSlug -> sekolah aktif & Tenant DB
│   │   ├── upload.ts               # Multer upload gambar (<=2MB) & Excel/CSV
│   │   └── validate.ts             # Middleware validasi Zod
│   ├── modules/
│   │   ├── academic-years/         # Tahun ajaran & semester aktif
│   │   ├── accounts/               # Manajemen akun user tenant, bulk action, reset password, delete
│   │   ├── alumni/                 # Arsip kelulusan, nomor ijazah/SKL, & cetak dokumen alumni
│   │   ├── announcements/          # Pengumuman sekolah & kelas berbasis target role
│   │   ├── attendances/            # Absensi harian massal (upsert), koreksi, & ekspor XLSX/CSV
│   │   ├── auth/                   # Login, refresh, logout, forgot-password, security-pin, me
│   │   ├── classes/                # Kelas, wali kelas, & enrollment siswa
│   │   ├── expenses/               # Pencatatan pengeluaran operasional sekolah (tenant DB)
│   │   ├── grades/                 # Nilai siswa (tugas, UTS, UAS)
│   │   ├── invoices/               # Daftar & detail invois sekolah (read-only dari Admin DB)
│   │   ├── journals/               # Jurnal mengajar guru
│   │   ├── monitoring/             # Monitoring input nilai guru & kirim pengingat deadline
│   │   ├── notifications/          # Notifikasi in-app (unread count, mark as read)
│   │   ├── principal/              # Dashboard summary kepala sekolah
│   │   ├── promotions/             # Kenaikan kelas & kelulusan massal (batch)
│   │   ├── public/                 # Endpoint publik tanpa login (jadwal & profil kop sekolah)
│   │   ├── report-cards/           # Alur lengkap E-Rapor (submit, validasi, forward TU, cetak, settings)
│   │   ├── rooms/                  # Master ruang kelas, lab, aula, lapangan
│   │   ├── schedule-settings/      # Konfigurasi hari aktif & slot jam pelajaran/istirahat
│   │   ├── schedules/              # Jadwal pelajaran, bulk create, & cek bentrok kelas/guru/ruang
│   │   ├── school-profile/         # Profil sekolah, NPSN, visi/misi, kop surat, & upload logo/foto
│   │   ├── student-mutations/      # CRUD arsip mutasi siswa (masuk, keluar, pindah kelas)
│   │   ├── student-portal/         # Portal agregat siswa (self-service)
│   │   ├── students/               # Data siswa, biodata lengkap, pas foto, & import Excel/JSON
│   │   ├── subjects/               # Mata pelajaran
│   │   ├── superService_auth/      # Login, logout, me, & ganti password super_service
│   │   ├── superService_schools/   # List sekolah aktif & slug untuk super_service
│   │   └── teachers/               # Data guru, akun login, & import Excel/JSON
│   ├── routes/
│   │   └── index.ts                # Agregasi router /api/v1/:schoolSlug
│   ├── scripts/
│   │   └── seed-dummy.ts           # Script seeding data dummy untuk pengujian
│   ├── types/
│   │   └── express.d.ts            # Deklarasi tipe Express.Locals
│   └── utils/                      # crypto, errors, escapeRegex, excel, jwt, objectId, origin, response, token
├── openapi.json                    # Spesifikasi OpenAPI 3.0.3 statis
├── TEST_REPORT.md                  # Laporan hasil pengujian endpoint
├── API_TEST_REPORT.md              # Laporan pengujian API lanjutan
├── package.json
├── tsconfig.json
└── vercel.json
```

---

## Prasyarat & Instalasi

1. Pastikan **Node.js** (disarankan v18+) dan **npm** sudah terpasang.
2. Install dependencies:

```bash
npm install
```

3. Buat file `.env` di root project:

```env
PORT=3000
NODE_ENV=development
MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>/<db>?retryWrites=true&w=majority
DB_DASHBOARD_ADMIN=<nama_database_admin>
JWT_SECRET=<secret_key_jwt>
ACCESS_TOKEN_TTL=15m
REFRESH_TOKEN_TTL_DAYS=7
RESEND_API_KEY=
RESEND_FROM_EMAIL=SIMS <no-reply@resend.dev>
```

### Daftar Environment Variable

| Variabel | Wajib | Default | Keterangan |
|---|---|---|---|
| `MONGODB_URI` | Ya | - | Connection string MongoDB cluster |
| `DB_DASHBOARD_ADMIN` | Ya | - | Nama database admin (berisi `schools`, `invoices`, `vendor_admin`) |
| `JWT_SECRET` | Ya | - | Secret key penandatanganan JWT access token & super_service token |
| `PORT` | Tidak | `3000` | Port server lokal |
| `NODE_ENV` | Tidak | `development` | Mode runtime (`development` mengaktifkan global client caching) |
| `ACCESS_TOKEN_TTL` | Tidak | `15m` | Masa berlaku JWT access token |
| `REFRESH_TOKEN_TTL_DAYS` | Tidak | `7` | Masa berlaku refresh token (hari) |
| `RESEND_API_KEY` | Tidak | - | API key Resend untuk pengiriman email notifikasi wali kelas |
| `RESEND_FROM_EMAIL` | Tidak | `SIMS <no-reply@resend.dev>` | Alamat pengirim email Resend |

---

## Menjalankan Project

| Perintah | Deskripsi |
|---|---|
| `npm run dev` | Menjalankan server lokal dengan hot-reload (`tsx watch src/server.ts`) |
| `npm run build` | Mengompilasi TypeScript ke folder `dist/` (`tsc`) |
| `npm start` | Menjalankan hasil build produksi (`node dist/server.js`) |

Server lokal berjalan di `http://localhost:3000` (atau sesuai `PORT` pada `.env`).

---


## Ringkasan Modul Endpoint

- **Health Check:** `GET /` → `{ "message": "API Tenant SIMS Active" }`
- **Base Path Tenant:** `/api/v1/:schoolSlug`
- **Base Path Super Service:** `/api/v1/super-service`

### Fase 1 (Master, Auth, & Administrasi)
- `/auth` — Login, refresh token, logout, lupa password (`securityPin`), ganti password awal (`mustSetPassword`), dan `/me`
- `/academic-years` — CRUD tahun ajaran & semester aktif (`admin`)
- `/subjects` — CRUD mata pelajaran (`admin`)
- `/teachers` — CRUD guru, auto-create akun, download template Excel, import `.xlsx`/`.csv`/JSON (`admin`)
- `/students` — CRUD siswa, biodata lengkap, pas foto base64, download template Excel, import `.xlsx`/`.csv`/JSON (`admin`; `GET /:id` juga dapat diakses `teacher`; upload pas foto juga dapat oleh `student`)
- `/classes` — CRUD kelas, set wali kelas (`PUT /:id/homeroom`), daftar/enroll siswa (`GET/POST /:id/students`)
- `/accounts` — List, update, bulk action (`activate`, `deactivate`, `revoke_tokens`), reset password, hard delete (`DELETE /:id`), & buat akun admin TU (`POST /admin` oleh `super_service`)
- `/invoices` — List & detail invois sekolah read-only dari Admin DB (`admin`)
- `/expenses` — CRUD pencatatan pengeluaran operasional sekolah di Tenant DB (`admin`, `principal` read)
- `/school-profile` — Profil sekolah, NPSN, visi/misi, kop surat, & upload logo/foto (`super_service`, `admin`, `principal`)

### Fase 2 (Akademik, E-Rapor, & Arsip)
- `/schedule-settings` — Konfigurasi hari aktif (`senin`–`sabtu`) & slot jam pelajaran/istirahat
- `/rooms` — Master ruang (kelas, lab, lapangan, aula)
- `/schedules` — Manajemen jadwal pelajaran (`roomId`/`room`), `POST /bulk` (partial success), validasi terhadap `schedule-settings`, & cek bentrok `409` (kelas/guru/ruang)
- `/attendances` — Input absensi massal harian (`upsert`), koreksi status, & ekspor `.xlsx`/`.csv` (`GET /export`)
- `/grades` — Input & kelola nilai siswa (`tugas`, `uts`, `uas`) sesuai jadwal mengajar guru
- `/report-cards` — Alur lengkap E-Rapor: submit mapel guru, validasi wali kelas (`promotionDecision`, `promotedToGrade`), teruskan ke TU, cetak individual/massal, notifikasi wali kelas, & pengaturan pengesahan rapor
- `/monitoring` — Monitoring progres input nilai guru per kelas/mapel & kirim pengingat deadline
- `/notifications` — Notifikasi in-app untuk seluruh role
- `/journals` — Jurnal mengajar guru (unik per `scheduleId + date`)
- `/announcements` — Pengumuman sekolah & kelas berbasis `targetRoles` / `targetClassIds`
- `/principal/dashboard-summary` — Ringkasan dashboard kepala sekolah (`principal`)
- `/student/portal` — Portal agregat siswa (`student`)
- `/promotions/batch` — Eksekusi kenaikan kelas & kelulusan massal (otomatis mengisi data kelulusan alumni)
- `/student-mutations` — CRUD arsip mutasi siswa (`masuk`, `keluar`, `pindah_kelas`) dengan sinkronisasi status & enrollment
- `/alumni` — Arsip kelulusan, nomor ijazah/SKL, & cetak SKL/Ijazah
- `/public` — `GET /public/schedule` & `GET /public/school-profile` tanpa login

### Super Service (Lintas Tenant)
- `/api/v1/super-service/auth` — `POST /login`, `POST /logout`, `GET /me`, `POST /change-password`
- `/api/v1/super-service/schools` — List sekolah aktif & `schoolSlug` dari Admin DB

---

## Konvensi Data & Keamanan

- **Timezone:** `Asia/Jakarta`
- **Format Tanggal & Jam:** `YYYY-MM-DD` dan `HH:mm` (24 jam)
- **Password Default / Tanggal Lahir:** 6 digit `ddmmyy` (disimpan sebagai hash `bcryptjs`)
- **Format Response:**
  - Sukses: `{ "success": true, "data": ..., "meta"?: { "page", "limit", "total" } }`
  - Error: `{ "success": false, "error": { "code": "ERROR_CODE", "message": "..." } }`

---

## Deployment (Vercel)

Project dikonfigurasi untuk Vercel melalui `vercel.json`:
- Seluruh request (`/(.*)`) diarahkan ke `/api` (`api/index.ts`).
- `api/index.ts` mengekspor instance Express `app` dari `src/app.ts`.
- Saat berjalan di Vercel (`process.env.VERCEL`), Swagger UI otomatis memuat aset statis dari CDN `swagger-ui-dist`.
