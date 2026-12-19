import mammoth from "mammoth";
import * as XLSX from "xlsx";

export type ImportedCompanyRow = {
  nama: string;
  industri: string;
  lokasi: string;
  alamat?: string;
  website?: string;
  pic_nama?: string;
  pic_jabatan?: string;
  pic_telepon?: string;
};

export type ImportedStudentRow = {
  name: string;
  email: string;
  nis?: string;
  kelas?: string;
  jurusan?: string;
  no_hp?: string;
  alamat?: string;
  password?: string;
};

function normalizeHeader(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function cleanCell(raw: unknown): string {
  return String(raw ?? "")
    .replace(/\u00a0/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Ekstrak tabel dari HTML hasil konversi Word (.docx) menggunakan DOMParser browser.
 * Jika ada tabel dengan minimal 2 baris (header + data), kembalikan array of string[][].
 */
function extractTablesFromHtml(html: string): string[][][] {
  if (typeof DOMParser === "undefined") return [];
  const doc = new DOMParser().parseFromString(html, "text/html");
  const tables = Array.from(doc.querySelectorAll("table"));
  return tables
    .map((table) =>
      Array.from(table.querySelectorAll("tr"))
        .map((tr) =>
          Array.from(tr.querySelectorAll("th, td")).map((cell) =>
            cleanCell(cell.textContent ?? ""),
          ),
        )
        .filter((row) => row.some((c) => c !== "")),
    )
    .filter((rows) => rows.length >= 2);
}

/**
 * Ubah array baris (baris 0 = header) menjadi array record dengan key ternormalisasi.
 */
function rowsToRecords(rows: string[][]): Record<string, string>[] {
  if (rows.length < 2) return [];
  const headers = rows[0].map(normalizeHeader);
  const records: Record<string, string>[] = [];

  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];
    if (!row || row.every((cell) => cleanCell(cell) === "")) continue;
    const rec: Record<string, string> = {};
    headers.forEach((h, idx) => {
      if (h) {
        rec[h] = cleanCell(row[idx] ?? "");
      }
    });
    records.push(rec);
  }
  return records;
}

function pickField(rec: Record<string, string>, aliases: string[]): string {
  for (const alias of aliases) {
    if (rec[alias] !== undefined && rec[alias] !== "") {
      return rec[alias];
    }
  }
  for (const [key, val] of Object.entries(rec)) {
    if (!val) continue;
    if (aliases.some((alias) => key.includes(alias))) {
      return val;
    }
  }
  return "";
}

function mapCompanyRecord(rec: Record<string, string>): ImportedCompanyRow | null {
  const nama = pickField(rec, [
    "nama perusahaan",
    "perusahaan",
    "company",
    "nama",
    "name",
    "pt",
  ]);
  if (!nama) return null;

  return {
    nama,
    industri:
      pickField(rec, ["industri", "bidang", "sektor", "industry"]) || "Umum",
    lokasi:
      pickField(rec, ["lokasi", "kota", "daerah", "location", "city"]) ||
      "Indonesia",
    alamat: pickField(rec, ["alamat", "address"]) || undefined,
    website: pickField(rec, ["website", "web", "url", "situs"]) || undefined,
    pic_nama:
      pickField(rec, ["pic nama", "nama pic", "pic", "kontak", "contact"]) ||
      undefined,
    pic_jabatan:
      pickField(rec, ["pic jabatan", "jabatan pic", "jabatan"]) || undefined,
    pic_telepon:
      pickField(rec, [
        "pic telepon",
        "telepon pic",
        "telepon",
        "no hp",
        "hp",
        "phone",
        "telp",
      ]) || undefined,
  };
}

function mapStudentRecord(rec: Record<string, string>): ImportedStudentRow | null {
  const name = pickField(rec, [
    "nama lengkap",
    "nama siswa",
    "siswa",
    "nama",
    "name",
  ]);
  const email = pickField(rec, ["email", "e mail", "surel"]).toLowerCase();
  if (!name || !email) return null;

  return {
    name,
    email,
    nis: pickField(rec, ["nisn", "nis", "nomor induk"]) || undefined,
    kelas: pickField(rec, ["kelas", "class", "tingkat"]) || undefined,
    jurusan:
      pickField(rec, ["jurusan", "prodi", "kompetensi", "major"]) || undefined,
    no_hp:
      pickField(rec, ["no hp", "hp", "telepon", "telp", "phone", "wa"]) ||
      undefined,
    alamat: pickField(rec, ["alamat", "address"]) || undefined,
    password:
      pickField(rec, ["password", "kata sandi", "sandi"]) || undefined,
  };
}

/**
 * Fallback parser untuk dokumen Word (.docx) non-tabel:
 * Mendukung:
 * 1. Format baris pemisah `|` atau `;` atau `\t` (contoh: `1. PT Maju | Teknologi | Jakarta | ...`)
 * 2. Blok key-value `Nama: ...` / `Email: ...` yang dipisahkan baris kosong atau nomor urut.
 */
function parseRawLinesAsRecords(rawText: string): Record<string, string>[] {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (lines.length === 0) return [];

  // Cek apakah memakai key-value ("Nama: ...")
  const kvCount = lines.filter((l) => /^[a-zA-Z0-9_\s]{2,25}\s*[:=]\s*.+/.test(l)).length;
  if (kvCount >= 2) {
    const blocks: Record<string, string>[] = [];
    let current: Record<string, string> = {};
    const rawBlocks = rawText.split(/\r?\n\s*\r?\n/);

    for (const block of rawBlocks) {
      const blockLines = block
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);
      if (blockLines.length === 0) continue;

      current = {};
      for (const line of blockLines) {
        const cleaned = line.replace(/^\d+[.)]\s*/, "");
        const match = cleaned.match(/^([^:=]+?)\s*[:=]\s*(.+)$/);
        if (match) {
          current[normalizeHeader(match[1])] = cleanCell(match[2]);
        }
      }
      if (Object.keys(current).length > 0) {
        blocks.push(current);
      }
    }
    if (blocks.length > 0) return blocks;
  }

  // Cek apakah memakai delimiter `|`, `;`, atau tab
  const delimitedRows: string[][] = [];
  for (const line of lines) {
    const cleaned = line.replace(/^\d+[.)]\s*/, "");
    const sep = cleaned.includes("|")
      ? "|"
      : cleaned.includes(";")
        ? ";"
        : cleaned.includes("\t")
          ? "\t"
          : null;
    if (!sep) continue;
    const cols = cleaned.split(sep).map(cleanCell);
    if (cols.length >= 2) {
      delimitedRows.push(cols);
    }
  }

  if (delimitedRows.length >= 2) {
    // Jika baris pertama terlihat seperti header
    const firstJoined = delimitedRows[0].join(" ").toLowerCase();
    if (
      firstJoined.includes("nama") ||
      firstJoined.includes("email") ||
      firstJoined.includes("industri") ||
      firstJoined.includes("nis")
    ) {
      return rowsToRecords(delimitedRows);
    }
  }

  return [];
}

async function extractRecordsFromFile(file: File): Promise<{
  records: Record<string, string>[];
  delimitedLines: string[][];
}> {
  const lower = file.name.toLowerCase();

  if (lower.endsWith(".docx")) {
    const buffer = await file.arrayBuffer();
    const htmlRes = await mammoth.convertToHtml({ arrayBuffer: buffer });
    const tables = extractTablesFromHtml(htmlRes.value);
    if (tables.length > 0) {
      const merged = tables.flatMap((t) => rowsToRecords(t));
      if (merged.length > 0) {
        return { records: merged, delimitedLines: [] };
      }
    }

    const rawRes = await mammoth.extractRawText({ arrayBuffer: buffer });
    const kvOrTable = parseRawLinesAsRecords(rawRes.value);
    if (kvOrTable.length > 0) {
      return { records: kvOrTable, delimitedLines: [] };
    }

    // Fallback tanpa header: baris dengan delimiter `|` atau `;`
    const delimitedLines = rawRes.value
      .split(/\r?\n/)
      .map((l) => l.trim().replace(/^\d+[.)]\s*/, ""))
      .filter((l) => l.includes("|") || l.includes(";"))
      .map((l) => l.split(l.includes("|") ? "|" : ";").map(cleanCell));

    return { records: [], delimitedLines };
  }

  if (
    lower.endsWith(".xlsx") ||
    lower.endsWith(".xls") ||
    lower.endsWith(".csv")
  ) {
    const buffer = await file.arrayBuffer();
    const wb = XLSX.read(buffer, { type: "array" });
    const firstSheet = wb.SheetNames[0];
    if (!firstSheet) return { records: [], delimitedLines: [] };
    const sheet = wb.Sheets[firstSheet];
    const matrix = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
      header: 1,
      defval: "",
    });
    const rows = matrix.map((r) => (Array.isArray(r) ? r.map(cleanCell) : []));
    return { records: rowsToRecords(rows), delimitedLines: [] };
  }

  throw new Error(
    "Format file tidak didukung. Gunakan file Word (.docx) atau Excel (.xlsx, .xls, .csv).",
  );
}

export async function parseCompaniesFile(
  file: File,
): Promise<ImportedCompanyRow[]> {
  const { records, delimitedLines } = await extractRecordsFromFile(file);

  const fromRecords = records
    .map(mapCompanyRecord)
    .filter((item): item is ImportedCompanyRow => item !== null);
  if (fromRecords.length > 0) return fromRecords;

  // Fallback format baris: Nama | Industri | Lokasi | Alamat | Website | PIC | Telepon
  const fromDelimited: ImportedCompanyRow[] = [];
  for (const cols of delimitedLines) {
    if (!cols[0]) continue;
    fromDelimited.push({
      nama: cols[0],
      industri: cols[1] || "Umum",
      lokasi: cols[2] || "Indonesia",
      alamat: cols[3] || undefined,
      website: cols[4] || undefined,
      pic_nama: cols[5] || undefined,
      pic_telepon: cols[6] || undefined,
    });
  }
  return fromDelimited;
}

export async function parseStudentsFile(
  file: File,
): Promise<ImportedStudentRow[]> {
  const { records, delimitedLines } = await extractRecordsFromFile(file);

  const fromRecords = records
    .map(mapStudentRecord)
    .filter((item): item is ImportedStudentRow => item !== null);
  if (fromRecords.length > 0) return fromRecords;

  // Fallback format baris: Nama | Email | NIS | Kelas | Jurusan | No HP
  const fromDelimited: ImportedStudentRow[] = [];
  for (const cols of delimitedLines) {
    const name = cols[0] ?? "";
    const email = (cols[1] ?? "").toLowerCase();
    if (!name || !email.includes("@")) continue;
    fromDelimited.push({
      name,
      email,
      nis: cols[2] || undefined,
      kelas: cols[3] || undefined,
      jurusan: cols[4] || undefined,
      no_hp: cols[5] || undefined,
    });
  }
  return fromDelimited;
}

export function downloadCompanyTemplate(): void {
  const rows = [
    [
      "Nama Perusahaan",
      "Industri",
      "Lokasi",
      "Alamat",
      "Website",
      "Nama PIC",
      "Jabatan PIC",
      "Telepon PIC",
    ],
    [
      "PT Solu Filantropi Teknologi",
      "Teknologi Informasi",
      "Jakarta Selatan",
      "Jl. Sudirman No. 10, Jakarta Selatan",
      "https://solu.co.id",
      "Budi Santoso",
      "HR Manager",
      "081234567890",
    ],
    [
      "PT Nusantara Manufaktur",
      "Manufaktur & Otomotif",
      "Cibinong, Bogor",
      "Kawasan Industri Cibinong Blok A2",
      "https://nusantara.co.id",
      "Siti Aminah",
      "Recruitment Lead",
      "081298765432",
    ],
  ];
  const ws = XLSX.utils.aoa_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Template Perusahaan");
  XLSX.writeFile(wb, "template-import-perusahaan.xlsx");
}

export function downloadStudentTemplate(): void {
  const rows = [
    ["Nama", "Email", "NIS", "Kelas", "Jurusan", "No HP", "Alamat", "Password"],
    [
      "Ahmad Fauzi",
      "ahmad.fauzi@smkn1cibinong.sch.id",
      "2023101001",
      "XII",
      "SIJA (Sistem Informasi Jaringan dan Aplikasi)",
      "081234567891",
      "Cibinong, Bogor",
      "12345678",
    ],
    [
      "Siti Rahmawati",
      "siti.rahma@smkn1cibinong.sch.id",
      "2023101002",
      "XII",
      "TKJ (Teknik Komputer dan Jaringan)",
      "081234567892",
      "Citeureup, Bogor",
      "",
    ],
  ];
  const ws = XLSX.utils.aoa_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Template Siswa");
  XLSX.writeFile(wb, "template-import-siswa.xlsx");
}
