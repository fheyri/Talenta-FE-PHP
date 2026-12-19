"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getApiBaseUrl } from "@/lib/backend";
import {
  LayoutGrid,
  Briefcase,
  Building2,
  Brain,
  Users,
  GraduationCap,
  BarChart3,
  Activity,
  Lock,
  Settings,
  LogOut,
  Search,
  Plus,
  Bell,
  Calendar,
  CircleUser,
  KeyRound,
  School,
  BellRing,
  Eye,
  EyeOff,
  Save,
  Camera,
  Check,
  AlertCircle,
  Loader2,
  X,
  Receipt,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";

/*
  COLOR PALETTE (sama dengan halaman lain)
  #2E62EA  Tombol utama, active state
  #4276E8  Highlight, icon
  #DCE6FD  Background card, selected state
  #EEF3FE  Background section / subtle highlight
  #F6F7F8  Background utama
  #181B21  Heading dan teks utama
  #666666  Deskripsi / secondary text
  #E8E9ED  Border dan divider
*/

/* ============================ KONSTANTA & TIPE ============================ */

const MOCK_TOKEN = "talenta_bkk_token_mock_auth_2026";
const STORAGE_TOKEN_KEY = "talenta_bkk_token";
const STORAGE_USER_KEY = "talenta_bkk_user";
const STORAGE_SETTINGS_KEY = "talenta_bkk_settings";
const STORAGE_AVATAR_KEY = "talenta_bkk_avatar_local";
const MIN_PASSWORD = 8;
const MAX_AVATAR_BYTES = 2 * 1024 * 1024;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type StoredUser = {
  id?: number;
  name?: string;
  email?: string;
  role?: string;
  phone?: string | null;
  avatar_url?: string | null;
};

type SekolahData = {
  nama: string;
  bkk: string;
  email: string;
  telp: string;
  alamat: string;
};

type NotifPrefs = Record<string, boolean>;

type SectionKey = "profil" | "password" | "sekolah" | "notif";

type FeedbackState = {
  error?: string;
  detail?: string;
  successNote?: string;
};

const DEFAULT_USER = {
  nama: "Fachry Achmad",
  email: "fachry@gmail.com",
  hp: "+62 831 7281 9910",
  role: "Super Admin",
};

const DEFAULT_SEKOLAH: SekolahData = {
  nama: "SMK Negeri 1 Cibinong",
  bkk: "Bursa Kerja Khusus SMKN 1 Cibinong",
  email: "bkk@smkn1cibinong.sch.id",
  telp: "(021) 8750 0000",
  alamat: "Jl. Raya Karadenan, Cibinong, Kabupaten Bogor, Jawa Barat",
};

const DEFAULT_NOTIF: NotifPrefs = {
  lowonganBaru: true,
  deadline: true,
  alumni: true,
  psikotes: false,
  email: false,
};

const mainMenu: { label: string; href: string; icon: LucideIcon; badge?: string }[] = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutGrid },
  { label: "Lowongan", href: "/lowongan", icon: Briefcase, badge: "99+" },
  { label: "Perusahaan", href: "/perusahaan", icon: Building2 },
  { label: "Tes Psikotes", href: "/psikotes", icon: Brain },
  { label: "Transaksi Top Up", href: "/transaksi", icon: Receipt },
  { label: "Siswa", href: "/siswa", icon: Users },
  { label: "Alumni", href: "/alumni", icon: GraduationCap },
  { label: "Monitoring Karier", href: "/monitoring", icon: BarChart3 },
  { label: "Analytics", href: "/analytics", icon: Activity },
];

const systemMenu: { label: string; href: string; icon: LucideIcon }[] = [
  { label: "Manajemen Admin", href: "/admin", icon: Lock },
  { label: "Pengaturan", href: "/pengaturan", icon: Settings },
];

const notifList: { key: string; judul: string; desc: string }[] = [
  { key: "lowonganBaru", judul: "Lowongan baru dipublikasikan", desc: "Terima pemberitahuan saat ada lowongan baru dari mitra." },
  { key: "deadline", judul: "Lowongan mendekati batas waktu", desc: "Pengingat untuk lowongan yang akan berakhir dalam 3 hari." },
  { key: "alumni", judul: "Pembaruan data alumni", desc: "Pemberitahuan saat alumni memperbarui status kariernya." },
  { key: "psikotes", judul: "Hasil tes psikotes masuk", desc: "Pemberitahuan saat siswa atau alumni menyelesaikan tes." },
  { key: "email", judul: "Kirim ringkasan ke email", desc: "Ringkasan aktivitas dashboard dikirim ke email setiap minggu." },
];

/* ============================ UTILITAS ============================ */

function getInitials(nama: string): string {
  return (
    nama
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .map((part) => part[0])
      .slice(0, 2)
      .join("")
      .toUpperCase() || "FH"
  );
}

function formatRoleLabel(rawRole?: string): string {
  const lower = (rawRole || "").trim().toLowerCase();
  if (lower === "super_admin" || lower === "super admin") return "Super Admin";
  if (lower === "admin") return "Admin BKK";
  if (lower) return rawRole as string;
  return DEFAULT_USER.role;
}

function isNetworkFailure(err: unknown): boolean {
  if (err instanceof TypeError) return true;
  const msg = err instanceof Error ? err.message : String(err);
  return /failed to fetch|networkerror|err_connection|load failed/i.test(msg);
}

function extractApiError(errData: unknown, status: number, fallback: string): {
  title: string;
  detail: string;
  errors?: Record<string, string[]>;
} {
  const payload = (errData && typeof errData === "object" ? errData : {}) as {
    message?: string;
    errors?: Record<string, string[]>;
  };
  const firstFieldMsg =
    payload.errors && typeof payload.errors === "object"
      ? Object.values(payload.errors).flat()[0]
      : undefined;

  if (status >= 500) {
    return {
      title: `Server mengalami kendala (${status}).`,
      detail:
        payload.message ||
        "Pastikan MySQL di XAMPP menyala dan migrasi ('php artisan migrate') sudah dijalankan di folder talenta-api.",
      errors: payload.errors,
    };
  }

  return {
    title: String(firstFieldMsg || payload.message || `${fallback} (HTTP ${status}).`),
    detail:
      firstFieldMsg && payload.message && firstFieldMsg !== payload.message
        ? payload.message
        : "",
    errors: payload.errors,
  };
}

function saveLocalSettings(sekolah: SekolahData, notif: NotifPrefs) {
  try {
    localStorage.setItem(STORAGE_SETTINGS_KEY, JSON.stringify({ sekolah, notif }));
  } catch {}
}

/* ============================ AVATAR, SIDEBAR & TOPBAR ============================ */

function UserAvatar({
  nama,
  avatarUrl,
  sizeClass,
  textClass,
  ringClass,
}: {
  nama: string;
  avatarUrl?: string | null;
  sizeClass: string;
  textClass: string;
  ringClass: string;
}) {
  if (avatarUrl) {
    return (
      <div className={`relative shrink-0 overflow-hidden rounded-full bg-[#DCE6FD] ${sizeClass} ${ringClass}`}>
        <Image
          src={avatarUrl}
          alt={nama}
          fill
          unoptimized
          className="object-cover"
        />
      </div>
    );
  }

  return (
    <div
      className={`flex shrink-0 items-center justify-center rounded-full bg-[#2E62EA] font-bold text-white ${sizeClass} ${textClass} ${ringClass}`}
    >
      {getInitials(nama)}
    </div>
  );
}

function NavItem({
  label,
  href,
  icon: Icon,
  badge,
  active,
}: {
  label: string;
  href: string;
  icon: LucideIcon;
  badge?: string;
  active: boolean;
}) {
  return (
    <Link
      href={href}
      className={`flex items-center gap-3 rounded-lg px-4 py-3 text-[15px] font-medium transition-colors ${
        active ? "bg-[#DCE6FD] text-[#2E62EA]" : "text-[#181B21] hover:bg-[#DCE6FD]/60"
      }`}
    >
      <Icon className={`h-5 w-5 ${active ? "text-[#2E62EA]" : "text-[#666666]"}`} strokeWidth={1.75} />
      <span className="flex-1">{label}</span>
      {badge && (
        <span className="rounded-full bg-[#DCE6FD] px-2 py-0.5 text-xs font-semibold text-[#2E62EA]">
          {badge}
        </span>
      )}
    </Link>
  );
}

function Sidebar({
  userNama,
  schoolNama,
  avatarUrl,
  onLogout,
  loggingOut,
}: {
  userNama: string;
  schoolNama: string;
  avatarUrl?: string | null;
  onLogout: () => void;
  loggingOut: boolean;
}) {
  return (
    <aside className="flex h-screen w-[260px] shrink-0 flex-col border-r border-[#E8E9ED] bg-white">
      <div className="flex h-[81px] items-center gap-3 border-b border-[#E8E9ED] px-7">
        <Image
          src="/images/logo-talenta.png"
          alt="Logo Talenta"
          width={44}
          height={44}
          className="h-11 w-auto object-contain"
          priority
        />
        <div className="min-w-0 leading-tight">
          <p className="text-xl font-bold text-[#181B21]">Talenta</p>
          <p className="truncate text-sm text-[#666666]" title={schoolNama}>
            {schoolNama || "SMKN 1 Cibinong"}
          </p>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto px-2 py-5">
        <p className="mb-3 px-5 text-[15px] text-[#666666]">Main menu</p>
        <div className="space-y-1">
          {mainMenu.map((m) => (
            <NavItem key={m.label} {...m} active={false} />
          ))}
        </div>
        <p className="mb-3 mt-6 px-5 text-[15px] text-[#666666]">System</p>
        <div className="space-y-1">
          {systemMenu.map((m) => (
            <NavItem key={m.label} {...m} active={m.label === "Pengaturan"} />
          ))}
        </div>
      </nav>

      <div className="mx-5 flex items-center gap-3 border-t border-[#E8E9ED] py-5">
        <UserAvatar
          nama={userNama}
          avatarUrl={avatarUrl}
          sizeClass="h-11 w-11"
          textClass="text-base"
          ringClass="ring-2 ring-[#DCE6FD]"
        />
        <div className="min-w-0 flex-1 leading-tight">
          <p className="truncate font-bold text-[#181B21]" title={userNama}>
            {userNama}
          </p>
          <p className="truncate text-sm text-[#666666]" title={schoolNama}>
            {schoolNama || "SMKN 1 Cibinong"}
          </p>
        </div>
        <button
          type="button"
          onClick={onLogout}
          disabled={loggingOut}
          aria-label="Keluar"
          title="Keluar dari akun"
          className="text-[#666666] transition-colors hover:text-red-600 disabled:opacity-50"
        >
          <LogOut className="h-5 w-5" strokeWidth={1.75} />
        </button>
      </div>
    </aside>
  );
}

function Topbar({
  userNama,
  userRole,
  avatarUrl,
  searchQuery,
  onSearchChange,
  activeNotifCount,
}: {
  userNama: string;
  userRole: string;
  avatarUrl?: string | null;
  searchQuery: string;
  onSearchChange: (val: string) => void;
  activeNotifCount: number;
}) {
  const [tanggal, setTanggal] = useState("");
  const [notifOpen, setNotifOpen] = useState(false);

  useEffect(() => {
    const t = new Intl.DateTimeFormat("id-ID", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(new Date());
    queueMicrotask(() => setTanggal(t.replace(/^([^\s,]+),?\s*/, "$1, ")));
  }, []);

  return (
    <header className="flex h-[81px] shrink-0 items-center gap-5 border-b border-[#E8E9ED] bg-[#F6F7F8] px-8">
      <div className="relative max-w-[590px] flex-1">
        <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#666666]" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Cari pengaturan (profil, sandi, sekolah, notifikasi)..."
          className="h-[52px] w-full rounded-lg border border-[#E8E9ED] bg-white pl-12 pr-10 text-[15px] text-[#181B21] placeholder:text-[#666666] focus:border-[#2E62EA] focus:outline-none focus:ring-2 focus:ring-[#DCE6FD]"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => onSearchChange("")}
            aria-label="Hapus pencarian"
            className="absolute right-3 top-1/2 -translate-y-1/2 rounded p-1 text-[#666666] hover:bg-[#F6F7F8] hover:text-[#181B21]"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      <Link
        href="/lowongan/tambah"
        className="flex h-[52px] shrink-0 items-center gap-3 rounded-lg bg-[#2E62EA] px-7 text-[15px] font-semibold text-white transition-colors hover:bg-[#4276E8]"
      >
        <Plus className="h-5 w-5" strokeWidth={2.25} />
        Tambah Lowongan
      </Link>

      <div className="relative">
        <button
          type="button"
          aria-label="Notifikasi"
          onClick={() => setNotifOpen((prev) => !prev)}
          className="relative flex h-[52px] w-[62px] items-center justify-center rounded-lg border border-[#E8E9ED] bg-white text-[#181B21] hover:bg-[#EEF3FE]"
        >
          <Bell className="h-6 w-6" strokeWidth={1.75} />
          {activeNotifCount > 0 && (
            <span className="absolute right-[18px] top-[13px] h-2.5 w-2.5 rounded-full bg-red-500 ring-2 ring-white" />
          )}
        </button>

        {notifOpen && (
          <div className="absolute right-0 top-[60px] z-30 w-72 rounded-xl border border-[#E8E9ED] bg-white p-4 shadow-lg">
            <div className="flex items-center justify-between">
              <p className="text-[14px] font-bold text-[#181B21]">Status Notifikasi</p>
              <button
                type="button"
                onClick={() => setNotifOpen(false)}
                className="text-xs text-[#666666] hover:text-[#181B21]"
              >
                Tutup
              </button>
            </div>
            <p className="mt-1.5 text-[13px] text-[#666666]">
              {activeNotifCount} dari {notifList.length} kategori notifikasi sedang aktif.
            </p>
            <Link
              href="/lowongan"
              onClick={() => setNotifOpen(false)}
              className="mt-3 block rounded-lg bg-[#EEF3FE] px-3 py-2 text-center text-[13px] font-semibold text-[#2E62EA] hover:bg-[#DCE6FD]"
            >
              Lihat Daftar Lowongan
            </Link>
          </div>
        )}
      </div>

      <ThemeToggle />

      <div className="flex h-[52px] min-w-[230px] items-center gap-3 rounded-lg border border-[#E8E9ED] bg-white px-5 text-[15px] text-[#666666]">
        <Calendar className="h-5 w-5 shrink-0" strokeWidth={1.75} />
        <span className="whitespace-nowrap">{tanggal}</span>
      </div>

      <div className="ml-auto flex items-center gap-3">
        <UserAvatar
          nama={userNama}
          avatarUrl={avatarUrl}
          sizeClass="h-14 w-14"
          textClass="text-lg"
          ringClass="ring-2 ring-[#DCE6FD]"
        />
        <div className="leading-tight">
          <p className="whitespace-nowrap text-xl font-bold text-[#181B21]">{userNama}</p>
          <span className="mt-1 inline-block rounded-full bg-[#DCE6FD] px-3 py-0.5 text-sm text-[#2E62EA]">
            {userRole}
          </span>
        </div>
      </div>
    </header>
  );
}

/* ============================ KOMPONEN FORM ============================ */

const inputCls = (salah?: boolean) =>
  `h-[46px] w-full rounded-md border bg-white px-4 text-[14px] text-[#181B21] placeholder:text-[#9AA0AB] focus:outline-none focus:ring-2 ${
    salah
      ? "border-red-400 focus:border-red-500 focus:ring-red-100"
      : "border-[#E8E9ED] focus:border-[#2E62EA] focus:ring-[#DCE6FD]"
  }`;

function Section({
  icon: Icon,
  title,
  desc,
  children,
}: {
  icon: LucideIcon;
  title: string;
  desc: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-[#E8E9ED] bg-white p-7">
      <h2 className="flex items-center gap-3 text-[20px] font-bold text-[#181B21]">
        <Icon className="h-5 w-5 text-[#4276E8]" strokeWidth={1.75} />
        {title}
      </h2>
      <p className="mt-2 text-[14px] text-[#666666]">{desc}</p>
      <div className="mt-6">{children}</div>
    </section>
  );
}

function Field({
  label,
  error,
  hint,
  children,
}: {
  label: string;
  error?: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label className="mb-2 block text-[13px] font-semibold text-[#181B21]">{label}</label>
      {children}
      {error ? (
        <p className="mt-1.5 text-[12px] font-medium text-red-600">{error}</p>
      ) : (
        hint && <p className="mt-1.5 text-[12px] text-[#666666]">{hint}</p>
      )}
    </div>
  );
}

function PasswordInput({
  value,
  onChange,
  error,
  autoComplete,
  placeholder,
}: {
  value: string;
  onChange: (v: string) => void;
  error?: string;
  autoComplete: string;
  placeholder: string;
}) {
  const [lihat, setLihat] = useState(false);

  return (
    <div className="relative">
      <input
        type={lihat ? "text" : "password"}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        autoComplete={autoComplete}
        placeholder={placeholder}
        className={`${inputCls(!!error)} pr-12`}
      />
      <button
        type="button"
        aria-label={lihat ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
        onClick={() => setLihat((v) => !v)}
        className="absolute right-4 top-1/2 -translate-y-1/2 text-[#666666] hover:text-[#181B21]"
      >
        {lihat ? <EyeOff className="h-[18px] w-[18px]" /> : <Eye className="h-[18px] w-[18px]" />}
      </button>
    </div>
  );
}

function Toggle({ aktif, onChange, label }: { aktif: boolean; onChange: () => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={aktif}
      aria-label={label}
      onClick={onChange}
      className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${aktif ? "bg-[#2E62EA]" : "bg-[#D9DBE1]"}`}
    >
      <span
        className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${
          aktif ? "left-[22px]" : "left-0.5"
        }`}
      />
    </button>
  );
}

function SimpanBar({
  berhasil,
  saving,
  feedback,
  label = "Simpan Perubahan",
}: {
  berhasil: boolean;
  saving?: boolean;
  feedback?: FeedbackState;
  label?: string;
}) {
  return (
    <div className="mt-7 border-t border-[#E8E9ED] pt-5">
      {feedback?.error && (
        <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
          <div>
            <p className="text-[13px] font-semibold text-red-700">{feedback.error}</p>
            {feedback.detail && (
              <p className="mt-0.5 text-[12px] leading-relaxed text-red-600">{feedback.detail}</p>
            )}
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-end gap-4">
        {berhasil && (
          <span className="flex items-center gap-2 text-[13px] font-medium text-green-700">
            <Check className="h-4 w-4" strokeWidth={2.5} />
            {feedback?.successNote || "Perubahan tersimpan"}
          </span>
        )}
        <button
          type="submit"
          disabled={saving}
          className="flex h-11 items-center gap-3 rounded-md bg-[#2E62EA] px-6 text-[14px] font-semibold text-white transition-colors hover:bg-[#4276E8] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          {saving ? "Menyimpan..." : label}
        </button>
      </div>
    </div>
  );
}

/* ============================ HALAMAN ============================ */

type PwError = Partial<Record<"lama" | "baru" | "konfirmasi", string>>;
type SekolahError = Partial<Record<"nama" | "bkk" | "email", string>>;

export default function PengaturanPage() {
  const router = useRouter();
  const avatarInputRef = useRef<HTMLInputElement | null>(null);

  const [token, setToken] = useState<string>("");
  const [roleLabel, setRoleLabel] = useState<string>(DEFAULT_USER.role);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [loggingOut, setLoggingOut] = useState(false);
  const [backendBanner, setBackendBanner] = useState<{ title: string; detail: string } | null>(null);

  const [tersimpan, setTersimpan] = useState<SectionKey | null>(null);
  const [savingSection, setSavingSection] = useState<SectionKey | null>(null);
  const [feedback, setFeedback] = useState<Partial<Record<SectionKey, FeedbackState>>>({});

  function tandaiTersimpan(bagian: SectionKey, successNote?: string) {
    setFeedback((prev) => ({ ...prev, [bagian]: { successNote } }));
    setTersimpan(bagian);
    setTimeout(() => setTersimpan((s) => (s === bagian ? null : s)), 3500);
  }

  function setSectionError(bagian: SectionKey, error: string, detail = "") {
    setTersimpan((s) => (s === bagian ? null : s));
    setFeedback((prev) => ({ ...prev, [bagian]: { error, detail } }));
  }

  function clearSectionFeedback(bagian: SectionKey) {
    setFeedback((prev) => ({ ...prev, [bagian]: undefined }));
  }

  /* ---- State Profil, Password, Sekolah, Notifikasi ---- */
  const [profil, setProfil] = useState({
    nama: DEFAULT_USER.nama,
    email: DEFAULT_USER.email,
    hp: DEFAULT_USER.hp,
  });
  const [profilError, setProfilError] = useState<Partial<Record<"nama" | "email", string>>>({});

  const [pw, setPw] = useState({ lama: "", baru: "", konfirmasi: "" });
  const [pwError, setPwError] = useState<PwError>({});

  const [sekolah, setSekolah] = useState<SekolahData>(DEFAULT_SEKOLAH);
  const [sekolahError, setSekolahError] = useState<SekolahError>({});

  const [notif, setNotif] = useState<NotifPrefs>(DEFAULT_NOTIF);

  /* ---- Muat data awal dari localStorage & API ---- */
  useEffect(() => {
    let cancelled = false;

    async function initPengaturan() {
      await Promise.resolve();
      if (cancelled) return;

      let activeToken = "";
      try {
        activeToken = localStorage.getItem(STORAGE_TOKEN_KEY) || "";
        setToken(activeToken);

        const storedUserRaw = localStorage.getItem(STORAGE_USER_KEY);
        if (storedUserRaw) {
          const u = JSON.parse(storedUserRaw) as StoredUser;
          setProfil({
            nama: u.name || DEFAULT_USER.nama,
            email: u.email || DEFAULT_USER.email,
            hp: u.phone || DEFAULT_USER.hp,
          });
          setRoleLabel(formatRoleLabel(u.role));
          if (u.avatar_url) {
            setAvatarPreview(u.avatar_url);
          }
        }

        const localAvatar = localStorage.getItem(STORAGE_AVATAR_KEY);
        if (localAvatar) {
          setAvatarPreview((prev) => prev || localAvatar);
        }

        const storedSettingsRaw = localStorage.getItem(STORAGE_SETTINGS_KEY);
        if (storedSettingsRaw) {
          const s = JSON.parse(storedSettingsRaw) as {
            sekolah?: Partial<SekolahData>;
            notif?: Record<string, unknown>;
          };
          if (s.sekolah) setSekolah({ ...DEFAULT_SEKOLAH, ...s.sekolah });
          if (s.notif) {
            const nextNotif: NotifPrefs = { ...DEFAULT_NOTIF };
            for (const key of Object.keys(DEFAULT_NOTIF)) {
              if (typeof s.notif[key] === "boolean") {
                nextNotif[key] = s.notif[key] as boolean;
              }
            }
            setNotif(nextNotif);
          }
        }
      } catch {}

      try {
        const res = await fetch(`${getApiBaseUrl()}/settings`, {
          headers: { Accept: "application/json" },
        });
        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          if (!cancelled && res.status >= 500) {
            setBackendBanner({
              title: `Server backend mengembalikan error ${res.status} saat memuat pengaturan.`,
              detail:
                errData?.message ||
                "Pastikan database MySQL di XAMPP menyala dan jalankan 'php artisan migrate' di folder talenta-api.",
            });
          }
          return;
        }

        const json = await res.json();
        const data = json?.data;
        if (!cancelled && data) {
          const nextSekolah = { ...DEFAULT_SEKOLAH, ...(data.sekolah || {}) };
          const nextNotif: NotifPrefs = { ...DEFAULT_NOTIF };
          if (data.notif && typeof data.notif === "object") {
            for (const key of Object.keys(DEFAULT_NOTIF)) {
              if (typeof data.notif[key] === "boolean") {
                nextNotif[key] = data.notif[key];
              }
            }
          }
          setSekolah(nextSekolah);
          setNotif(nextNotif);
          saveLocalSettings(nextSekolah, nextNotif);

          if (data.table_ready === false) {
            setBackendBanner({
              title: "Tabel pengaturan database (bkk_settings) belum dimigrasi.",
              detail:
                "Jalankan perintah 'php artisan migrate' di folder talenta-api agar perubahan informasi sekolah dan notifikasi tersimpan ke MySQL.",
            });
          } else {
            setBackendBanner(null);
          }
        }
      } catch (err) {
        if (!cancelled && isNetworkFailure(err)) {
          setBackendBanner({
            title: `Mode offline: belum terhubung ke server backend (${getApiBaseUrl()}).`,
            detail:
              "Perubahan profil, informasi sekolah, dan notifikasi tetap tersimpan sementara di browser. Nyalakan MySQL XAMPP dan jalankan 'php artisan serve --host=0.0.0.0 --port=8000' di folder talenta-api untuk menyimpan ke database.",
          });
        }
      }

      if (activeToken && activeToken !== MOCK_TOKEN) {
        try {
          const meRes = await fetch(`${getApiBaseUrl()}/me`, {
            headers: {
              Accept: "application/json",
              Authorization: `Bearer ${activeToken}`,
            },
          });
          if (meRes.ok) {
            const meJson = await meRes.json();
            const me = meJson?.user as StoredUser | undefined;
            if (!cancelled && me) {
              setProfil({
                nama: me.name || DEFAULT_USER.nama,
                email: me.email || DEFAULT_USER.email,
                hp: me.phone || DEFAULT_USER.hp,
              });
              setRoleLabel(formatRoleLabel(me.role));
              if (me.avatar_url) setAvatarPreview(me.avatar_url);
              try {
                localStorage.setItem(STORAGE_USER_KEY, JSON.stringify(me));
              } catch {}
            }
          }
        } catch {}
      }
    }

    initPengaturan();
    return () => {
      cancelled = true;
    };
  }, []);

  /* ---- Handler Pilih Foto Profil ---- */
  function handlePickAvatar(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setSectionError("profil", "Format foto tidak didukung.", "Pilih file JPG, PNG, atau WEBP.");
      e.target.value = "";
      return;
    }
    if (file.size > MAX_AVATAR_BYTES) {
      setSectionError("profil", "Ukuran foto melebihi 2 MB.", "Kompres atau pilih gambar di bawah 2 MB.");
      e.target.value = "";
      return;
    }

    clearSectionFeedback("profil");
    setAvatarFile(file);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setAvatarPreview(reader.result);
      }
    };
    reader.readAsDataURL(file);
  }

  /* ---- Simpan Profil ---- */
  async function simpanProfil(e: React.FormEvent) {
    e.preventDefault();
    const err: typeof profilError = {};
    if (!profil.nama.trim()) err.nama = "Nama lengkap wajib diisi.";
    if (!profil.email.trim()) err.email = "Email wajib diisi.";
    else if (!EMAIL_REGEX.test(profil.email.trim())) err.email = "Format email tidak valid.";
    setProfilError(err);
    if (Object.keys(err).length) return;

    clearSectionFeedback("profil");
    const hasRealToken = Boolean(token && token !== MOCK_TOKEN);

    const persistLocalUser = (extra?: Partial<StoredUser>) => {
      try {
        const existingRaw = localStorage.getItem(STORAGE_USER_KEY);
        const existing = existingRaw ? (JSON.parse(existingRaw) as StoredUser) : {};
        const merged: StoredUser = {
          ...existing,
          name: profil.nama.trim(),
          email: profil.email.trim(),
          phone: profil.hp.trim(),
          role: existing.role || roleLabel,
          ...extra,
        };
        localStorage.setItem(STORAGE_USER_KEY, JSON.stringify(merged));
        if (avatarPreview && !extra?.avatar_url) {
          localStorage.setItem(STORAGE_AVATAR_KEY, avatarPreview);
        }
      } catch {}
    };

    if (!hasRealToken) {
      persistLocalUser();
      setAvatarFile(null);
      tandaiTersimpan("profil", "Tersimpan di browser (mode demo lokal)");
      return;
    }

    setSavingSection("profil");
    try {
      const body = new FormData();
      body.append("name", profil.nama.trim());
      body.append("email", profil.email.trim());
      body.append("phone", profil.hp.trim());
      if (avatarFile) {
        body.append("avatar", avatarFile);
      }

      const res = await fetch(`${getApiBaseUrl()}/me`, {
        method: "POST",
        headers: {
          Accept: "application/json",
          Authorization: `Bearer ${token}`,
        },
        body,
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        if (res.status === 401) {
          setSectionError(
            "profil",
            "Sesi login server sudah berakhir (401).",
            "Silakan login ulang di halaman /login untuk menyimpan perubahan profil ke server."
          );
          return;
        }
        const parsed = extractApiError(errData, res.status, "Gagal menyimpan profil akun");
        if (parsed.errors?.email?.[0] || parsed.errors?.name?.[0]) {
          setProfilError({
            nama: parsed.errors.name?.[0],
            email: parsed.errors.email?.[0],
          });
        }
        setSectionError("profil", parsed.title, parsed.detail);
        return;
      }

      const json = await res.json();
      const updated = json?.user as StoredUser | undefined;
      if (updated) {
        setProfil({
          nama: updated.name || profil.nama.trim(),
          email: updated.email || profil.email.trim(),
          hp: updated.phone ?? profil.hp.trim(),
        });
        setRoleLabel(formatRoleLabel(updated.role));
        if (updated.avatar_url) {
          setAvatarPreview(updated.avatar_url);
          try {
            localStorage.removeItem(STORAGE_AVATAR_KEY);
          } catch {}
        }
        persistLocalUser(updated);
      } else {
        persistLocalUser();
      }
      setAvatarFile(null);
      tandaiTersimpan("profil", "Profil berhasil disimpan ke server");
    } catch (error) {
      if (isNetworkFailure(error)) {
        persistLocalUser();
        setAvatarFile(null);
        tandaiTersimpan("profil", "Disimpan di browser (server backend belum aktif)");
      } else {
        setSectionError(
          "profil",
          error instanceof Error ? error.message : "Terjadi kesalahan saat menyimpan profil."
        );
      }
    } finally {
      setSavingSection(null);
    }
  }

  /* ---- Simpan Password ---- */
  async function simpanPassword(e: React.FormEvent) {
    e.preventDefault();
    const err: PwError = {};
    if (!pw.lama) err.lama = "Kata sandi saat ini wajib diisi.";
    if (!pw.baru) err.baru = "Kata sandi baru wajib diisi.";
    else if (pw.baru.length < MIN_PASSWORD) err.baru = `Kata sandi minimal ${MIN_PASSWORD} karakter.`;
    else if (pw.baru === pw.lama) err.baru = "Kata sandi baru tidak boleh sama dengan yang lama.";
    if (!pw.konfirmasi) err.konfirmasi = "Konfirmasi kata sandi wajib diisi.";
    else if (pw.konfirmasi !== pw.baru) err.konfirmasi = "Konfirmasi kata sandi tidak sama.";
    setPwError(err);
    if (Object.keys(err).length) return;

    clearSectionFeedback("password");

    if (!token || token === MOCK_TOKEN) {
      setSectionError(
        "password",
        "Pembaruan kata sandi tidak dapat dilakukan di mode demo lokal.",
        "Nyalakan server Laravel lalu login menggunakan akun admin database pada halaman /login."
      );
      return;
    }

    setSavingSection("password");
    try {
      const res = await fetch(`${getApiBaseUrl()}/auth/password`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          current_password: pw.lama,
          new_password: pw.baru,
          new_password_confirmation: pw.konfirmasi,
        }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        if (res.status === 401) {
          setSectionError(
            "password",
            "Sesi login server sudah berakhir (401).",
            "Silakan login ulang di halaman /login sebelum mengganti kata sandi."
          );
          return;
        }
        const parsed = extractApiError(errData, res.status, "Gagal memperbarui kata sandi");
        if (parsed.errors) {
          setPwError({
            lama: parsed.errors.current_password?.[0],
            baru: parsed.errors.new_password?.[0],
            konfirmasi: parsed.errors.new_password_confirmation?.[0],
          });
        }
        setSectionError("password", parsed.title, parsed.detail);
        return;
      }

      setPw({ lama: "", baru: "", konfirmasi: "" });
      setPwError({});
      tandaiTersimpan("password", "Kata sandi berhasil diperbarui");
    } catch (error) {
      if (isNetworkFailure(error)) {
        setSectionError(
          "password",
          `Tidak dapat terhubung ke server backend (${getApiBaseUrl()}).`,
          "Penyebab: Server Laravel belum menyala atau port 8000 tertutup. Pastikan MySQL di XAMPP aktif, lalu jalankan 'php artisan serve --host=0.0.0.0 --port=8000' di folder talenta-api."
        );
      } else {
        setSectionError(
          "password",
          error instanceof Error ? error.message : "Terjadi kesalahan saat mengganti kata sandi."
        );
      }
    } finally {
      setSavingSection(null);
    }
  }

  /* ---- Simpan Informasi Sekolah ---- */
  async function simpanSekolah(e: React.FormEvent) {
    e.preventDefault();
    const err: SekolahError = {};
    if (!sekolah.nama.trim()) err.nama = "Nama sekolah wajib diisi.";
    if (!sekolah.bkk.trim()) err.bkk = "Nama BKK wajib diisi.";
    if (sekolah.email.trim() && !EMAIL_REGEX.test(sekolah.email.trim())) {
      err.email = "Format email BKK tidak valid.";
    }
    setSekolahError(err);
    if (Object.keys(err).length) return;

    clearSectionFeedback("sekolah");
    setSavingSection("sekolah");

    const cleaned: SekolahData = {
      nama: sekolah.nama.trim(),
      bkk: sekolah.bkk.trim(),
      email: sekolah.email.trim(),
      telp: sekolah.telp.trim(),
      alamat: sekolah.alamat.trim(),
    };

    try {
      const res = await fetch(`${getApiBaseUrl()}/settings`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({ sekolah: cleaned }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        const parsed = extractApiError(errData, res.status, "Gagal menyimpan informasi sekolah");
        setSectionError("sekolah", parsed.title, parsed.detail);
        return;
      }

      setSekolah(cleaned);
      saveLocalSettings(cleaned, notif);
      setBackendBanner(null);
      tandaiTersimpan("sekolah", "Informasi sekolah tersimpan ke server");
    } catch (error) {
      if (isNetworkFailure(error)) {
        setSekolah(cleaned);
        saveLocalSettings(cleaned, notif);
        tandaiTersimpan("sekolah", "Disimpan di browser (server backend belum aktif)");
      } else {
        setSectionError(
          "sekolah",
          error instanceof Error ? error.message : "Terjadi kesalahan saat menyimpan informasi sekolah."
        );
      }
    } finally {
      setSavingSection(null);
    }
  }

  /* ---- Simpan Notifikasi ---- */
  async function simpanNotif(e: React.FormEvent) {
    e.preventDefault();
    clearSectionFeedback("notif");
    setSavingSection("notif");

    try {
      const res = await fetch(`${getApiBaseUrl()}/settings`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({ notif }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        const parsed = extractApiError(errData, res.status, "Gagal menyimpan preferensi notifikasi");
        setSectionError("notif", parsed.title, parsed.detail);
        return;
      }

      saveLocalSettings(sekolah, notif);
      setBackendBanner(null);
      tandaiTersimpan("notif", "Preferensi notifikasi tersimpan ke server");
    } catch (error) {
      if (isNetworkFailure(error)) {
        saveLocalSettings(sekolah, notif);
        tandaiTersimpan("notif", "Disimpan di browser (server backend belum aktif)");
      } else {
        setSectionError(
          "notif",
          error instanceof Error ? error.message : "Terjadi kesalahan saat menyimpan notifikasi."
        );
      }
    } finally {
      setSavingSection(null);
    }
  }

  /* ---- Logout ---- */
  async function handleLogout() {
    setLoggingOut(true);
    try {
      if (token && token !== MOCK_TOKEN) {
        await fetch(`${getApiBaseUrl()}/auth/logout`, {
          method: "POST",
          headers: {
            Accept: "application/json",
            Authorization: `Bearer ${token}`,
          },
        }).catch(() => {});
      }
    } finally {
      try {
        localStorage.removeItem(STORAGE_TOKEN_KEY);
        localStorage.removeItem(STORAGE_USER_KEY);
      } catch {}
      router.replace("/login");
    }
  }

  /* ---- Filter Pencarian Bagian Pengaturan ---- */
  const q = searchQuery.trim().toLowerCase();
  const matchProfil = !q || "profil akun nama email nomor telepon whatsapp foto role".includes(q);
  const matchPassword = !q || "ganti kata sandi password keamanan lama baru konfirmasi".includes(q);
  const matchSekolah = !q || "informasi sekolah bkk alamat telepon email smkn".includes(q);
  const filteredNotifs = q
    ? notifList.filter(
        (n) =>
          "notifikasi pemberitahuan dashboard".includes(q) ||
          n.judul.toLowerCase().includes(q) ||
          n.desc.toLowerCase().includes(q)
      )
    : notifList;
  const matchNotif = filteredNotifs.length > 0;
  const noResults = !matchProfil && !matchPassword && !matchSekolah && !matchNotif;
  const activeNotifCount = Object.values(notif).filter(Boolean).length;

  return (
    <div className="flex h-screen overflow-hidden bg-[#F6F7F8] font-sans text-[#181B21]">
      <Sidebar
        userNama={profil.nama || DEFAULT_USER.nama}
        schoolNama={sekolah.nama || DEFAULT_SEKOLAH.nama}
        avatarUrl={avatarPreview}
        onLogout={handleLogout}
        loggingOut={loggingOut}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar
          userNama={profil.nama || DEFAULT_USER.nama}
          userRole={roleLabel}
          avatarUrl={avatarPreview}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          activeNotifCount={activeNotifCount}
        />

        <main className="flex-1 overflow-y-auto px-10 py-8">
          <h1 className="text-[32px] font-bold text-[#181B21]">Pengaturan</h1>
          <p className="mt-2 text-[14px] text-[#666666]">
            Kelola profil akun, keamanan, informasi sekolah, dan preferensi notifikasi dashboard.
          </p>

          {backendBanner && (
            <div className="mt-5 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 px-5 py-4">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
              <div className="flex-1">
                <p className="text-[14px] font-semibold text-amber-900">{backendBanner.title}</p>
                <p className="mt-1 text-[13px] leading-relaxed text-amber-800">{backendBanner.detail}</p>
              </div>
              <button
                type="button"
                onClick={() => setBackendBanner(null)}
                aria-label="Tutup pemberitahuan"
                className="text-amber-700 hover:text-amber-950"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )}

          {noResults ? (
            <div className="mt-7 rounded-2xl border border-[#E8E9ED] bg-white p-10 text-center">
              <p className="text-[16px] font-semibold text-[#181B21]">
                Tidak ada pengaturan yang cocok dengan &ldquo;{searchQuery}&rdquo;.
              </p>
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="mt-4 rounded-lg bg-[#DCE6FD] px-4 py-2 text-[13px] font-semibold text-[#2E62EA] hover:bg-[#DCE6FD]/80"
              >
                Tampilkan Semua Pengaturan
              </button>
            </div>
          ) : (
            <div className="mt-7 space-y-6 pb-6">
              {/* Profil */}
              {matchProfil && (
                <form onSubmit={simpanProfil} noValidate>
                  <Section icon={CircleUser} title="Profil Akun" desc="Informasi dasar akun yang sedang digunakan.">
                    <div className="flex items-center gap-5">
                      <div className="relative">
                        <UserAvatar
                          nama={profil.nama || DEFAULT_USER.nama}
                          avatarUrl={avatarPreview}
                          sizeClass="h-20 w-20"
                          textClass="text-2xl"
                          ringClass="ring-4 ring-[#DCE6FD]"
                        />
                        <input
                          ref={avatarInputRef}
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          onChange={handlePickAvatar}
                          className="hidden"
                        />
                        <button
                          type="button"
                          onClick={() => avatarInputRef.current?.click()}
                          aria-label="Ganti foto profil"
                          title="Pilih foto profil (JPG/PNG/WEBP, maks 2 MB)"
                          className="absolute -bottom-1 -right-1 flex h-8 w-8 items-center justify-center rounded-full border border-[#E8E9ED] bg-white text-[#2E62EA] shadow-sm hover:bg-[#EEF3FE]"
                        >
                          <Camera className="h-4 w-4" />
                        </button>
                      </div>
                      <div>
                        <p className="text-[18px] font-bold text-[#181B21]">
                          {profil.nama || DEFAULT_USER.nama}
                        </p>
                        <div className="mt-1 flex items-center gap-2">
                          <span className="inline-block rounded-full bg-[#DCE6FD] px-3 py-0.5 text-[12px] text-[#2E62EA]">
                            {roleLabel}
                          </span>
                          {avatarFile && (
                            <span className="text-[12px] text-[#666666]">
                              Foto dipilih: {avatarFile.name}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="mt-6 grid grid-cols-1 gap-x-6 gap-y-5 md:grid-cols-2">
                      <Field label="Nama Lengkap" error={profilError.nama}>
                        <input
                          value={profil.nama}
                          onChange={(e) => setProfil({ ...profil, nama: e.target.value })}
                          autoComplete="name"
                          className={inputCls(!!profilError.nama)}
                        />
                      </Field>
                      <Field label="Email" error={profilError.email}>
                        <input
                          type="email"
                          value={profil.email}
                          onChange={(e) => setProfil({ ...profil, email: e.target.value })}
                          autoComplete="email"
                          className={inputCls(!!profilError.email)}
                        />
                      </Field>
                      <Field label="Nomor Telepon / Whatsapp">
                        <input
                          type="tel"
                          value={profil.hp}
                          onChange={(e) => setProfil({ ...profil, hp: e.target.value })}
                          autoComplete="tel"
                          className={inputCls()}
                        />
                      </Field>
                      <Field label="Role Akun" hint="Role hanya bisa diubah oleh Super Admin lain.">
                        <input
                          value={roleLabel}
                          disabled
                          className={`${inputCls()} cursor-not-allowed bg-[#F6F7F8] text-[#666666]`}
                        />
                      </Field>
                    </div>

                    <SimpanBar
                      berhasil={tersimpan === "profil"}
                      saving={savingSection === "profil"}
                      feedback={feedback.profil}
                    />
                  </Section>
                </form>
              )}

              {/* Password */}
              {matchPassword && (
                <form onSubmit={simpanPassword} noValidate>
                  <Section
                    icon={KeyRound}
                    title="Ganti Kata Sandi"
                    desc="Gunakan kata sandi yang kuat dan tidak dipakai di akun lain."
                  >
                    <div className="max-w-[520px] space-y-5">
                      <Field label="Kata Sandi Saat Ini" error={pwError.lama}>
                        <PasswordInput
                          value={pw.lama}
                          onChange={(v) => setPw({ ...pw, lama: v })}
                          error={pwError.lama}
                          autoComplete="current-password"
                          placeholder="Masukkan kata sandi saat ini"
                        />
                      </Field>
                      <Field label="Kata Sandi Baru" error={pwError.baru} hint={`Minimal ${MIN_PASSWORD} karakter.`}>
                        <PasswordInput
                          value={pw.baru}
                          onChange={(v) => setPw({ ...pw, baru: v })}
                          error={pwError.baru}
                          autoComplete="new-password"
                          placeholder="Masukkan kata sandi baru"
                        />
                      </Field>
                      <Field label="Konfirmasi Kata Sandi Baru" error={pwError.konfirmasi}>
                        <PasswordInput
                          value={pw.konfirmasi}
                          onChange={(v) => setPw({ ...pw, konfirmasi: v })}
                          error={pwError.konfirmasi}
                          autoComplete="new-password"
                          placeholder="Ulangi kata sandi baru"
                        />
                      </Field>
                    </div>

                    <SimpanBar
                      berhasil={tersimpan === "password"}
                      saving={savingSection === "password"}
                      feedback={feedback.password}
                      label="Perbarui Kata Sandi"
                    />
                  </Section>
                </form>
              )}

              {/* Informasi sekolah */}
              {matchSekolah && (
                <form onSubmit={simpanSekolah} noValidate>
                  <Section
                    icon={School}
                    title="Informasi Sekolah & BKK"
                    desc="Data ini ditampilkan kepada siswa dan alumni di aplikasi TALENTA."
                  >
                    <div className="grid grid-cols-1 gap-x-6 gap-y-5 md:grid-cols-2">
                      <Field label="Nama Sekolah" error={sekolahError.nama}>
                        <input
                          value={sekolah.nama}
                          onChange={(e) => setSekolah({ ...sekolah, nama: e.target.value })}
                          className={inputCls(!!sekolahError.nama)}
                        />
                      </Field>
                      <Field label="Nama BKK" error={sekolahError.bkk}>
                        <input
                          value={sekolah.bkk}
                          onChange={(e) => setSekolah({ ...sekolah, bkk: e.target.value })}
                          className={inputCls(!!sekolahError.bkk)}
                        />
                      </Field>
                      <Field label="Email BKK" error={sekolahError.email}>
                        <input
                          type="email"
                          value={sekolah.email}
                          onChange={(e) => setSekolah({ ...sekolah, email: e.target.value })}
                          className={inputCls(!!sekolahError.email)}
                        />
                      </Field>
                      <Field label="Telepon BKK">
                        <input
                          type="tel"
                          value={sekolah.telp}
                          onChange={(e) => setSekolah({ ...sekolah, telp: e.target.value })}
                          className={inputCls()}
                        />
                      </Field>
                      <div className="md:col-span-2">
                        <Field label="Alamat">
                          <textarea
                            rows={3}
                            value={sekolah.alamat}
                            onChange={(e) => setSekolah({ ...sekolah, alamat: e.target.value })}
                            className={`${inputCls()} h-auto resize-y py-3`}
                          />
                        </Field>
                      </div>
                    </div>

                    <SimpanBar
                      berhasil={tersimpan === "sekolah"}
                      saving={savingSection === "sekolah"}
                      feedback={feedback.sekolah}
                    />
                  </Section>
                </form>
              )}

              {/* Notifikasi */}
              {matchNotif && (
                <form onSubmit={simpanNotif}>
                  <Section
                    icon={BellRing}
                    title="Notifikasi"
                    desc="Pilih pemberitahuan yang ingin kamu terima di dashboard."
                  >
                    <ul className="divide-y divide-[#E8E9ED] rounded-xl border border-[#E8E9ED]">
                      {filteredNotifs.map((n) => (
                        <li key={n.key} className="flex items-center justify-between gap-6 px-5 py-4">
                          <div>
                            <p className="text-[14px] font-semibold text-[#181B21]">{n.judul}</p>
                            <p className="mt-0.5 text-[13px] text-[#666666]">{n.desc}</p>
                          </div>
                          <Toggle
                            aktif={Boolean(notif[n.key])}
                            label={n.judul}
                            onChange={() => setNotif((prev) => ({ ...prev, [n.key]: !prev[n.key] }))}
                          />
                        </li>
                      ))}
                    </ul>

                    <SimpanBar
                      berhasil={tersimpan === "notif"}
                      saving={savingSection === "notif"}
                      feedback={feedback.notif}
                    />
                  </Section>
                </form>
              )}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
