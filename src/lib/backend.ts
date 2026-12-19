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

