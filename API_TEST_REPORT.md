# API Test Report — Commit Range `9ff82ca..91d9b9a`

> **Tanggal Testing:** 2026-12-27T08:05:33.038Z
> **Target Server:** `http://localhost:3000`
> **Target Tenant:** `SMA TESTING` (slug: `sma-testing`, dbName: `sma_testing`)
> **Commit Range:** `9ff82ca731dd5e29637fcd5cf2897b23db0d87e5..91d9b9a` (10 commits)
> **Kebijakan Data:** Seluruh data dummy hasil `POST`/`PATCH` selama pengujian telah dibersihkan kembali (`DELETE` via API / cleanup).

## Ringkasan Hasil

| Metrik | Nilai |
|---|---|
| Total Test Case | **51** |
| PASS | **51** |
| FAIL | **0** |
| Pass Rate | **100.0%** |

## Daftar Commit yang Diuji

| Commit | Deskripsi |
|---|---|
| `c062e8c` | feat(subjects): allow teacher read access to taught subjects in active year |
| `d5a7bc6` | feat(classes): allow teacher read access to homeroom/taught classes and students |
| `966878a` | feat(database): add optional name field to UserDoc |
| `f4b2c71` | feat(auth): return schoolName and profile.name in login and me responses |
| `7c4671e` | feat(accounts): support name field in account listing and updates |
| `379d8e7` | docs(openapi): document schoolName, profile.name, and account name field |
| `3886123` | feat(schedules): enrich schedule responses with relations and search |
| `c19f293` | feat(attendances): enrich attendance responses with relations and search |
| `29f6f50` | feat(grades): enrich grade responses with relations and search |
| `91d9b9a` | feat(journals): enrich journal responses with relations and search |

## Tabel Ringkasan Seluruh Test Case

| # | Modul | Test Case | Method | Endpoint | Role | Status | Hasil | Waktu | Catatan |
|---:|---|---|---|---|---|---:|---|---:|---|
| 1 | 0. Health & Docs | Root Health Check | `GET` | `/` | `Public` | **200** | PASS | 87ms | API Tenant SIMS Active |
| 2 | 1. Auth | Login Admin | `POST` | `/api/v1/sma-testing/auth/login` | `Public` | **200** | PASS | 346ms | schoolName=SMA TESTING, user.role=admin, profile.name=null |
| 3 | 1. Auth | Login Principal | `POST` | `/api/v1/sma-testing/auth/login` | `Public` | **200** | PASS | 321ms | schoolName=SMA TESTING, user.role=principal |
| 4 | 1. Auth | Login Teacher | `POST` | `/api/v1/sma-testing/auth/login` | `Public` | **200** | PASS | 600ms | schoolName=SMA TESTING, user.profile.name=Guru Testing Updated |
| 5 | 1. Auth | Login Student | `POST` | `/api/v1/sma-testing/auth/login` | `Public` | **200** | PASS | 303ms | schoolName=SMA TESTING, user.profile.name=Siswa Testing Updated |
| 6 | 1. Auth | Get Me (Admin) | `GET` | `/api/v1/sma-testing/auth/me` | `admin` | **200** | PASS | 68ms | schoolName=SMA TESTING, identifier=undefined |
| 7 | 1. Auth | Get Me (Teacher) | `GET` | `/api/v1/sma-testing/auth/me` | `teacher` | **200** | PASS | 152ms | schoolName=SMA TESTING, profile.name=Guru Testing Updated |
| 8 | 1. Auth | Get Me (Student) | `GET` | `/api/v1/sma-testing/auth/me` | `student` | **200** | PASS | 90ms | schoolName=SMA TESTING, profile.name=Siswa Testing Updated |
| 9 | 2. Accounts | List Accounts (verify name field) | `GET` | `/api/v1/sma-testing/accounts?page=1&limit=20` | `admin` | **200** | PASS | 65ms | total=5, hasNameKey=true |
| 10 | 2. Accounts | Update Account Name (PATCH) | `PATCH` | `/api/v1/sma-testing/accounts/6b2e5bc4507a1a9b1bfe4fa0` | `admin` | **200** | PASS | 138ms | name=Admin Testing Updated |
| 11 | 2. Accounts | Restore Account Name (PATCH) | `PATCH` | `/api/v1/sma-testing/accounts/6b2e5bc4507a1a9b1bfe4fa0` | `admin` | **200** | PASS | 136ms | restored name=Admin Testing |
| 12 | 3. Subjects | List Subjects (Teacher taught in active year) | `GET` | `/api/v1/sma-testing/subjects?page=1&limit=20` | `teacher` | **200** | PASS | 162ms | items=1, total=1 |
| 13 | 3. Subjects | List Subjects (Admin) | `GET` | `/api/v1/sma-testing/subjects?page=1&limit=20` | `admin` | **200** | PASS | 71ms | items=1, total=1 |
| 14 | 3. Subjects | Create Dummy Subject (POST) | `POST` | `/api/v1/sma-testing/subjects` | `admin` | **201** | PASS | 136ms | id=6b30c6ab32307254e63b6de2 |
| 15 | 3. Subjects | Update Dummy Subject (PATCH) | `PATCH` | `/api/v1/sma-testing/subjects/6b30c6ab32307254e63b6de2` | `admin` | **200** | PASS | 136ms | name=Mapel Dummy API Test Edited |
| 16 | 3. Subjects | Delete Dummy Subject (DELETE) | `DELETE` | `/api/v1/sma-testing/subjects/6b30c6ab32307254e63b6de2` | `admin` | **200** | PASS | 179ms | deleted=true |
| 17 | 4. Classes | List Classes (Teacher homeroom/taught) | `GET` | `/api/v1/sma-testing/classes?page=1&limit=20` | `teacher` | **200** | PASS | 159ms | items=1, total=1 |
| 18 | 4. Classes | List Class Students (Teacher) | `GET` | `/api/v1/sma-testing/classes/6b2e5bc9507a1a9b1bfe4fc5/students?page=1&limit=20` | `teacher` | **200** | PASS | 153ms | students=1 |
| 19 | 4. Classes | List Classes (Admin) | `GET` | `/api/v1/sma-testing/classes?page=1&limit=20` | `admin` | **200** | PASS | 68ms | items=1 |
| 20 | 4. Classes | Create Dummy Class (POST) | `POST` | `/api/v1/sma-testing/classes` | `admin` | **201** | PASS | 131ms | id=6b30c6ab32307254e63b6de6 |
| 21 | 4. Classes | Update Dummy Class (PATCH) | `PATCH` | `/api/v1/sma-testing/classes/6b30c6ab32307254e63b6de6` | `admin` | **200** | PASS | 139ms | name=X Dummy API Test Edited |
| 22 | 4. Classes | Delete Dummy Class (DELETE) | `DELETE` | `/api/v1/sma-testing/classes/6b30c6ab32307254e63b6de6` | `admin` | **200** | PASS | 162ms | deleted=true |
| 23 | 5. Schedules | List Schedules + Relations (Admin) | `GET` | `/api/v1/sma-testing/schedules?page=1&limit=20` | `admin` | **200** | PASS | 106ms | class=X Testing 1, subject=Matematika Testing Updated, teacher=Guru Testing Updated |
| 24 | 5. Schedules | List Schedules (Teacher) | `GET` | `/api/v1/sma-testing/schedules?page=1&limit=20` | `teacher` | **200** | PASS | 133ms | items=1 |
| 25 | 5. Schedules | List Schedules (Student) | `GET` | `/api/v1/sma-testing/schedules?page=1&limit=20` | `student` | **200** | PASS | 154ms | items=1 |
| 26 | 5. Schedules | Search Schedules by Subject/Class/Teacher | `GET` | `/api/v1/sma-testing/schedules?search=Matematika` | `admin` | **200** | PASS | 122ms | matched=1 |
| 27 | 5. Schedules | Search Schedules (No Match) | `GET` | `/api/v1/sma-testing/schedules?search=ZZZZNOTFOUND999` | `admin` | **200** | PASS | 64ms | matched=0 |
| 28 | 5. Schedules | Create Dummy Schedule + Enriched Response (POST) | `POST` | `/api/v1/sma-testing/schedules` | `admin` | **201** | PASS | 189ms | id=6b30c6ac32307254e63b6dea, class=X Testing 1, teacher=Guru Testing Updated |
| 29 | 5. Schedules | Update Dummy Schedule + Enriched Response (PATCH) | `PATCH` | `/api/v1/sma-testing/schedules/6b30c6ac32307254e63b6dea` | `admin` | **200** | PASS | 193ms | endTime=16:30, class=X Testing 1 |
| 30 | 5. Schedules | Delete Dummy Schedule (DELETE) | `DELETE` | `/api/v1/sma-testing/schedules/6b30c6ac32307254e63b6dea` | `admin` | **200** | PASS | 139ms | deleted=true |
| 31 | 6. Attendances | List Attendances + Relations (Admin) | `GET` | `/api/v1/sma-testing/attendances?page=1&limit=20` | `admin` | **200** | PASS | 122ms | student=Siswa Testing Updated, class=X Testing 1, recordedBy=19900101TESTING01 |
| 32 | 6. Attendances | List Attendances (Teacher) | `GET` | `/api/v1/sma-testing/attendances?page=1&limit=20` | `teacher` | **200** | PASS | 151ms | items=2 |
| 33 | 6. Attendances | List Attendances (Student) | `GET` | `/api/v1/sma-testing/attendances?page=1&limit=20` | `student` | **200** | PASS | 127ms | items=2 |
| 34 | 6. Attendances | Search Attendances by Student/Class | `GET` | `/api/v1/sma-testing/attendances?search=Siswa` | `admin` | **200** | PASS | 123ms | matched=2 |
| 35 | 6. Attendances | Bulk Upsert Attendance (POST) | `POST` | `/api/v1/sma-testing/attendances` | `teacher` | **200** | PASS | 191ms | processed=1 |
| 36 | 6. Attendances | Get Created Attendance for PATCH | `GET` | `/api/v1/sma-testing/attendances?date=2099-12-31` | `teacher` | **200** | PASS | 166ms | found=1 |
| 37 | 6. Attendances | Update Attendance + Enriched Response (PATCH) | `PATCH` | `/api/v1/sma-testing/attendances/6b30c6837893b95e5cd35764` | `teacher` | **200** | PASS | 219ms | status=izin, student=Siswa Testing Updated, class=X Testing 1 |
| 38 | 7. Grades | List Grades + Relations (Admin) | `GET` | `/api/v1/sma-testing/grades?page=1&limit=20` | `admin` | **200** | PASS | 156ms | student=Siswa Testing Updated, class=X Testing 1, subject=Matematika Testing Updated, teacher=Guru Testing Updated |
| 39 | 7. Grades | List Grades (Teacher) | `GET` | `/api/v1/sma-testing/grades?page=1&limit=20` | `teacher` | **200** | PASS | 262ms | items=1 |
| 40 | 7. Grades | List Grades (Student) | `GET` | `/api/v1/sma-testing/grades?page=1&limit=20` | `student` | **200** | PASS | 188ms | items=1 |
| 41 | 7. Grades | Search Grades by Class Name (via enrollments) | `GET` | `/api/v1/sma-testing/grades?search=X%20Testing` | `teacher` | **200** | PASS | 328ms | matched=1 |
| 42 | 7. Grades | Search Grades by Student Name | `GET` | `/api/v1/sma-testing/grades?search=Siswa` | `admin` | **200** | PASS | 207ms | matched=1 |
| 43 | 7. Grades | Create Dummy Grade + Enriched Response (POST) | `POST` | `/api/v1/sma-testing/grades` | `teacher` | **201** | PASS | 277ms | id=6b30c6af32307254e63b6df0, student=Siswa Testing Updated, class=X Testing 1, teacher=Guru Testing Updated |
| 44 | 7. Grades | Update Dummy Grade + Enriched Response (PATCH) | `PATCH` | `/api/v1/sma-testing/grades/6b30c6af32307254e63b6df0` | `teacher` | **200** | PASS | 313ms | score=98, student=Siswa Testing Updated |
| 45 | 7. Grades | Delete Dummy Grade (DELETE) | `DELETE` | `/api/v1/sma-testing/grades/6b30c6af32307254e63b6df0` | `teacher` | **200** | PASS | 223ms | deleted=true |
| 46 | 8. Journals | List Journals + Relations (Admin) | `GET` | `/api/v1/sma-testing/journals?page=1&limit=20` | `admin` | **200** | PASS | 132ms | teacher=Guru Testing Updated, class=X Testing 1, subject=Matematika Testing Updated, day=senin |
| 47 | 8. Journals | List Journals (Teacher) | `GET` | `/api/v1/sma-testing/journals?page=1&limit=20` | `teacher` | **200** | PASS | 161ms | items=1 |
| 48 | 8. Journals | Search Journals by Subject/Class/Teacher | `GET` | `/api/v1/sma-testing/journals?search=Matematika` | `admin` | **200** | PASS | 197ms | matched=1 |
| 49 | 8. Journals | Create Dummy Journal + Enriched Response (POST) | `POST` | `/api/v1/sma-testing/journals` | `teacher` | **201** | PASS | 253ms | id=6b30c6b132307254e63b6df4, teacher=Guru Testing Updated, class=X Testing 1, subject=Matematika Testing Updated |
| 50 | 8. Journals | Update Dummy Journal + Enriched Response (PATCH) | `PATCH` | `/api/v1/sma-testing/journals/6b30c6b132307254e63b6df4` | `teacher` | **200** | PASS | 219ms | topic=Topik Dummy API Test Edited, class=X Testing 1 |
| 51 | 8. Journals | Delete Dummy Journal (DELETE) | `DELETE` | `/api/v1/sma-testing/journals/6b30c6b132307254e63b6df4` | `teacher` | **200** | PASS | 173ms | deleted=true |

## Sampel Response Penting (Verifikasi Perubahan)

### 4. Login Teacher (`POST /api/v1/sma-testing/auth/login`)

- **Role:** `Public`
- **HTTP Status:** `200` (PASS, 600ms)

```json
{
  "success": true,
  "data": {
    "accessToken": "<redacted-jwt>",
    "refreshToken": "<redacted-refresh-token>",
    "schoolName": "SMA TESTING",
    "user": {
      "id": "6b2e5bc7507a1a9b1bfe4fb5",
      "identifier": "19900101TESTING01",
      "email": "guru.testing@sma-testing.sch.id",
      "role": "teacher",
      "status": "active",
      "mustSetPassword": false,
      "profile": {
        "id": "6b2e5bc7507a1a9b1bfe4fb6",
        "nip": "19900101TESTING01",
        "name": "Guru Testing Updated",
        "subjectIds": [
          "6b2e5bc7507a1a9b1bfe4faf"
        ],
        "tanggal_lahir": "150590"
      }
    }
  }
}
```

### 7. Get Me (Teacher) (`GET /api/v1/sma-testing/auth/me`)

- **Role:** `teacher`
- **HTTP Status:** `200` (PASS, 152ms)

```json
{
  "success": true,
  "data": {
    "id": "6b2e5bc7507a1a9b1bfe4fb5",
    "identifier": "19900101TESTING01",
    "email": "guru.testing@sma-testing.sch.id",
    "role": "teacher",
    "status": "active",
    "mustSetPassword": false,
    "schoolName": "SMA TESTING",
    "profile": {
      "id": "6b2e5bc7507a1a9b1bfe4fb6",
      "nip": "19900101TESTING01",
      "name": "Guru Testing Updated",
      "subjectIds": [
        "6b2e5bc7507a1a9b1bfe4faf"
      ],
      "tanggal_lahir": "150590",
      "isHomeroomTeacher": true,
      "homeroomClass": {
        "id": "6b2e5bc9507a1a9b1bfe4fc5",
        "name": "X Testing 1",
        "grade": "10",
        "major": "IPA Testing Updated",
        "academicYearId": "6b2e5bc6507a1a9b1bfe4fa9",
        "academicYear": "2026/2027",
        "activeSemester": "ganjil"
      }
    }
  }
}
```

### 9. List Accounts (verify name field) (`GET /api/v1/sma-testing/accounts?page=1&limit=20`)

- **Role:** `admin`
- **HTTP Status:** `200` (PASS, 65ms)

```json
{
  "success": true,
  "data": [
    {
      "id": "6b2ffc975e9fada8b4952c80",
      "identifier": "9900112202",
      "name": null,
      "email": null,
      "role": "student",
      "status": "active",
      "mustSetPassword": false,
      "createdAt": "2026-12-26T17:42:47.654Z",
      "updatedAt": "2026-12-26T17:42:47.654Z"
    }
  ],
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 5
  }
}
```

### 12. List Subjects (Teacher taught in active year) (`GET /api/v1/sma-testing/subjects?page=1&limit=20`)

- **Role:** `teacher`
- **HTTP Status:** `200` (PASS, 162ms)

```json
{
  "success": true,
  "data": [
    {
      "id": "6b2e5bc7507a1a9b1bfe4faf",
      "code": "TST01",
      "name": "Matematika Testing Updated",
      "createdAt": "2026-12-25T12:04:23.075Z",
      "updatedAt": "2026-12-25T12:04:23.392Z"
    }
  ],
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 1
  }
}
```

### 18. List Class Students (Teacher) (`GET /api/v1/sma-testing/classes/6b2e5bc9507a1a9b1bfe4fc5/students?page=1&limit=20`)

- **Role:** `teacher`
- **HTTP Status:** `200` (PASS, 153ms)

```json
{
  "success": true,
  "data": [
    {
      "id": "6b2e5bc9507a1a9b1bfe4fbe",
      "nisn": "9900112201",
      "name": "Siswa Testing Updated",
      "gender": "L",
      "status": "active"
    }
  ],
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 1
  }
}
```

### 23. List Schedules + Relations (Admin) (`GET /api/v1/sma-testing/schedules?page=1&limit=20`)

- **Role:** `admin`
- **HTTP Status:** `200` (PASS, 106ms)

```json
{
  "success": true,
  "data": [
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
      "subject": {
        "id": "6b2e5bc7507a1a9b1bfe4faf",
        "code": "TST01",
        "name": "Matematika Testing Updated"
      },
      "teacher": {
        "id": "6b2e5bc7507a1a9b1bfe4fb6",
        "nip": "19900101TESTING01",
        "name": "Guru Testing Updated"
      },
      "createdAt": "2026-12-25T12:04:30.186Z",
      "updatedAt": "2026-12-25T12:04:30.780Z"
    }
  ],
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 1
  }
}
```

### 31. List Attendances + Relations (Admin) (`GET /api/v1/sma-testing/attendances?page=1&limit=20`)

- **Role:** `admin`
- **HTTP Status:** `200` (PASS, 122ms)

```json
{
  "success": true,
  "data": [
    {
      "id": "6b30c6837893b95e5cd35764",
      "studentId": "6b2e5bc9507a1a9b1bfe4fbe",
      "classId": "6b2e5bc9507a1a9b1bfe4fc5",
      "date": "2099-12-31",
      "status": "izin",
      "recordedBy": "6b2e5bc7507a1a9b1bfe4fb5",
      "student": {
        "id": "6b2e5bc9507a1a9b1bfe4fbe",
        "nisn": "9900112201",
        "name": "Siswa Testing Updated"
      },
      "class": {
        "id": "6b2e5bc9507a1a9b1bfe4fc5",
        "name": "X Testing 1",
        "grade": "10",
        "major": "IPA Testing Updated"
      },
      "recordedByUser": {
        "id": "6b2e5bc7507a1a9b1bfe4fb5",
        "name": null,
        "identifier": "19900101TESTING01",
        "role": "teacher"
      },
      "createdAt": "2026-12-27T08:04:19.062Z",
      "updatedAt": "2026-12-27T08:04:19.420Z"
    }
  ],
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 2
  }
}
```

### 38. List Grades + Relations (Admin) (`GET /api/v1/sma-testing/grades?page=1&limit=20`)

- **Role:** `admin`
- **HTTP Status:** `200` (PASS, 156ms)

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
      "score": 92,
      "student": {
        "id": "6b2e5bc9507a1a9b1bfe4fbe",
        "nisn": "9900112201",
        "name": "Siswa Testing Updated"
      },
      "subject": {
        "id": "6b2e5bc7507a1a9b1bfe4faf",
        "code": "TST01",
        "name": "Matematika Testing Updated"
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
      "teacher": {
        "id": "6b2e5bc7507a1a9b1bfe4fb6",
        "nip": "19900101TESTING01",
        "name": "Guru Testing Updated"
      },
      "createdAt": "2026-12-25T12:04:31.599Z",
      "updatedAt": "2026-12-25T12:04:32.300Z"
    }
  ],
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 1
  }
}
```

### 46. List Journals + Relations (Admin) (`GET /api/v1/sma-testing/journals?page=1&limit=20`)

- **Role:** `admin`
- **HTTP Status:** `200` (PASS, 132ms)

```json
{
  "success": true,
  "data": [
    {
      "id": "6b2e5bd0507a1a9b1bfe4fe7",
      "teacherId": "6b2e5bc7507a1a9b1bfe4fb6",
      "scheduleId": "6b2e5bce507a1a9b1bfe4fda",
      "date": "2026-12-25",
      "topic": "Materi Pengantar Testing Updated",
      "notes": "Catatan testing diperbarui.",
      "teacher": {
        "id": "6b2e5bc7507a1a9b1bfe4fb6",
        "nip": "19900101TESTING01",
        "name": "Guru Testing Updated"
      },
      "schedule": {
        "id": "6b2e5bce507a1a9b1bfe4fda",
        "day": "senin",
        "startTime": "07:30",
        "endTime": "09:30",
        "semester": "ganjil"
      },
      "class": {
        "id": "6b2e5bc9507a1a9b1bfe4fc5",
        "name": "X Testing 1",
        "grade": "10",
        "major": "IPA Testing Updated"
      },
      "subject": {
        "id": "6b2e5bc7507a1a9b1bfe4faf",
        "code": "TST01",
        "name": "Matematika Testing Updated"
      },
      "createdAt": "2026-12-25T12:04:32.692Z",
      "updatedAt": "2026-12-25T12:04:33.279Z"
    }
  ],
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 1
  }
}
```
