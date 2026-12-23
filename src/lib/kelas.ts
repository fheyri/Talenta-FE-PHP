/*
  Perhitungan kelas otomatis berdasarkan tahun ajaran.

  Aturan:
  - Tahun ajaran baru mulai bulan Juli.
    Juli–Desember  -> tahun ajaran dimulai tahun itu    (Des 2026 = TA 2026/2027)
    Januari–Juni   -> tahun ajaran dimulai tahun lalu   (Mar 2027 = TA 2026/2027)
  - Kelas = 10 + (tahun ajaran sekarang - tahun masuk)
    Masuk 2026 -> kelas X sampai Juni 2027, lalu XI mulai Juli 2027.
  - Lebih dari kelas 12 -> "Lulus".

  Simpan file ini di: src/lib/kelas.ts
*/

export const KELAS_AWAL = 10;
export const KELAS_AKHIR = 12;
export const BULAN_AWAL_TAHUN_AJARAN = 7; // Juli

const ROMAWI: Record<number, string> = { 10: "X", 11: "XI", 12: "XII" };

/** Tahun dimulainya tahun ajaran pada tanggal tertentu (2026 untuk TA 2026/2027). */
export function tahunAjaranMulai(tanggal: Date = new Date()): number {
  const bulan = tanggal.getMonth() + 1; // 1-12
  return bulan >= BULAN_AWAL_TAHUN_AJARAN ? tanggal.getFullYear() : tanggal.getFullYear() - 1;
}

/** Contoh hasil: "2026/2027" */
export function labelTahunAjaran(tanggal: Date = new Date()): string {
  const mulai = tahunAjaranMulai(tanggal);
  return `${mulai}/${mulai + 1}`;
}

export type StatusKelas =
  | { status: "aktif"; tingkat: number; romawi: string }
  | { status: "lulus" }
  | { status: "belum-masuk" };

/** Hitung status kelas dari tahun masuk. Mengembalikan null jika tahun masuk tidak valid / kosong. */
export function hitungStatusKelas(
  tahunMasuk: number | string | null | undefined,
  tanggal: Date = new Date()
): StatusKelas | null {
  if (tahunMasuk === null || tahunMasuk === undefined || tahunMasuk === "") return null;
  const tm = Number(tahunMasuk);
  if (!Number.isInteger(tm) || tm < 1990 || tm > 2100) return null;

  const tingkat = KELAS_AWAL + (tahunAjaranMulai(tanggal) - tm);
  if (tingkat < KELAS_AWAL) return { status: "belum-masuk" };
  if (tingkat > KELAS_AKHIR) return { status: "lulus" };
  return { status: "aktif", tingkat, romawi: ROMAWI[tingkat] };
}

/**
 * Nama kelas yang ditampilkan saat ini.
 * Bagian tingkat di depan nama kelas tersimpan diganti sesuai hitungan,
 * sedangkan jurusan dan nomor rombel dipertahankan.
 *
 *   kelasSaatIni("X SIJA 2", 2025)  -> "XI SIJA 2"   (jika sekarang TA 2026/2027)
 *   kelasSaatIni("X SIJA 2", 2023)  -> "Lulus"
 *   kelasSaatIni("X SIJA 2", null)  -> "X SIJA 2"     (tahun masuk belum ada: tampilkan apa adanya)
 */
export function kelasSaatIni(
  kelasTersimpan: string | null | undefined,
  tahunMasuk: number | string | null | undefined,
  tanggal: Date = new Date()
): string {
  const asal = (kelasTersimpan || "").trim();
  const hasil = hitungStatusKelas(tahunMasuk, tanggal);

  if (!hasil) return asal || "-";
  if (hasil.status === "lulus") return "Lulus";
  if (hasil.status === "belum-masuk") return asal || "Belum masuk";

  const sisa = asal.replace(/^(XIII|XII|XI|X|1[0-3])\b\s*/i, "");
  return sisa ? `${hasil.romawi} ${sisa}` : hasil.romawi;
}

export function sudahLulus(
  tahunMasuk: number | string | null | undefined,
  tanggal: Date = new Date()
): boolean {
  return hitungStatusKelas(tahunMasuk, tanggal)?.status === "lulus";
}