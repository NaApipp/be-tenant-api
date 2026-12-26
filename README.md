# API Tenant SIMS

Backend REST API **Multi-Tenant School Platform (SIMS)** berbasis **Express**, **TypeScript**, dan **MongoDB**, dengan validasi input menggunakan **Zod** serta spesifikasi **OpenAPI 3.0.3**. Project ini mendukung eksekusi lokal maupun deployment serverless di **Vercel**.

---

## Tech Stack

- **Runtime & Framework:** Node.js, Express (`^5.3.0`), TypeScript
- **Database:** MongoDB (`mongodb ^7.10.1`) — isolasi database per tenant (`school.dbName` atau `sims_<schoolId>`)
- **Validasi Schema:** Zod (`^4.6.7`)
- **Autentikasi & Keamanan:** `jsonwebtoken` (JWT Bearer access token), `bcryptjs`, refresh token di DB tenant, `cors`
- **Dokumentasi API:** OpenAPI 3.0.3 (`src/docs/openapi.ts` & `openapi.json`), Markdown (`API_DOCS.md` & `FE_INTEGRATION_API.md`)
- **Deployment:** Vercel (`vercel.json` & `api/index.ts`)

---

## Struktur Direktori

```text
api-tenant/
├── api/
│   └── index.ts                    # Entry point serverless untuk Vercel
├── src/
│   ├── app.ts                      # Konfigurasi Express, CORS, tenant & error middleware
│   ├── server.ts                   # Entry point server pengembangan lokal
│   ├── config/
│   │   ├── env.ts                  # Konfigurasi environment variable
│   │   └── mongo.ts                # Koneksi MongoClient (Admin DB & Tenant DB)
│   ├── database/
│   │   ├── collections.ts          # Definisi interface & helper koleksi Admin/Tenant
│   │   └── indexes.ts              # Index MongoDB per tenant
│   ├── docs/
│   │   ├── API_DOCS.md             # Daftar endpoint & aturan bisnis Fase 1 & 2
│   │   ├── FE_INTEGRATION_API.md   # Panduan integrasi lengkap untuk Frontend
│   │   ├── openapi.ts              # Spesifikasi OpenAPI 3.0.3
│   │   └── swagger.ts              # Router Swagger UI (/api-docs & /api-docs.json)
│   ├── middlewares/
│   │   ├── auth.ts                 # Verifikasi JWT & cek TENANT_MISMATCH
│   │   ├── error.ts                # Global error handler
│   │   ├── role.ts                 # Role-based access control (RBAC)
│   │   ├── tenant.ts               # Resolusi :schoolSlug -> sekolah aktif & Tenant DB
│   │   └── validate.ts             # Middleware validasi Zod (params, query, body)
│   ├── modules/
│   │   ├── auth/                   # Login, refresh, logout, first-login-change, me
│   │   ├── academic-years/         # Tahun ajaran & semester aktif
│   │   ├── subjects/               # Mata pelajaran
│   │   ├── teachers/               # Data guru & akun login guru
│   │   ├── students/               # Data siswa & akun login siswa
│   │   ├── classes/                # Kelas, wali kelas, & enrollment siswa
│   │   ├── accounts/               # Manajemen akun user tenant
│   │   ├── invoices/               # Daftar & detail invois sekolah (read-only)
│   │   ├── schedules/              # Jadwal pelajaran & deteksi bentrok
│   │   ├── attendances/            # Absensi harian massal (upsert) & koreksi
│   │   ├── grades/                 # Nilai siswa (tugas, UTS, UAS)
│   │   ├── journals/               # Jurnal mengajar guru
│   │   ├── announcements/          # Pengumuman berbasis target role
│   │   ├── principal/              # Dashboard summary kepala sekolah
│   │   ├── student-portal/         # Portal agregat siswa
│   │   └── public/                 # Jadwal pelajaran publik (tanpa login)
│   ├── routes/
│   │   └── index.ts                # Router /api/v1/:schoolSlug
│   ├── types/
│   │   └── express.d.ts
│   └── utils/                      # Helper crypto, errors, jwt, token, response, origin
├── openapi.json                    # Spesifikasi OpenAPI 3.0.3 statis
├── TEST_REPORT.md                  # Laporan hasil pengujian seluruh endpoint
├── package.json
├── tsconfig.json
└── vercel.json
```

---

## Prasyarat & Instalasi

1. Pastikan **Node.js** dan **npm** sudah terpasang.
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
```

### Daftar Environment Variable

| Variabel | Wajib | Default | Keterangan |
|---|---|---|---|
| `MONGODB_URI` | Ya | - | Connection string MongoDB |
| `DB_DASHBOARD_ADMIN` | Ya | - | Nama database admin (berisi `schools`, `invoices`, dll.) |
| `JWT_SECRET` | Ya | - | Secret key penandatanganan JWT access token |
| `PORT` | Tidak | `3000` | Port server lokal |
| `NODE_ENV` | Tidak | `development` | Mode runtime (`development` mengaktifkan global client caching) |
| `ACCESS_TOKEN_TTL` | Tidak | `15m` | Masa berlaku JWT access token |
| `REFRESH_TOKEN_TTL_DAYS` | Tidak | `7` | Masa berlaku refresh token (hari) |

---

## Menjalankan Project

| Perintah | Deskripsi |
|---|---|
| `npm run dev` | Menjalankan server lokal dengan hot-reload (`tsx watch src/server.ts`) |
| `npm run build` | Mengompilasi TypeScript ke folder `dist/` (`tsc`) |
| `npm start` | Menjalankan hasil build produksi (`node dist/server.js`) |

Server lokal berjalan di `http://localhost:3000` (atau sesuai `PORT` pada `.env`).

---

## Dokumentasi API

- **Daftar Endpoint & Aturan Bisnis:** [API_DOCS.md](src/docs/API_DOCS.md)
- **Panduan Integrasi Frontend:** [FE_INTEGRATION_API.md](src/docs/FE_INTEGRATION_API.md)
- **Spesifikasi OpenAPI 3.0.3:** [openapi.json](openapi.json) & [openapi.ts](src/docs/openapi.ts)
- **Laporan Hasil Testing (84/84 PASS):** [TEST_REPORT.md](TEST_REPORT.md)

---

## Ringkasan Modul Endpoint

- **Health Check:** `GET /` → `{ "message": "API Tenant SIMS Active" }`
- **Base Path Tenant:** `/api/v1/:schoolSlug`

### Fase 1 (Master & Auth)
- `/auth` — `POST /login`, `POST /refresh`, `POST /logout`, `POST /first-login-change`, `GET /me`
- `/academic-years` — CRUD tahun ajaran & semester aktif (`admin`)
- `/subjects` — CRUD mata pelajaran (`admin`)
- `/teachers` — CRUD guru & auto-create akun (`admin`)
- `/students` — CRUD siswa & auto-create akun (`admin`)
- `/classes` — CRUD kelas, set wali kelas (`PUT /:id/homeroom`), daftar/enroll siswa (`GET/POST /:id/students`) (`admin`)
- `/accounts` — List, update, dan aksi massal akun (`POST /bulk`) (`admin`)
- `/invoices` — List & detail invois sekolah read-only (`admin`)

### Fase 2 (Akademik)
- `/schedules` — Manajemen jadwal pelajaran + deteksi bentrok (`409`)
- `/attendances` — Input absensi massal harian (`upsert`) & koreksi status
- `/grades` — Input & kelola nilai siswa (`tugas`, `uts`, `uas`)
- `/journals` — Jurnal mengajar guru (unik per `scheduleId + date`)
- `/announcements` — Pengumuman berbasis `targetRoles`
- `/principal/dashboard-summary` — Ringkasan dashboard kepala sekolah (`principal`)
- `/student/portal` — Portal agregat siswa (`student`)
- `/public/schedule` — Jadwal pelajaran publik tanpa autentikasi

---

## Deployment (Vercel)

Project dikonfigurasi untuk Vercel melalui `vercel.json`:
- Seluruh request (`/(.*)`) diarahkan ke `/api` (`api/index.ts`).
- `api/index.ts` mengekspor instance Express `app` dari `src/app.ts`.
