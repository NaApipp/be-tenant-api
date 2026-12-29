import { z } from "zod";

const tenantParams = z.object({
  schoolSlug: z.string().min(1, "schoolSlug wajib diisi."),
});

const idParams = z.object({
  schoolSlug: z.string().min(1, "schoolSlug wajib diisi."),
  id: z.string().min(1, "id wajib diisi."),
});

const dobSchema = z
  .string()
  .regex(/^\d{6}$/, "tanggal_lahir wajib berformat ddmmyy (6 digit angka).");

const genderSchema = z.enum(["L", "P"]);
const statusSchema = z.enum(["active", "inactive"]);
const semesterSchema = z.enum(["ganjil", "genap"]);

const admissionSchema = z
  .object({
    className: z.string().trim().max(100).optional(),
    acceptedDate: z.string().trim().max(50).optional(),
    semester: semesterSchema.optional(),
  })
  .strict();

const previousEducationSchema = z
  .object({
    schoolName: z.string().trim().max(150).optional(),
    schoolAddress: z.string().trim().max(300).optional(),
    certificateYear: z.string().trim().max(20).optional(),
    certificateNumber: z.string().trim().max(100).optional(),
    skhunYear: z.string().trim().max(20).optional(),
    skhunNumber: z.string().trim().max(100).optional(),
  })
  .strict();

const parentsSchema = z
  .object({
    fatherName: z.string().trim().max(120).optional(),
    motherName: z.string().trim().max(120).optional(),
    address: z.string().trim().max(300).optional(),
    phone: z.string().trim().max(30).optional(),
    fatherOccupation: z.string().trim().max(100).optional(),
    motherOccupation: z.string().trim().max(100).optional(),
  })
  .strict();

const guardianSchema = z
  .object({
    name: z.string().trim().max(120).optional(),
    address: z.string().trim().max(300).optional(),
    phone: z.string().trim().max(30).optional(),
    occupation: z.string().trim().max(100).optional(),
  })
  .strict();

const optionalBiodataFields = {
  birthPlace: z.string().trim().max(100).optional(),
  religion: z.string().trim().max(50).optional(),
  childOrder: z.coerce.number().int().min(1).max(30).optional(),
  familyStatus: z.string().trim().max(80).optional(),
  address: z.string().trim().max(300).optional(),
  phone: z.string().trim().max(30).optional(),
  admission: admissionSchema.optional(),
  previousEducation: previousEducationSchema.optional(),
  parents: parentsSchema.optional(),
  guardian: guardianSchema.optional(),
};

export const listStudentsSchema = z.object({
  params: tenantParams,
  query: z
    .object({
      page: z.coerce.number().int().min(1).default(1),
      limit: z.coerce.number().int().min(1).max(100).default(20),
      search: z.string().trim().max(100).optional(),
      status: statusSchema.optional(),
    })
    .strict(),
});

export const getStudentSchema = z.object({
  params: idParams,
  query: z.object({}).strict(),
});

export const createStudentSchema = z.object({
  params: tenantParams,
  query: z.object({}).strict(),
  body: z
    .object({
      nisn: z.string().trim().min(1, "NISN wajib diisi.").max(20),
      name: z.string().trim().min(1, "Nama siswa wajib diisi.").max(120),
      gender: genderSchema,
      status: statusSchema.default("active"),
      tanggal_lahir: dobSchema,
      ...optionalBiodataFields,
    })
    .strict(),
});

export const updateStudentSchema = z.object({
  params: idParams,
  query: z.object({}).strict(),
  body: z
    .object({
      nisn: z.string().trim().min(1).max(20).optional(),
      name: z.string().trim().min(1).max(120).optional(),
      gender: genderSchema.optional(),
      status: statusSchema.optional(),
      tanggal_lahir: dobSchema.optional(),
      ...optionalBiodataFields,
    })
    .strict()
    .refine((data) => Object.keys(data).length > 0, {
      message: "Minimal satu field harus diubah.",
    }),
});

export const deleteStudentSchema = z.object({
  params: idParams,
  query: z.object({}).strict(),
});

export const bulkCreateStudentsSchema = z.object({
  params: tenantParams,
  query: z.object({}).strict(),
  body: z
    .object({
      students: z
        .array(z.record(z.string(), z.unknown()))
        .min(1, "Minimal 1 data siswa.")
        .max(500, "Maksimal 500 data siswa per batch."),
    })
    .strict(),
});

export type ListStudentsQuery = z.infer<typeof listStudentsSchema>["query"];
export type CreateStudentInput = z.infer<typeof createStudentSchema>["body"];
export type UpdateStudentInput = z.infer<typeof updateStudentSchema>["body"];
export type BulkCreateStudentsInput = z.infer<typeof bulkCreateStudentsSchema>["body"];
