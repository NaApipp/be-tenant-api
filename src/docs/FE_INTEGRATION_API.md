# Panduan Integrasi Frontend — API Tenant SIMS

Dokumentasi lengkap untuk tim Frontend (React / Vite / Next.js / Vue) dalam mengintegrasikan **Multi-Tenant School Platform (SIMS)** berbasis **REST API**.

---

## 1. Base URL & Multi-Tenant Routing

### Environment URL
| Environment | Base URL |
|---|---|
| Lokal | `http://localhost:3000` |
| Production | URL deployment backend yang aktif |

Contoh `.env` di Frontend:
```env
# Vite
VITE_API_URL=http://localhost:3000

# Next.js
NEXT_PUBLIC_API_URL=http://localhost:3000
```

### Health Check
```http
GET /
```
Response `200`:
```json
{
  "message": "API Tenant SIMS Active"
}
```

### Prefix Tenant (`/api/v1/:schoolSlug`)
Seluruh endpoint bisnis berada di bawah prefix:
```text
/api/v1/:schoolSlug
```
- `:schoolSlug` adalah slug atau nama sekolah aktif (berstatus `"paid"` di DB admin), misalnya `sma-testing` untuk sekolah `"SMA TESTING"` (case-insensitive, spasi/underscore/dash dianggap ekuivalen).
- Jika sekolah tidak ditemukan atau belum `"paid"`, backend mengembalikan `404 TENANT_NOT_FOUND`.
- `schoolId` di dalam JWT **harus cocok** dengan sekolah dari `:schoolSlug`; jika tidak cocok akan ditolak dengan `403 TENANT_MISMATCH`.

---

## 2. Konvensi Umum

### Format Data
- **Timezone:** `Asia/Jakarta`
- **Tanggal (`date`, `startDate`, `endDate`):** `YYYY-MM-DD` (contoh: `"2026-12-25"`)
- **Jam (`startTime`, `endTime`):** `HH:mm` format 24 jam `00:00` – `23:59` (contoh: `"07:30"`)
- **Datetime ISO (`publishedAt`):** ISO 8601 dengan offset (contoh: `"2026-12-25T08:00:00+07:00"`)
- **Password / `tanggal_lahir`:** 6 digit angka format `ddmmyy` (contoh: `"150590"`)
- **ID Resource:** MongoDB ObjectId 24 karakter hex (contoh: `"6b2e5bc6507a1a9b1bfe4fa9"`)

### Format Response Sukses
```json
{
  "success": true,
  "data": {}
}
```
Untuk endpoint list dengan pagination, response menyertakan `meta`:
```json
{
  "success": true,
  "data": [],
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 100
  }
}
```
> Parameter pagination standar: `page` (default `1`, min `1`), `limit` (default `20`, min `1`, max `100`).

### Format Response Error
```json
{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "Pesan error yang bisa ditampilkan ke user."
  }
}
```

---

## 3. Autentikasi & Siklus Token

API menggunakan **JWT Bearer `accessToken`** (short-lived) dan **`refreshToken`** (disimpan di DB tenant dan bisa di-revoke).

### Alur Login & `mustSetPassword`
1. User login via `POST /api/v1/:schoolSlug/auth/login` dengan `identifier` + `password` (`ddmmyy`).
   - `admin` / `principal`: `identifier` (atau `email`)
   - `teacher`: `nip` atau `email`
   - `student`: `nisn`
2. Backend mengembalikan `accessToken`, `refreshToken`, dan objek `user` (termasuk flag `mustSetPassword`).
3. Simpan `accessToken`, `refreshToken`, dan `user` (misalnya di `sessionStorage`, terisolasi per `schoolSlug` jika mendukung multi-tab).
4. **Cek `user.mustSetPassword`**:
   - Jika `true` (biasanya akun guru/siswa yang baru dibuat admin dengan password default `tanggal_lahir`), arahkan user ke halaman **Ganti Password Pertama Kali** (`POST /auth/first-login-change`).
5. Setiap request ke endpoint terproteksi wajib mengirim header:
   ```http
   Authorization: Bearer <accessToken>
   ```
6. Jika `accessToken` expired (`401 INVALID_TOKEN`), panggil `POST /auth/refresh` dengan `refreshToken` untuk mendapatkan `accessToken` baru tanpa memaksa user login ulang. Jika refresh juga gagal (`401`), bersihkan session dan arahkan ke halaman login.
7. Saat user logout, panggil `POST /auth/logout` dengan `{ refreshToken }` untuk me-revoke token di backend, lalu hapus token dari storage FE.

---

## 4. Matriks Hak Akses (Role)

Role yang tersedia: `admin`, `principal`, `teacher`, `student`, plus endpoint `Publik` (tanpa token).

| Modul | Endpoint | `admin` | `principal` | `teacher` | `student` | Publik |
|---|---| :---: | :---: | :---: | :---: | :---: |
| **Auth** | `POST /auth/login`, `/refresh`, `/logout` | ✅ | ✅ | ✅ | ✅ | ✅ |
| **Auth** | `POST /auth/first-login-change`, `GET /auth/me` | ✅ | ✅ | ✅ | ✅ | ❌ |
| **Academic Years** | `GET`, `POST`, `PATCH`, `DELETE /academic-years` | ✅ | ❌ | ❌ | ❌ | ❌ |
| **Subjects** | `GET /subjects` | ✅ | ❌ | ✅ (yg diajar) | ❌ | ❌ |
| **Subjects** | `POST`, `PATCH`, `DELETE /subjects` | ✅ | ❌ | ❌ | ❌ | ❌ |
| **Teachers** | `GET`, `POST`, `GET /:id`, `PATCH`, `DELETE /teachers` | ✅ | ❌ | ❌ | ❌ | ❌ |
| **Students** | `GET`, `POST`, `GET /:id`, `PATCH`, `DELETE /students` | ✅ | ❌ | ❌ | ❌ | ❌ |
| **Classes** | `GET /classes`, `GET /classes/:id/students` | ✅ | ❌ | ✅ (wali/yg diajar) | ❌ | ❌ |
| **Classes** | `POST`, `PATCH`, `DELETE /classes`, `PUT /:id/homeroom`, `POST /:id/students` | ✅ | ❌ | ❌ | ❌ | ❌ |
| **Accounts** | `GET /accounts`, `POST /accounts/bulk`, `PATCH /accounts/:id` | ✅ | ❌ | ❌ | ❌ | ❌ |
| **Invoices** | `GET /invoices`, `GET /invoices/:id` | ✅ | ❌ | ❌ | ❌ | ❌ |
| **Schedules** | `GET /schedules` | ✅ (all) | ✅ (all) | ✅ (miliknya) | ✅ (kelasnya) | ❌ |
| **Schedules** | `POST`, `PATCH`, `DELETE /schedules` | ✅ | ❌ | ❌ | ❌ | ❌ |
| **Attendances** | `GET /attendances` | ✅ (all) | ✅ (all) | ✅ (wali kelas) | ✅ (miliknya) | ❌ |
| **Attendances** | `POST /attendances`, `PATCH /attendances/:id` | ✅ | ❌ | ✅ (wali kelas) | ❌ | ❌ |
| **Grades** | `GET /grades` | ✅ (all) | ✅ (all) | ✅ (yg diajar) | ✅ (miliknya) | ❌ |
| **Grades** | `POST`, `PATCH`, `DELETE /grades` | ❌ | ❌ | ✅ (yg diajar) | ❌ | ❌ |
| **E-Rapor** | `POST /report-cards/submit-subject` | ❌ | ❌ | ✅ (yg diajar) | ❌ | ❌ |
| **E-Rapor** | `GET /homeroom/submissions`, `POST /homeroom/validate`, `POST /homeroom/forward-to-tu` | ❌ | ❌ | ✅ (wali kelas) | ❌ | ❌ |
| **E-Rapor** | `GET /report-cards`, `GET /report-cards/:id` | ✅ (all) | ✅ (all) | ✅ (wali kelas) | ✅ (`published`) | ❌ |
| **E-Rapor** | `GET /report-cards/my` | ❌ | ❌ | ❌ | ✅ (`published`) | ❌ |
| **E-Rapor** | `GET /report-cards/settings`, `PUT /report-cards/settings` | ✅ (`GET`/`PUT`) | ✅ (`GET`/`PUT`) | ✅ (`GET`) | ❌ | ❌ |
| **E-Rapor** | `POST /report-cards/:id/print`, `POST /report-cards/class/:classId/print` | ❌ | ❌ | ✅ (wali kelas) | ❌ | ❌ |
| **Journals** | `GET /journals` | ✅ (all) | ✅ (all) | ✅ (miliknya) | ❌ | ❌ |
| **Journals** | `POST`, `PATCH`, `DELETE /journals` | ❌ | ❌ | ✅ (miliknya) | ❌ | ❌ |
| **Announcements** | `GET /announcements` | ✅ (all) | ✅ (all) | ✅ (filtered) | ✅ (filtered) | ❌ |
| **Announcements** | `POST`, `PATCH`, `DELETE /announcements` | ✅ | ✅ | ❌ | ❌ | ❌ |
| **Principal** | `GET /principal/dashboard-summary` | ❌ | ✅ | ❌ | ❌ | ❌ |
| **Student Portal** | `GET /student/portal` | ❌ | ❌ | ❌ | ✅ | ❌ |
| **Public Schedule** | `GET /public/schedule` | ✅ | ✅ | ✅ | ✅ | ✅ |

---

## 5. Helper Request Siap Pakai (Fetch & Axios)

### Opsi A — Fetch API dengan Auto-Refresh Token
```ts
const API_URL = import.meta.env.VITE_API_URL;

export function getAuthStorageKey(schoolSlug: string) {
  return `sims_auth_${schoolSlug}`;
}

export function getSession(schoolSlug: string) {
  const raw = sessionStorage.getItem(getAuthStorageKey(schoolSlug));
  return raw ? JSON.parse(raw) : null;
}

export function setSession(schoolSlug: string, data: unknown) {
  sessionStorage.setItem(getAuthStorageKey(schoolSlug), JSON.stringify(data));
}

export function clearSession(schoolSlug: string) {
  sessionStorage.removeItem(getAuthStorageKey(schoolSlug));
}

export async function apiRequest<T = any>(
  schoolSlug: string,
  path: string,
  options: RequestInit = {},
  retry = true
): Promise<{ success: boolean; data: T; meta?: { page: number; limit: number; total: number } }> {
  const session = getSession(schoolSlug);
  const headers: Record<string, string> = {
    ...(options.body ? { "Content-Type": "application/json" } : {}),
    ...((options.headers as Record<string, string>) || {}),
    ...(session?.accessToken ? { Authorization: `Bearer ${session.accessToken}` } : {}),
  };

  const res = await fetch(`${API_URL}/api/v1/${schoolSlug}${path}`, {
    ...options,
    headers,
  });

  const payload = await res.json().catch(() => null);

  // Auto-refresh jika accessToken expired
  if (res.status === 401 && retry && session?.refreshToken && !path.startsWith("/auth/")) {
    const refreshRes = await fetch(`${API_URL}/api/v1/${schoolSlug}/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken: session.refreshToken }),
    });

    if (refreshRes.ok) {
      const refreshPayload = await refreshRes.json();
      setSession(schoolSlug, {
        ...session,
        accessToken: refreshPayload.data.accessToken,
      });
      return apiRequest<T>(schoolSlug, path, options, false);
    }

    clearSession(schoolSlug);
  }

  if (!res.ok) {
    const err = new Error(payload?.error?.message || "Request gagal") as Error & {
      status?: number;
      code?: string;
      payload?: unknown;
    };
    err.status = res.status;
    err.code = payload?.error?.code;
    err.payload = payload;
    throw err;
  }

  return payload;
}
```

### Opsi B — Axios Instance dengan Interceptor Auto-Refresh
```ts
import axios from "axios";

const API_URL = import.meta.env.VITE_API_URL;

export function createTenantApi(schoolSlug: string) {
  const storageKey = `sims_auth_${schoolSlug}`;
  const api = axios.create({
    baseURL: `${API_URL}/api/v1/${schoolSlug}`,
  });

  api.interceptors.request.use((config) => {
    const raw = sessionStorage.getItem(storageKey);
    const session = raw ? JSON.parse(raw) : null;
    if (session?.accessToken) {
      config.headers.Authorization = `Bearer ${session.accessToken}`;
    }
    return config;
  });

  api.interceptors.response.use(
    (res) => res,
    async (error) => {
      const original = error.config;
      const raw = sessionStorage.getItem(storageKey);
      const session = raw ? JSON.parse(raw) : null;

      if (
        error.response?.status === 401 &&
        !original._retry &&
        session?.refreshToken &&
        !original.url?.includes("/auth/refresh")
      ) {
        original._retry = true;
        try {
          const { data } = await axios.post(`${API_URL}/api/v1/${schoolSlug}/auth/refresh`, {
            refreshToken: session.refreshToken,
          });
          sessionStorage.setItem(
            storageKey,
            JSON.stringify({ ...session, accessToken: data.data.accessToken })
          );
          original.headers.Authorization = `Bearer ${data.data.accessToken}`;
          return api(original);
        } catch {
          sessionStorage.removeItem(storageKey);
        }
      }
      return Promise.reject(error);
    }
  );

  return api;
}
```

---

## 6. Referensi Endpoint Lengkap

Seluruh path di bawah relatif terhadap `/api/v1/:schoolSlug`.

---

### 6.1 Auth (`/auth`)

#### `POST /auth/login` (Publik)
- **Body:**
  ```json
  {
    "identifier": "admin_testing",
    "password": "010190"
  }
  ```
  - `identifier`: string (1–150 karakter)
  - `password`: string 6 digit angka (`ddmmyy`)
- **Response `200`:**
  ```json
  {
    "success": true,
    "data": {
      "accessToken": "<jwt>",
      "refreshToken": "<refresh-token>",
      "user": {
        "id": "6b2e5bc5507a1a9b1bfe4fa5",
        "identifier": "admin_testing",
        "email": "admin.testing@sma-testing.sch.id",
        "role": "admin",
        "status": "active",
        "mustSetPassword": false,
        "schoolId": "6b2d16687d43627f2158a4fe",
        "schoolName": "SMA TESTING"
      }
    }
  }
  ```

#### `GET /auth/me` (Login: semua role)
- **Response `200`:**
  ```json
  {
    "success": true,
    "data": {
      "id": "6b2e5bc5507a1a9b1bfe4fa5",
      "identifier": "admin_testing",
      "email": "admin.testing@sma-testing.sch.id",
      "role": "admin",
      "status": "active",
      "mustSetPassword": false,
      "schoolName": "SMA TESTING",
      "profile": {
        "name": "Admin Sekolah"
      }
    }
  }
  ```
- **Catatan khusus role `teacher`:** `data.profile` menyertakan status wali kelas pada tahun ajaran yang sedang aktif (`isActive: true`):
  ```json
  "profile": {
    "id": "6b2e5bc5507a1a9b1bfe4fb1",
    "nip": "198501012010011001",
    "name": "Budi Santoso",
    "subjectIds": ["6b2e5bc5507a1a9b1bfe4fc0"],
    "tanggal_lahir": "1985-01-01",
    "isHomeroomTeacher": true,
    "homeroomClass": {
      "id": "6b2e5bc5507a1a9b1bfe4fd2",
      "name": "X IPA 1",
      "grade": "10",
      "major": "IPA",
      "academicYearId": "6b2e5bc5507a1a9b1bfe4fa0",
      "academicYear": "2025/2026",
      "activeSemester": "ganjil"
    }
  }
  ```
  Jika guru tidak menjadi wali kelas pada tahun ajaran aktif (atau belum ada tahun ajaran aktif), maka `isHomeroomTeacher: false` dan `homeroomClass: null`.

#### `POST /auth/refresh` (Publik)
- **Body:** `{ "refreshToken": "<refresh-token>" }`
- **Response `200`:**
  ```json
  {
    "success": true,
    "data": {
      "accessToken": "<new-jwt>"
    }
  }
  ```

#### `POST /auth/logout` (Publik)
- **Body:** `{ "refreshToken": "<refresh-token>" }`
- **Response `200`:**
  ```json
  {
    "success": true,
    "data": {
      "message": "Logout berhasil."
    }
  }
  ```

#### `POST /auth/first-login-change` (Login: semua role)
- **Body:**
  ```json
  {
    "currentPassword": "150590",
    "newPassword": "150591"
  }
  ```
  > Kedua password wajib 6 digit angka format `ddmmyy`. Setelah berhasil, `mustSetPassword` berubah menjadi `false`.
- **Response `200`:**
  ```json
  {
    "success": true,
    "data": {
      "message": "Password berhasil diubah."
    }
  }
  ```

---

### 6.2 Academic Years (`/academic-years`) — Role: `admin`

#### `GET /academic-years`
- **Query:** `page`, `limit`, `search` (opsional)
- **Response `200`:**
  ```json
  {
    "success": true,
    "data": [
      {
        "id": "6b2e5bc6507a1a9b1bfe4fa9",
        "year": "2026/2027",
        "activeSemester": "ganjil",
        "isActive": true,
        "createdAt": "2026-12-25T12:04:22.400Z",
        "updatedAt": "2026-12-25T12:04:22.400Z"
      }
    ],
    "meta": { "page": 1, "limit": 20, "total": 1 }
  }
  ```

#### `POST /academic-years`
- **Body:**
  - `year`: string format `YYYY/YYYY` (wajib, contoh `"2026/2027"`)
  - `activeSemester`: `"ganjil" | "genap"` (default `"ganjil"`)
  - `isActive`: boolean (default `false`; jika `true`, tahun ajaran lain otomatis dinonaktifkan)
- **Response `201`:** objek academic year.

#### `PATCH /academic-years/:id`
- **Body:** minimal 1 field dari `year`, `activeSemester`, `isActive`.
- **Response `200`:** objek academic year terbaru.

#### `DELETE /academic-years/:id`
- **Response `200`:** `{ "success": true, "data": { "deleted": true, "id": "..." } }`

---

### 6.3 Subjects (`/subjects`)

#### `GET /subjects` — Role: `admin`, `teacher`
- **Query:** `page`, `limit`, `search`
- **Aturan Role:** `teacher` hanya melihat mata pelajaran yang diajarnya pada tahun ajaran aktif (berdasarkan `schedules`).

#### `POST /subjects` — Role: `admin`
- **Body:**
  ```json
  {
    "code": "MTK01",
    "name": "Matematika"
  }
  ```
  - `code`: string (1–20 karakter, otomatis uppercase di backend)
  - `name`: string (1–100 karakter)
- **Response `201`:** `{ "success": true, "data": { "id": "...", "code": "MTK01", "name": "Matematika", ... } }`

#### `PATCH /subjects/:id`
- **Body:** minimal 1 field dari `code`, `name`.

#### `DELETE /subjects/:id`
- **Response `200`:** `{ "success": true, "data": { "deleted": true, "id": "..." } }`

---

### 6.4 Teachers (`/teachers`) — Role: `admin`

> Membuat guru otomatis membuat akun login dengan `role: "teacher"`, `mustSetPassword: true`, dan password awal = `tanggal_lahir` (`ddmmyy`).

#### `GET /teachers`
- **Query:** `page`, `limit`, `search`

#### `POST /teachers`
- **Body:**
  ```json
  {
    "nip": "199001012020011001",
    "email": "guru@sekolah.sch.id",
    "name": "Budi Santoso",
    "subjectIds": ["6b2e5bc7507a1a9b1bfe4faf"],
    "tanggal_lahir": "150590"
  }
  ```
  - Wajib minimal `nip` **atau** `email` untuk login.
  - `subjectIds`: array ObjectId (default `[]`).
  - `tanggal_lahir`: 6 digit `ddmmyy`.
- **Response `201`:**
  ```json
  {
    "success": true,
    "data": {
      "id": "6b2e5bc7507a1a9b1bfe4fb6",
      "userId": "6b2e5bc7507a1a9b1bfe4fb5",
      "nip": "199001012020011001",
      "email": "guru@sekolah.sch.id",
      "name": "Budi Santoso",
      "subjectIds": ["6b2e5bc7507a1a9b1bfe4faf"],
      "tanggal_lahir": "150590",
      "createdAt": "...",
      "updatedAt": "..."
    }
  }
  ```

#### `GET /teachers/:id`
- **Response `200`:** detail guru.

#### `PATCH /teachers/:id`
- **Body:** minimal 1 field dari `nip` (nullable), `email` (nullable), `name`, `subjectIds`, `tanggal_lahir`.

#### `DELETE /teachers/:id`
- **Response `200`:** `{ "success": true, "data": { "deleted": true, "id": "..." } }`

#### `GET /teachers/import/template`
- Mengunduh file `.xlsx` template import guru (`nip`, `email`, `name`, `tanggal_lahir`, `subjects`).

#### `POST /teachers/import`
- Upload file `.xlsx`, `.xls`, atau `.csv` (`multipart/form-data` dengan field `file`, maks 4 MB / 500 baris).
- Kolom `subjects` dapat diisi kode atau nama mata pelajaran dipisahkan koma (misal `"MTK01, FIS01"`), otomatis dicocokkan ke `subjectIds`.
- **Response `200` (Partial Success):** `{ totalRows, successCount, failedCount, inserted, errors: [{ row, identifier, message }] }`.

#### `POST /teachers/bulk`
- **Body:** `{ "teachers": [...] }` (maks 500 item; mendukung `subjectIds` maupun `subjects` berupa array kode/nama mapel).
- **Response `200`:** format sama dengan `/teachers/import`.

---

### 6.5 Students (`/students`) — Role: `admin`

> Membuat siswa otomatis membuat akun login dengan `role: "student"`, `identifier = nisn`, `mustSetPassword: true`, dan password awal = `tanggal_lahir` (`ddmmyy`).

#### `GET /students`
- **Query:** `page`, `limit`, `search`, `status` (`"active" | "inactive"`)

#### `POST /students`
- **Body:**
  ```json
  {
    "nisn": "9900112201",
    "name": "Andi Pratama",
    "gender": "L",
    "status": "active",
    "tanggal_lahir": "101008",
    "birthPlace": "Jakarta",
    "religion": "Islam",
    "childOrder": 1,
    "familyStatus": "Anak Kandung",
    "address": "Jl. Merdeka No. 10",
    "phone": "081234567890",
    "admission": {
      "className": "X IPA 1",
      "acceptedDate": "2026-07-15",
      "semester": "ganjil"
    },
    "previousEducation": {
      "schoolName": "SMPN 1 Jakarta",
      "schoolAddress": "Jl. Pendidikan No. 1",
      "certificateYear": "2026",
      "certificateNumber": "DN-01/SMP/00123",
      "skhunYear": "2026",
      "skhunNumber": "SKHUN-00123"
    },
    "parents": {
      "fatherName": "Ahmad Santoso",
      "motherName": "Siti Aminah",
      "address": "Jl. Merdeka No. 10",
      "phone": "081298765432",
      "fatherOccupation": "Wiraswasta",
      "motherOccupation": "Ibu Rumah Tangga"
    },
    "guardian": {
      "name": "",
      "address": "",
      "phone": "",
      "occupation": ""
    }
  }
  ```
  - Field wajib: `nisn`, `name`, `gender` (`"L" | "P"`), `tanggal_lahir` (6 digit `ddmmyy`).
  - Field opsional: `status` (default `"active"`), `birthPlace`, `religion`, `childOrder`, `familyStatus`, `address`, `phone`, `admission`, `previousEducation`, `parents`, `guardian`.
- **Response `201`:** objek student lengkap (termasuk `id`, `userId`, dan seluruh field biodata).

#### `GET /students/:id`
- **Response `200`:** detail siswa beserta biodata lengkap.

#### `PATCH /students/:id`
- **Body:** minimal 1 field dari `nisn`, `name`, `gender`, `status`, `tanggal_lahir`, atau field biodata opsional (`birthPlace`, `religion`, `childOrder`, `familyStatus`, `address`, `phone`, `admission`, `previousEducation`, `parents`, `guardian`).

#### `DELETE /students/:id`
- **Response `200`:** `{ "success": true, "data": { "deleted": true, "id": "..." } }`

#### `GET /students/import/template`
- Mengunduh file `.xlsx` template import siswa beserta seluruh kolom biodata lengkap rapor.

#### `POST /students/import`
- Upload file `.xlsx`, `.xls`, atau `.csv` (`multipart/form-data` dengan field `file`, maks 4 MB / 500 baris).
- Mendukung `tanggal_lahir` format `ddmmyy`, `YYYY-MM-DD`, maupun `DD/MM/YYYY`.
- **Response `200` (Partial Success):** `{ totalRows, successCount, failedCount, inserted, errors: [{ row, identifier, message }] }`.

#### `POST /students/bulk`
- **Body:** `{ "students": [...] }` (maks 500 item).
- **Response `200`:** format sama dengan `/students/import`.

---

### 6.6 Classes (`/classes`)

#### `GET /classes` — Role: `admin`, `teacher`
- **Query:** `page`, `limit`, `search`, `academicYearId`
- **Aturan Role:** `teacher` hanya melihat kelas yang ia walikan (`homeroomTeacherId`) atau kelas yang ia ajar sesuai jadwal (`schedules`).

#### `POST /classes` — Role: `admin`
- **Body:**
  ```json
  {
    "name": "X IPA 1",
    "grade": "10",
    "major": "IPA",
    "academicYearId": "6b2e5bc6507a1a9b1bfe4fa9",
    "homeroomTeacherId": null
  }
  ```
  - `major` & `homeroomTeacherId` opsional.

#### `PATCH /classes/:id`
- **Body:** minimal 1 field dari `name`, `grade`, `major` (nullable), `academicYearId`.

#### `DELETE /classes/:id`
- Ditolak jika masih ada siswa terdaftar (`enrollments`) di kelas tersebut.

#### `PUT /classes/:id/homeroom`
- **Body:** `{ "homeroomTeacherId": "<teacherId>" }` atau `{ "homeroomTeacherId": null }` untuk menghapus wali kelas.
- **Catatan:** 1 guru hanya dapat menjadi wali kelas untuk maksimal 1 kelas dalam 1 tahun ajaran yang sama (jika sudah menjadi wali kelas lain pada tahun ajaran tersebut, mengembalikan `409 HOMEROOM_TEACHER_CONFLICT`).

#### `GET /classes/:id/students` — Role: `admin`, `teacher`
- **Query:** `page`, `limit`, `search`
- **Aturan Role:** `teacher` hanya dapat mengakses kelas yang ia walikan atau ia ajar (`403 FORBIDDEN` jika bukan).
- **Response `200`:** list siswa yang terdaftar di kelas tersebut beserta `meta`.

#### `POST /classes/:id/students`
- **Body:**
  ```json
  {
    "studentIds": ["6b2e5bc9507a1a9b1bfe4fbe"]
  }
  ```
  - Min 1, max 100 `studentId` per request.
- **Response `200` / `201`:**
  ```json
  {
    "success": true,
    "data": {
      "classId": "6b2e5bc9507a1a9b1bfe4fc5",
      "academicYearId": "6b2e5bc6507a1a9b1bfe4fa9",
      "enrolledCount": 1,
      "alreadyEnrolledCount": 0
    }
  }
  ```

---

### 6.7 Accounts (`/accounts`) — Role: `admin`

#### `GET /accounts`
- **Query:** `page`, `limit`, `search`, `role` (`admin|principal|teacher|student`), `status` (`active|inactive`)

#### `PATCH /accounts/:id`
- **Body:** minimal 1 field dari `status`, `role`, `email` (nullable), `password` (6 digit `ddmmyy`), `mustSetPassword` (boolean).

#### `POST /accounts/bulk`
- **Body:**
  ```json
  {
    "ids": ["6b2e5bc9507a1a9b1bfe4fbd"],
    "action": "activate"
  }
  ```
  - `action`: `"activate" | "deactivate" | "revoke_tokens"` (min 1, max 100 IDs).

---

### 6.8 Invoices (`/invoices`) — Role: `admin` (Read-Only)

#### `GET /invoices`
- **Query:** `page`, `limit`, `search`, `status`
- **Response `200`:** list invoice sekolah dari DB admin beserta `meta`.

#### `GET /invoices/:id`
- **Response `200`:** detail satu invoice milik sekolah tersebut (`404` jika tidak ada atau milik sekolah lain).

---

### 6.9 Schedules (`/schedules`)

#### `GET /schedules` — Role: `admin`, `principal`, `teacher`, `student`
- **Query:** `page`, `limit`, `academicYearId`, `semester` (`ganjil|genap`), `classId`, `subjectId`, `teacherId`, `day` (`senin|selasa|rabu|kamis|jumat|sabtu`), `search`
- **Pencarian (`search`):** Mencari berdasarkan nama/tingkat/jurusan kelas, nama/kode mapel, serta nama/NIP guru.
- **Aturan Role:**
  - `teacher` otomatis hanya melihat jadwal miliknya sendiri.
  - `student` otomatis hanya melihat jadwal kelasnya (berdasarkan `enrollments`).
- **Response `200`:** Setiap item menyertakan ID asli dan objek relasi (`academicYear`, `class`, `subject`, `teacher`):
  ```json
  {
    "id": "6b2e5bce507a1a9b1bfe4fda",
    "academicYearId": "6b2e5bc6507a1a9b1bfe4fa9",
    "semester": "ganjil",
    "classId": "6b2e5bc9507a1a9b1bfe4fc5",
    "subjectId": "6b2e5bc7507a1a9b1bfe4faf",
    "teacherId": "6b2e5bc7507a1a9b1bfe4fb6",
    "day": "senin",
    "startTime": "07:30",
    "endTime": "09:30",
    "academicYear": { "id": "...", "year": "2026/2027", "activeSemester": "ganjil" },
    "class": { "id": "...", "name": "X Testing 1", "grade": "10", "major": "IPA" },
    "subject": { "id": "...", "code": "TST01", "name": "Matematika" },
    "teacher": { "id": "...", "nip": "19900101TESTING01", "name": "Guru Testing" },
    "createdAt": "2026-12-25T12:04:30.186Z",
    "updatedAt": "2026-12-25T12:04:30.780Z"
  }
  ```

#### `POST /schedules` — Role: `admin`
- **Body:**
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
  - `endTime` harus lebih besar dari `startTime`.
  - Mengembalikan `409 SCHEDULE_CONFLICT` jika bentrok kelas atau guru pada `academicYearId`, `semester`, dan `day` yang sama.
  - **Response `201`:** objek jadwal lengkap dengan relasi (`academicYear`, `class`, `subject`, `teacher`).

#### `PATCH /schedules/:id` — Role: `admin`
- **Body:** minimal 1 field dari field di atas; tetap mengecek bentrok `409`.
- **Response `200`:** objek jadwal lengkap dengan relasi (`academicYear`, `class`, `subject`, `teacher`).

#### `DELETE /schedules/:id` — Role: `admin`

---

### 6.10 Attendances (`/attendances`)

#### `GET /attendances` — Role: `admin`, `principal`, `teacher`, `student`
- **Query:** `page`, `limit`, `classId`, `studentId`, `date` (`YYYY-MM-DD`), `startDate`, `endDate`, `status` (`hadir|izin|sakit|alpa`), `search`
- **Pencarian (`search`):** Mencari berdasarkan nama/NISN siswa serta nama/tingkat/jurusan kelas.
- **Aturan Role:**
  - `teacher`: hanya melihat absensi kelas yang ia walikan (`homeroomTeacherId`).
  - `student`: hanya melihat absensi miliknya sendiri.
- **Response `200`:** Setiap item menyertakan ID asli dan objek relasi (`student`, `class`, `recordedByUser`):
  ```json
  {
    "id": "6b2e5bcff50e4545b932a3ad",
    "studentId": "6b2e5bc9507a1a9b1bfe4fbe",
    "classId": "6b2e5bc9507a1a9b1bfe4fc5",
    "date": "2026-12-25",
    "status": "hadir",
    "recordedBy": "6b2e5bc7507a1a9b1bfe4fb5",
    "student": { "id": "...", "nisn": "9900112201", "name": "Siswa Testing" },
    "class": { "id": "...", "name": "X Testing 1", "grade": "10", "major": "IPA" },
    "recordedByUser": { "id": "...", "name": null, "identifier": "19900101TESTING01", "role": "teacher" },
    "createdAt": "2026-12-25T12:04:31.594Z",
    "updatedAt": "2026-12-25T12:04:32.337Z"
  }
  ```

#### `POST /attendances` — Role: `teacher` (wali kelas), `admin`
- Bersifat **bulk upsert** (unik per `studentId + date`).
- **Body:**
  ```json
  {
    "classId": "6b2e5bc9507a1a9b1bfe4fc5",
    "date": "2026-12-25",
    "records": [
      { "studentId": "6b2e5bc9507a1a9b1bfe4fbe", "status": "hadir" }
    ]
  }
  ```
  - `records`: min 1, max 200 item.
- **Response `200` / `201`:**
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

#### `PATCH /attendances/:id` — Role: `teacher` (wali kelas), `admin`
- **Body:** `{ "status": "izin" }` (`hadir | izin | sakit | alpa`)
- **Response `200`:** objek attendance yang diperbarui lengkap dengan relasi (`student`, `class`, `recordedByUser`).

---

### 6.11 Grades (`/grades`)

#### `GET /grades` — Role: `admin`, `principal`, `teacher`, `student`
- **Query:** `page`, `limit`, `studentId`, `subjectId`, `academicYearId`, `semester`, `type` (`tugas|uts|uas`), `search`
- **Pencarian (`search`):** Mencari berdasarkan nama/NISN siswa, nama/kode mapel, serta nama/tingkat/jurusan kelas (via `enrollments`).
- **Aturan Role:**
  - `teacher`: hanya nilai mapel & kelas yang ia ajar di jadwal.
  - `student`: hanya nilainya sendiri.
- **Response `200`:** Setiap item menyertakan ID asli dan objek relasi (`student`, `subject`, `academicYear`, `class` dari `enrollments`, `teacher` dari `schedules`):
  ```json
  {
    "id": "6b2e5bcf507a1a9b1bfe4fe1",
    "studentId": "6b2e5bc9507a1a9b1bfe4fbe",
    "subjectId": "6b2e5bc7507a1a9b1bfe4faf",
    "academicYearId": "6b2e5bc6507a1a9b1bfe4fa9",
    "semester": "ganjil",
    "type": "tugas",
    "score": 92,
    "student": { "id": "...", "nisn": "9900112201", "name": "Siswa Testing" },
    "subject": { "id": "...", "code": "TST01", "name": "Matematika" },
    "academicYear": { "id": "...", "year": "2026/2027", "activeSemester": "ganjil" },
    "class": { "id": "...", "name": "X Testing 1", "grade": "10", "major": "IPA" },
    "teacher": { "id": "...", "nip": "19900101TESTING01", "name": "Guru Testing" },
    "createdAt": "2026-12-25T12:04:32.785Z",
    "updatedAt": "2026-12-25T12:04:33.307Z"
  }
  ```

#### `POST /grades` — Role: `teacher`
- **Body:**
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
  - `score`: angka `0` – `100`.
  - Guru hanya boleh menginput nilai untuk mapel & kelas yang sesuai jadwal mengajarnya (`403 FORBIDDEN` jika tidak).
  - **Response `201`:** objek nilai lengkap dengan relasi (`student`, `subject`, `academicYear`, `class`, `teacher`).

#### `PATCH /grades/:id` — Role: `teacher`
- **Body:** minimal 1 field dari `type`, `score`.
- **Response `200`:** objek nilai lengkap dengan relasi (`student`, `subject`, `academicYear`, `class`, `teacher`).

#### `DELETE /grades/:id` — Role: `teacher`

---

### 6.11b E-Rapor (`/report-cards`)

Flow E-Rapor: **Guru Mapel** (`submit-subject`) → **Wali Kelas** (`homeroom/validate` → langsung cetak `print` atau arsip `homeroom/forward-to-tu`) → **Siswa** (`GET /report-cards/my` setelah `published`).

> **Biodata Siswa Lengkap:** Endpoint `POST/PATCH /students` mendukung field opsional biodata lengkap rapor (`birthPlace`, `religion`, `childOrder`, `familyStatus`, `address`, `phone`, `admission`, `previousEducation`, `parents`, `guardian`) yang otomatis ikut disertakan pada payload E-Rapor.

#### `POST /report-cards/submit-subject` — Role: `teacher`
Mengirim nilai mapel untuk satu kelas & semester ke wali kelas. Nilai `tugas`, `uts`, `uas` diambil otomatis dari `grades`, dihitung rata-rata berbobot (default `tugas: 0.3, uts: 0.35, uas: 0.35`) beserta predikat (`A`/`B`/`C`/`D`).
- **Body:**
  ```json
  {
    "classId": "6b2e5bc8507a1a9b1bfe4fb9",
    "subjectId": "6b2e5bc7507a1a9b1bfe4faf",
    "academicYearId": "6b2e5bc6507a1a9b1bfe4fa9",
    "semester": "ganjil",
    "weights": { "tugas": 0.3, "uts": 0.35, "uas": 0.35 },
    "descriptions": [
      { "studentId": "6b2e5bc9507a1a9b1bfe4fbe", "description": "Sangat baik dalam pemecahan masalah." }
    ]
  }
  ```
  *(Field `academicYearId`, `semester`, `weights`, dan `descriptions` bersifat opsional; jika tahun ajaran/semester dikosongkan, otomatis memakai tahun ajaran & semester aktif.)*

#### `GET /report-cards/homeroom/submissions` — Role: `teacher` (Wali Kelas)
- **Query:** `classId?`, `academicYearId?`, `semester?`
- Menampilkan daftar seluruh mata pelajaran terjadwal di kelas wali beserta status pengiriman guru mapel (`pending` / `submitted` / `validated`) dan rincian nilainya.

#### `POST /report-cards/homeroom/validate` — Role: `teacher` (Wali Kelas)
- **Body:**
  ```json
  {
    "classId": "6b2e5bc8507a1a9b1bfe4fb9",
    "academicYearId": "6b2e5bc6507a1a9b1bfe4fa9",
    "semester": "ganjil",
    "studentNotes": [
      { "studentId": "6b2e5bc9507a1a9b1bfe4fbe", "homeroomNotes": "Pertahankan prestasi belajarmu." }
    ]
  }
  ```
- Mengagregasi nilai semua mapel yang sudah disubmit + rekap absensi otomatis (`hadir`, `izin`, `sakit`, `alpa`) per siswa, dan menyimpan dokumen E-Rapor berstatus `validated`.

#### `POST /report-cards/homeroom/forward-to-tu` — Role: `teacher` (Wali Kelas)
- **Body:** `{ "classId": "...", "academicYearId?": "...", "semester?": "..." }`
- Meneruskan E-Rapor kelas berstatus `validated` ke TU (`status` berubah menjadi `forwarded_to_tu`).

#### `GET /report-cards` — Role: `admin` (TU), `principal`, `teacher`
- **Query:** `page`, `limit`, `classId`, `academicYearId`, `semester`, `status` (`validated|forwarded_to_tu|published`), `studentId`, `search`
- `teacher` hanya melihat E-Rapor kelas yang diampunya sebagai wali kelas.

#### `GET /report-cards/my` — Role: `student`
- **Query:** `academicYearId?`, `semester?`
- Mengembalikan daftar E-Rapor milik siswa yang sudah berstatus `published` (lengkap dengan data sekolah, kelas, wali kelas, nilai mapel, rata-rata, rekap absensi, dan catatan wali kelas).

#### `GET /report-cards/:id` — Role: `admin`, `principal`, `teacher`, `student`
- Detail E-Rapor per ID. Siswa hanya dapat mengakses miliknya sendiri jika berstatus `published`.

#### `GET /report-cards/settings` — Role: `admin`, `principal`, `teacher`
Mengambil pengaturan administrasi pengesahan rapor sekolah (`endorsementPlace`, `endorsementDate`, `principalTitle`, `principalName`, `principalNip`, `principalSignature`).

#### `PUT /report-cards/settings` — Role: `admin`, `principal`
Menyimpan/memperbarui pengaturan administrasi pengesahan rapor sekolah.

#### `POST /report-cards/:id/print` — Role: `teacher` (Wali Kelas)
- Mencetak E-Rapor per siswa (khusus wali kelas dari siswa tersebut; dapat langsung dicetak setelah `validate`).
- Body opsional: `{ endorsementPlace?, endorsementDate?, principalTitle?, principalName?, principalNip?, principalSignature? }` untuk override data pengesahan.
- Menambah `printCount`, mencatat `printedAt`, mengubah status menjadi `published` (otomatis bisa diakses siswa), dan mengembalikan payload JSON terstruktur siap cetak lengkap dengan `student` (biodata poin 1–5) dan `administration` (poin 6).

#### `POST /report-cards/class/:classId/print` — Role: `teacher` (Wali Kelas)
- **Body (opsional):** `{ academicYearId?, semester?, endorsementPlace?, endorsementDate?, principalTitle?, principalName?, principalNip?, principalSignature? }`
- Mencetak massal seluruh E-Rapor dalam kelas yang diampunya sebagai wali kelas.

---

### 6.12 Journals (`/journals`)

#### `GET /journals` — Role: `admin`, `principal`, `teacher`
- **Query:** `page`, `limit`, `teacherId`, `scheduleId`, `date`, `startDate`, `endDate`, `search`
- **Pencarian (`search`):** Mencari berdasarkan `topic`, `notes`, nama/NIP guru, serta nama kelas dan nama/kode mapel (via `schedules`).
- **Aturan Role:** `teacher` hanya melihat jurnal miliknya sendiri.
- **Response `200`:** Setiap item menyertakan ID asli dan objek relasi (`teacher`, `schedule`, `class`, `subject`):
  ```json
  {
    "id": "6b2e5bd0507a1a9b1bfe4fe7",
    "teacherId": "6b2e5bc7507a1a9b1bfe4fb6",
    "scheduleId": "6b2e5bce507a1a9b1bfe4fda",
    "date": "2026-12-25",
    "topic": "Aljabar Linear",
    "notes": "Latihan soal halaman 10-12.",
    "teacher": { "id": "...", "nip": "19900101TESTING01", "name": "Guru Testing" },
    "schedule": { "id": "...", "day": "senin", "startTime": "07:30", "endTime": "09:30", "semester": "ganjil" },
    "class": { "id": "...", "name": "X Testing 1", "grade": "10", "major": "IPA" },
    "subject": { "id": "...", "code": "TST01", "name": "Matematika" },
    "createdAt": "2026-12-25T12:04:33.760Z",
    "updatedAt": "2026-12-25T12:04:34.236Z"
  }
  ```

#### `POST /journals` — Role: `teacher`
- **Body:**
  ```json
  {
    "scheduleId": "6b2e5bce507a1a9b1bfe4fda",
    "date": "2026-12-25",
    "topic": "Aljabar Linear",
    "notes": "Latihan soal halaman 10-12."
  }
  ```
  - `scheduleId` wajib milik guru yang login (`403 FORBIDDEN` jika bukan).
  - Unik per `scheduleId + date` (`409 DUPLICATE_JOURNAL` jika sudah ada).
  - **Response `201`:** objek jurnal lengkap dengan relasi (`teacher`, `schedule`, `class`, `subject`).

#### `PATCH /journals/:id` — Role: `teacher`
- **Body:** minimal 1 field dari `topic`, `notes` (nullable).
- **Response `200`:** objek jurnal lengkap dengan relasi (`teacher`, `schedule`, `class`, `subject`).

#### `DELETE /journals/:id` — Role: `teacher`

---

### 6.13 Announcements (`/announcements`)

#### `GET /announcements` — Role: `admin`, `principal`, `teacher`, `student`
- **Query:** `page`, `limit`, `targetRole` (hanya efektif untuk `admin`/`principal`), `search`
- **Aturan Role:** `teacher` & `student` otomatis difilter berdasarkan `targetRoles`.

#### `POST /announcements` — Role: `admin`, `principal`
- **Body:**
  ```json
  {
    "title": "Info Libur Semester",
    "content": "Kegiatan belajar mengajar libur mulai tanggal...",
    "targetRoles": ["admin", "principal", "teacher", "student"],
    "publishedAt": "2026-12-25T08:00:00+07:00"
  }
  ```
  - `targetRoles`: array berisi 1–4 role (`admin | principal | teacher | student`).
  - `publishedAt`: opsional, default waktu saat dibuat.

#### `PATCH /announcements/:id` — Role: `admin`, `principal`
- **Body:** minimal 1 field dari `title`, `content`, `targetRoles`, `publishedAt`.

#### `DELETE /announcements/:id` — Role: `admin`, `principal`

---

### 6.14 Principal Dashboard (`/principal`) — Role: `principal`

#### `GET /principal/dashboard-summary`
- **Query:** `date` (opsional `YYYY-MM-DD`, default hari ini zona `Asia/Jakarta`).
- **Response `200`:**
  ```json
  {
    "success": true,
    "data": {
      "date": "2026-12-25",
      "activeAcademicYear": {
        "id": "6b2e5bc6507a1a9b1bfe4fa9",
        "year": "2026/2027",
        "activeSemester": "ganjil"
      },
      "counts": {
        "students": 1,
        "teachers": 1,
        "classes": 1,
        "subjects": 1,
        "schedules": 1
      },
      "attendanceToday": {
        "date": "2026-12-25",
        "total": 1,
        "hadir": 0,
        "izin": 1,
        "sakit": 0,
        "alpa": 0
      },
      "journalsToday": 1,
      "averageGradeActiveSemester": 92,
      "latestAnnouncements": []
    }
  }
  ```

---

### 6.15 Student Portal (`/student`) — Role: `student`

#### `GET /student/portal`
- Endpoint agregat satu panggilan untuk dashboard siswa (identitas diambil strict dari JWT tanpa param `studentId`).
- **Response `200`:**
  ```json
  {
    "success": true,
    "data": {
      "profile": {
        "id": "6b2e5bc9507a1a9b1bfe4fbe",
        "nisn": "9900112201",
        "name": "Siswa Testing",
        "gender": "L",
        "status": "active",
        "tanggal_lahir": "101008"
      },
      "activeAcademicYear": {
        "id": "6b2e5bc6507a1a9b1bfe4fa9",
        "year": "2026/2027",
        "activeSemester": "ganjil"
      },
      "activeClass": {
        "id": "6b2e5bc9507a1a9b1bfe4fc5",
        "name": "X IPA 1",
        "grade": "10",
        "major": "IPA",
        "homeroomTeacher": { "id": "...", "name": "..." }
      },
      "schedules": [],
      "attendance": {
        "summary": { "hadir": 0, "izin": 1, "sakit": 0, "alpa": 0, "total": 1 },
        "history": []
      },
      "grades": [],
      "announcements": []
    }
  }
  ```

---

### 6.16 Public Schedule (`/public`) — Publik (Tanpa Login)

#### `GET /public/schedule`
- **Query:** `page`, `limit`, `academicYearId`, `semester`, `classId`, `day`
- Default menggunakan tahun ajaran & semester aktif.
- Tidak memuat data sensitif (siswa, NIP, email, tanggal lahir, atau ID akun).
- **Response `200`:**
  ```json
  {
    "success": true,
    "data": [
      {
        "id": "6b2e5bce507a1a9b1bfe4fda",
        "academicYearId": "6b2e5bc6507a1a9b1bfe4fa9",
        "semester": "ganjil",
        "day": "senin",
        "startTime": "07:30",
        "endTime": "09:30",
        "class": { "id": "...", "name": "X IPA 1", "grade": "10", "major": "IPA" },
        "subject": { "id": "...", "code": "MTK01", "name": "Matematika" },
        "teacher": { "id": "...", "name": "Guru Testing" }
      }
    ],
    "meta": { "page": 1, "limit": 20, "total": 1 }
  }
  ```

---

## 7. Happy Path Flow per Role

1. **`admin`:** Login → Setup `academic-years` (aktif) & `subjects` → Tambah `teachers` & `students` → Buat `classes` → Set `homeroom` → Enroll `students` ke kelas → Buat `schedules` → Kelola `accounts` / `invoices` / `announcements`.
2. **`principal`:** Login → Buka `GET /principal/dashboard-summary` → Monitoring `schedules`, `attendances`, `grades`, `journals` → Kelola `announcements`.
3. **`teacher`:** Login (NIP/email + `ddmmyy`) → Cek `mustSetPassword` → `POST /auth/first-login-change` → Lihat `GET /schedules` → Isi `POST /journals` & `POST /grades` → (Jika wali kelas) isi `POST /attendances` → Baca `GET /announcements`.
4. **`student`:** Login (NISN + `ddmmyy`) → Cek `mustSetPassword` → `POST /auth/first-login-change` → Buka `GET /student/portal` (atau detail via `GET /schedules`, `/attendances`, `/grades`, `/announcements`).
5. **Publik:** Buka `GET /public/schedule` tanpa token.

---

## 8. Daftar Error Code & Troubleshooting

| HTTP | Code | Penyebab & Penanganan di FE |
|---|---|---|
| `400` | `VALIDATION_ERROR` | Payload/query/params tidak valid (Zod). Tampilkan `error.message` pada form. |
| `400` | `INVALID_OBJECT_ID` | ID pada URL/body bukan 24 karakter hex yang valid. |
| `400` | `INVALID_JSON` | Body JSON rusak / salah format. |
| `401` | `UNAUTHORIZED` / `INVALID_TOKEN` | Token kosong/expired/tidak valid. Jalankan `POST /auth/refresh`; jika gagal, arahkan ke login. |
| `403` | `TENANT_MISMATCH` | Token sekolah A dipakai di URL `:schoolSlug` sekolah B. Bersihkan session sekolah tersebut dan login ulang. |
| `403` | `FORBIDDEN` | Role atau kepemilikan data tidak diizinkan (misal guru input nilai di luar jadwalnya). |
| `404` | `TENANT_NOT_FOUND` | `:schoolSlug` tidak ditemukan atau status sekolah belum `"paid"`. |
| `404` | `*_NOT_FOUND` | Resource tidak ditemukan. |
| `409` | `SCHEDULE_CONFLICT` | Jadwal bentrok kelas atau guru di hari/tahun/semester yang sama. |
| `409` | `DUPLICATE_JOURNAL` / `DUPLICATE_DATA` | Melanggar unique constraint (misal jurnal sudah diisi untuk jadwal & tanggal tersebut, atau NISN/NIP/kode mapel duplikat). |
| `500` | `INTERNAL_SERVER_ERROR` | Error tak terduga di server. |

### Catatan CORS
- Origin `localhost` / `127.0.0.1` pada port berapa pun diizinkan otomatis di backend.
- Jika Frontend di-deploy ke domain baru, pastikan domain tersebut didaftarkan di `src/utils/origin.ts` (`allowedOrigins`).
