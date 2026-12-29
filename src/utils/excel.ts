import * as XLSX from "xlsx";
import { AppError } from "./errors";

export interface ParsedExcelRow {
  rowNumber: number; // 1-based Excel row number (header = 1, first data = 2)
  data: Record<string, string>;
}

/**
 * Normalisasi nama kolom header Excel agar tahan terhadap spasi/kapitalisasi.
 */
export function normalizeHeaderKey(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_")
    .replace(/[^a-z0-9_]/g, "");
}

/**
 * Parsing buffer file .xlsx/.xls/.csv menjadi array baris terstruktur.
 */
export function parseExcelBuffer(buffer: Buffer): ParsedExcelRow[] {
  let workbook: XLSX.WorkBook;
  try {
    workbook = XLSX.read(buffer, { type: "buffer", raw: false });
  } catch {
    throw new AppError(
      400,
      "INVALID_EXCEL_FILE",
      "File Excel/CSV tidak dapat dibaca atau rusak."
    );
  }

  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) {
    throw new AppError(400, "EMPTY_EXCEL_FILE", "File Excel tidak memiliki sheet.");
  }

  const sheet = workbook.Sheets[firstSheetName];
  const matrix = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
    header: 1,
    defval: "",
    blankrows: false,
  });

  if (matrix.length < 2) {
    throw new AppError(
      400,
      "EMPTY_EXCEL_DATA",
      "File Excel harus memiliki baris header dan minimal 1 baris data."
    );
  }

  const rawHeaders = matrix[0].map((cell) => normalizeHeaderKey(String(cell ?? "")));
  const rows: ParsedExcelRow[] = [];

  for (let i = 1; i < matrix.length; i += 1) {
    const rowCells = matrix[i];
    if (!Array.isArray(rowCells)) continue;

    const record: Record<string, string> = {};
    let hasAnyValue = false;

    for (let col = 0; col < rawHeaders.length; col += 1) {
      const key = rawHeaders[col];
      if (!key) continue;
      const val = String(rowCells[col] ?? "").trim();
      if (val !== "") {
        hasAnyValue = true;
      }
      record[key] = val;
    }

    if (hasAnyValue) {
      rows.push({
        rowNumber: i + 1,
        data: record,
      });
    }
  }

  if (rows.length === 0) {
    throw new AppError(
      400,
      "EMPTY_EXCEL_DATA",
      "Tidak ada baris data yang ditemukan di dalam file."
    );
  }

  return rows;
}

/**
 * Membuat buffer file .xlsx untuk template import.
 */
export function buildExcelTemplate(
  sheetName: string,
  headers: string[],
  sampleRows: Array<Array<string | number>>
): Buffer {
  const worksheet = XLSX.utils.aoa_to_sheet([headers, ...sampleRows]);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);
  return XLSX.write(workbook, { type: "buffer", bookType: "xlsx" }) as Buffer;
}
