export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1";

/**
 * Mengembalikan base URL API backend secara dinamis di browser agar akses dari
 * perangkat lain pada jaringan LAN yang sama (mis. http://192.168.1.28:3000)
 * otomatis menghubungi backend di host tersebut port 8000.
 */
export function getApiBaseUrl(): string {
  const configured = process.env.NEXT_PUBLIC_API_URL || "";
  if (typeof window !== "undefined") {
    const host = window.location.hostname;
    if (host) {
      if (
        !configured ||
        configured.includes("localhost") ||
        configured.includes("127.0.0.1") ||
        /^https?:\/\/(10\.|172\.(1[6-9]|2\d|3[01])\.|192\.168\.)/.test(configured)
      ) {
        return `http://${host}:8000/api/v1`;
      }
    }
  }
  return configured || "http://localhost:8000/api/v1";
}

export function getAuthHeaders(extra: Record<string, string> = {}): Record<string, string> {
  const headers: Record<string, string> = {
    Accept: "application/json",
    ...extra,
  };
  if (typeof window !== "undefined") {
    const token = localStorage.getItem("talenta_bkk_token");
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  }
  return headers;
}

export interface BackendUserRecord {
  id: number;
  name?: string;
  email?: string;
  phone?: string;
  role?: string;
  is_active?: boolean;
  is_profile_complete?: boolean;
  created_at?: string;
  siswa_profile?: {
    nis?: string;
    kelas?: string;
    /** Tahun masuk siswa (mis. 2026). Dipakai untuk menghitung kelas otomatis per tahun ajaran. */
    tahun_masuk?: number | string;
    jurusan?: string;
    sekolah?: string;
    no_hp?: string;
    alamat?: string;
    bio?: string;
    skills?: string[];
  };
  alumni_profile?: {
    angkatan?: number;
    jurusan?: string;
    sekolah?: string;
    status_karier?: string;
    no_hp?: string;
    bio?: string;
    career_histories?: {
      id: number;
      posisi?: string;
      perusahaan?: string;
      tahun_mulai?: string | number;
      tahun_selesai?: string | number;
      bidang?: string;
      lokasi?: string;
      is_current?: boolean;
    }[];
  };
}

export interface BackendJobRecord {
  id: number;
  judul?: string;
  tipe?: string;
  tipe_raw?: string;
  kategori?: string;
  nama_perusahaan?: string;
  industri_perusahaan?: string;
  lokasi?: string;
  batas_waktu?: string;
  deadline?: string;
  status?: string;
  status_label?: string;
  kuota?: number;
  gaji?: string;
  durasi?: string;
  waktu_posting?: string;
  apply_url?: string;
  poster_name?: string;
  poster_url?: string | null;
  kontak_hr_nama?: string;
  kontak_hr_telp?: string;
  deskripsi?: string;
  kualifikasi?: string;
  tanggung_jawab?: string;
  tags?: string[];
  skills?: string[];
  company_id?: number;
}

export interface BackendCompanyRecord {
  id: number;
  nama?: string;
  name?: string;
  industri?: string;
  industry?: string;
  lokasi?: string;
  location?: string;
  alamat?: string;
  website?: string;
  source?: string;
  created_at?: string;
  pic_nama?: string;
  pic_jabatan?: string;
  pic_telepon?: string;
  open_jobs_count?: number;
  jumlah_lowongan?: number;
  jobs?: BackendJobRecord[];
}

/**
 * Dokumen kerja sama perusahaan (satu file PDF per perusahaan).
 * HANYA untuk admin: tidak boleh ikut di data perusahaan yang dipakai aplikasi siswa/alumni.
 */
export interface BackendCompanyDocument {
  company_id?: number;
  nama_file?: string;
  /** Ukuran file dalam byte */
  ukuran?: number;
  mime?: string;
  created_at?: string;
}

export interface BackendPsikotesRiwayatRecord {
  id: number;
  nama?: string;
  tipe?: string;
  percobaan?: number;
  total_percobaan?: number;
  tes_judul?: string;
  durasi_pengerjaan?: string;
  status?: string;
  skor?: number | null;
  max_skor?: number;
  hasil?: string | null;
  mulai?: string;
  selesai?: string;
}

export interface BackendPsikotesRecord {
  id: number;
  judul?: string;
  kategori?: string;
  deskripsi?: string;
  durasi_menit?: number;
  gratis_percobaan?: number;
  token_cost?: number;
  jumlah_soal?: number;
  is_active?: boolean;
  questions?: {
    id: number;
    pertanyaan?: string;
    options?: { id: number; teks?: string; skor?: number }[];
  }[];
}

export async function apiRequest<T = unknown>(
  path: string,
  init: RequestInit = {}
): Promise<T> {
  const isFormData = typeof FormData !== "undefined" && init.body instanceof FormData;
  const headers = getAuthHeaders(
    isFormData ? {} : { "Content-Type": "application/json" }
  );

  const res = await fetch(`${getApiBaseUrl()}${path}`, {
    ...init,
    headers: {
      ...headers,
      ...(init.headers as Record<string, string> | undefined),
    },
  });

  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    const firstValidationErr =
      json?.errors && typeof json.errors === "object"
        ? (Object.values(json.errors).flat()[0] as string | undefined)
        : undefined;
    throw new Error(
      firstValidationErr || json?.message || `Permintaan gagal (HTTP ${res.status}).`
    );
  }

  return json as T;
}

/* ============================ DOKUMEN KERJA SAMA PERUSAHAAN ============================ */
// Satu file PDF per perusahaan. Semua endpoint ada di bawah /admin/... (khusus admin)
// dan selalu mengirim token. File disimpan privat di server dan dibuka lewat permintaan
// berotorisasi (bukan link langsung), supaya siswa/alumni tidak bisa mengaksesnya.

/** Semua dokumen sekaligus untuk tabel perusahaan: { [idPerusahaan]: info dokumen } */
export async function fetchCompanyDocumentMap(): Promise<Record<number, BackendCompanyDocument>> {
  const res = await apiRequest<{ data?: BackendCompanyDocument[] }>("/admin/company-documents");
  const peta: Record<number, BackendCompanyDocument> = {};
  (Array.isArray(res.data) ? res.data : []).forEach((d) => {
    const id = Number(d.company_id);
    if (Number.isFinite(id)) peta[id] = d;
  });
  return peta;
}

/** Info dokumen milik satu perusahaan, atau null jika belum ada. */
export async function fetchCompanyDocument(
  companyId: number | string
): Promise<BackendCompanyDocument | null> {
  const res = await apiRequest<{ data?: BackendCompanyDocument | null }>(
    `/admin/companies/${companyId}/dokumen`
  );
  return res.data ?? null;
}

/** Unggah dokumen (jika sudah ada, otomatis diganti dengan file baru). */
export async function uploadCompanyDocument(
  companyId: number | string,
  file: File
): Promise<void> {
  const body = new FormData();
  body.append("file", file);
  await apiRequest(`/admin/companies/${companyId}/dokumen`, { method: "POST", body });
}

export async function deleteCompanyDocument(companyId: number | string): Promise<void> {
  await apiRequest(`/admin/companies/${companyId}/dokumen`, { method: "DELETE" });
}

async function ambilBlobDokumen(companyId: number | string): Promise<Blob> {
  const res = await fetch(`${getApiBaseUrl()}/admin/companies/${companyId}/dokumen/download`, {
    headers: getAuthHeaders(),
  });
  if (!res.ok) {
    const json = await res.json().catch(() => ({}));
    throw new Error(json?.message || `Gagal mengambil dokumen (HTTP ${res.status}).`);
  }
  return res.blob();
}

function simpanBlobSebagaiFile(blob: Blob, namaFile: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = namaFile;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Unduh dokumen sebagai file. */
export async function downloadCompanyDocument(
  companyId: number | string,
  doc?: BackendCompanyDocument | null
): Promise<void> {
  const blob = await ambilBlobDokumen(companyId);
  simpanBlobSebagaiFile(blob, doc?.nama_file || "dokumen-kerja-sama.pdf");
}

/**
 * Buka dokumen PDF di tab baru.
 * `target` adalah tab kosong yang dibuka SEBELUM menunggu server (window.open("", "_blank")
 * dipanggil langsung di klik tombol), supaya tidak diblokir popup blocker.
 */

export async function openCompanyDocument(
  companyId: number | string,
  doc: BackendCompanyDocument | null | undefined,
  target: Window | null
): Promise<void> {
  const blob = await ambilBlobDokumen(companyId);
  const pdf = new Blob([blob], { type: "application/pdf" });

  if (target && !target.closed) {
    const url = URL.createObjectURL(pdf);
    target.location.href = url;
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  } else {
    simpanBlobSebagaiFile(pdf, doc?.nama_file || "dokumen-kerja-sama.pdf");
  }
}