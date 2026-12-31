import { SchoolDoc, SchoolProfileDoc } from "../../database/collections";
import { toIdString } from "../../utils/objectId";

export const DEFAULT_NOMENKLATUR_KEMENTERIAN =
  "KEMENTERIAN PENDIDIKAN DASAR DAN MENENGAH REPUBLIK INDONESIA";

const GARUDA_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" fill="none">
  <circle cx="256" cy="256" r="228" stroke="#C89B2B" stroke-width="14" fill="#FFFDF5" fill-opacity="0.15"/>
  <path d="M256 68c-20 0-34 14-34 32 0 11 6 20 14 26l-28 28c-44-16-94-10-136 16 14 24 38 40 66 44-18 14-32 34-40 58 26 4 50-4 70-18-8 22-8 46 2 68 20-12 36-30 46-52v78l-38 56 34 12 44-34 44 34 34-12-38-56v-78c10 22 26 40 46 52 10-22 10-46 2-68 20 14 44 22 70 18-8-24-22-44-40-58 28-4 52-20 66-44-42-26-92-32-136-16l-28-28c8-6 14-15 14-26 0-18-14-32-34-32z" fill="#D4A017" stroke="#8A6508" stroke-width="8" stroke-linejoin="round"/>
  <path d="M204 186h104v74c0 36-22 64-52 78-30-14-52-42-52-78v-74z" fill="#FFFFFF" stroke="#8A6508" stroke-width="8"/>
  <path d="M204 186h52v46h-52zM256 232h52v28c0 24-14 46-36 58v-86h-16z" fill="#C81E1E" fill-opacity="0.88"/>
  <path d="M256 204l9 18 20 3-14 14 3 20-18-9-18 9 3-20-14-14 20-3z" fill="#D4A017" stroke="#8A6508" stroke-width="3"/>
  <path d="M188 378c44 20 92 20 136 0" stroke="#8A6508" stroke-width="10" stroke-linecap="round"/>
</svg>`;

const TUT_WURI_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" fill="none">
  <polygon points="256,36 446,146 446,366 256,476 66,366 66,146" fill="#1D4E89" fill-opacity="0.12" stroke="#1D4E89" stroke-width="16" stroke-linejoin="round"/>
  <polygon points="256,64 422,160 422,352 256,448 90,352 90,160" stroke="#1D4E89" stroke-width="6" stroke-linejoin="round"/>
  <path d="M150 286c0-54 42-98 106-114 64 16 106 60 106 114-34-18-68-22-106-12-38-10-72-6-106 12z" fill="#1D4E89"/>
  <path d="M256 120c-14 26-14 52 0 76 14-24 14-50 0-76z" fill="#E6B800"/>
  <circle cx="256" cy="242" r="26" fill="#FFFFFF" stroke="#1D4E89" stroke-width="8"/>
  <path d="M174 334c26 22 52 34 82 34s56-12 82-34" stroke="#1D4E89" stroke-width="12" stroke-linecap="round"/>
</svg>`;

export const DEFAULT_LOGO_GARUDA = `data:image/svg+xml;base64,${Buffer.from(
  GARUDA_SVG
).toString("base64")}`;

export const DEFAULT_LOGO_TUT_WURI_HANDAYANI = `data:image/svg+xml;base64,${Buffer.from(
  TUT_WURI_SVG
).toString("base64")}`;

export interface ResolvedSchoolIdentity {
  npsn: string | null;
  logoGaruda: string;
  logoTutWuriHandayani: string;
  nomenklaturKementerian: string;
}

/**
 * Resolve identitas cetak sekolah dari school_profile dengan fallback aset/nilai default.
 */
export function resolveSchoolIdentity(
  profile: SchoolProfileDoc | null
): ResolvedSchoolIdentity {
  return {
    npsn: profile?.npsn?.trim() || null,
    logoGaruda: profile?.logoGaruda?.trim() || DEFAULT_LOGO_GARUDA,
    logoTutWuriHandayani:
      profile?.logoTutWuriHandayani?.trim() || DEFAULT_LOGO_TUT_WURI_HANDAYANI,
    nomenklaturKementerian:
      profile?.nomenklaturKementerian?.trim() ||
      DEFAULT_NOMENKLATUR_KEMENTERIAN,
  };
}

/**
 * Format objek `school` standar untuk payload cetak Ijazah, SKL, dan Rapor.
 */
export function formatDocumentSchool(
  school: SchoolDoc,
  profile: SchoolProfileDoc | null
) {
  return {
    id: toIdString(school._id),
    name: school.name,
    schoolName: school.name,
    ...resolveSchoolIdentity(profile),
  };
}
