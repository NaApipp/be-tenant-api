export type ModuleBillingType = "monthly" | "one_time";
export type BillingCycle = "yearly" | "monthly";

export interface CatalogModule {
  id: string;
  name: string;
  invoiceName: string;
  description: string;
  price: number;
  type: ModuleBillingType;
  required: boolean;
  isActive: boolean;
}

export const MODULE_CATALOG: readonly CatalogModule[] = [
  {
    id: "core",
    name: "Data Induk & Dasbor Inti",
    invoiceName: "Data Induk Siswa & Guru (Inti)",
    description: "Siswa, guru, kelas & tahun ajaran.",
    price: 350000,
    type: "monthly",
    required: true,
    isActive: true,
  },
  {
    id: "schedule",
    name: "Jadwal Pelajaran",
    invoiceName: "Jadwal Pelajaran Terpusat",
    description: "Deteksi bentrok & portal jadwal.",
    price: 150000,
    type: "monthly",
    required: false,
    isActive: true,
  },
  {
    id: "attendance",
    name: "Absensi Digital",
    invoiceName: "Absensi Digital & Rekap",
    description: "Presensi harian & per jam ajar.",
    price: 150000,
    type: "monthly",
    required: false,
    isActive: true,
  },
  {
    id: "grading",
    name: "Penilaian & Rapor",
    invoiceName: "Penilaian, Leger & Rapor",
    description: "Input nilai, leger & cetak rapor.",
    price: 200000,
    type: "monthly",
    required: false,
    isActive: true,
  },
  {
    id: "mobile",
    name: "Portal Siswa Mobile",
    invoiceName: "Portal Siswa Mobile",
    description: "Akses jadwal, nilai & info via HP.",
    price: 200000,
    type: "monthly",
    required: false,
    isActive: true,
  },
  {
    id: "dapodik",
    name: "Migrasi Dapodik",
    invoiceName: "Pendampingan Migrasi Dapodik",
    description: "Impor awal data siswa & guru.",
    price: 500000,
    type: "one_time",
    required: false,
    isActive: true,
  },
  {
    id: "homeroom_account",
    name: "Kelola Wali Kelas & Akun",
    invoiceName: "Manajemen Wali Kelas & Akun",
    description: "Penugasan wali kelas serta pengelolaan akun guru, siswa & staf.",
    price: 150000,
    type: "monthly",
    required: false,
    isActive: true,
  },
];