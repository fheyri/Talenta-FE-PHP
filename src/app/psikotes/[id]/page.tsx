"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useParams } from "next/navigation";
import { apiRequest } from "@/lib/backend";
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
  Info,
  FileText,
  ClipboardList,
  ListChecks,
  History,
  SquarePen,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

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

/* ============================ DATA DUMMY ============================ */
// Nanti ganti dengan data dari API backend berdasarkan id di URL.

const user = { nama: "Doni Subianto", inisial: "DN", role: "Super Admin" };

const mainMenu: { label: string; href: string; icon: LucideIcon; badge?: string }[] = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutGrid },
  { label: "Lowongan", href: "/lowongan", icon: Briefcase, badge: "99+" },
  { label: "Perusahaan", href: "/perusahaan", icon: Building2 },
  { label: "Tes Psikotes", href: "/psikotes", icon: Brain },
  { label: "Siswa", href: "/siswa", icon: Users },
  { label: "Alumni", href: "/alumni", icon: GraduationCap },
  { label: "Monitoring Karier", href: "/monitoring", icon: BarChart3 },
  { label: "Analytics", href: "/analytics", icon: Activity },
];

const systemMenu: { label: string; href: string; icon: LucideIcon }[] = [
  { label: "Manajemen Admin", href: "/admin", icon: Lock },
  { label: "Pengaturan", href: "/pengaturan", icon: Settings },
];

const tes = {
  judul: "Tes Kesiapan Kerja",
  deskripsi:
    "Evaluasi kesiapan kerja berdasarkan aspek sikap, kompetensi profesional, dan orientasi kerja.",
  aktif: true,
  percobaanGratis: 3,
  durasi: 120,
  totalSoal: 25,
  token: 3,
  dibuat: "12 Oktober 2026, 15:30 WIB",
  diperbarui: "12 Oktober 2026, 16:30 WIB",
  rentangSkoring: 4,
  totalPenyelesaian: 99,
  rataDurasi: 80,
};

type OpsiSoal = { id?: number; huruf: string; teks: string; skor: number };
type SoalTes = { id: number; pertanyaan?: string; teks?: string; options?: OpsiSoal[]; opsi?: OpsiSoal[] };
type RentangSkor = { id?: number; kategori: string; min_skor: number; max_skor: number; deskripsi?: string };
type RiwayatPsikotes = { id: number; nama: string; tipe: string; percobaan: number; status: string; skor?: number | null; hasil?: string | null; mulai: string };
type PsikotesDetailData = {
  id?: number | string;
  judul: string;
  deskripsi?: string;
  is_active?: boolean;
  gratis_percobaan?: number;
  durasi_menit?: number;
  jumlah_soal?: number;
  format_tes?: string;
  token_cost?: number;
  kategori?: string;
  jumlah_percobaan?: number;
  total_penyelesaian?: number;
  questions?: SoalTes[];
  result_ranges?: RentangSkor[];
  riwayat?: RiwayatPsikotes[];
};

// Warna badge skor: makin tinggi makin hijau, makin rendah makin merah
const warnaSkor: Record<number, string> = {
  4: "bg-green-100 text-green-700",
  3: "bg-[#EEF3FE] text-[#2E62EA]",
  2: "bg-yellow-50 text-yellow-500",
  1: "bg-red-100 text-red-500",
};

type TabKey = "info" | "soal" | "skor" | "riwayat";

const tabs: { key: TabKey; label: string; icon: LucideIcon }[] = [
  { key: "info", label: "Informasi Tes", icon: Info },
  { key: "soal", label: "Soal", icon: ClipboardList },
  { key: "skor", label: "Skor Jawaban", icon: ListChecks },
  { key: "riwayat", label: "Riwayat Hasil", icon: History },
];

/* ============================ SIDEBAR & TOPBAR ============================ */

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
    <a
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
    </a>
  );
}

function Sidebar() {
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
        <div className="leading-tight">
          <p className="text-xl font-bold text-[#181B21]">Talenta</p>
          <p className="text-sm text-[#666666]">SMKN 1 Cibinong</p>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto px-2 py-5">
        <p className="mb-3 px-5 text-[15px] text-[#666666]">Main menu</p>
        <div className="space-y-1">
          {mainMenu.map((m) => (
            <NavItem key={m.label} {...m} active={m.label === "Tes Psikotes"} />
          ))}
        </div>
        <p className="mb-3 mt-6 px-5 text-[15px] text-[#666666]">System</p>
        <div className="space-y-1">
          {systemMenu.map((m) => (
            <NavItem key={m.label} {...m} active={false} />
          ))}
        </div>
      </nav>

      <div className="mx-5 flex items-center gap-3 border-t border-[#E8E9ED] py-5">
        <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#2E62EA] text-base font-bold text-white ring-2 ring-[#DCE6FD]">
          {user.inisial}
        </div>
        <div className="flex-1 leading-tight">
          <p className="font-bold text-[#181B21]">{user.nama}</p>
          <p className="text-sm text-[#666666]">SMKN 1 Cibinong</p>
        </div>
        <button aria-label="Keluar" className="text-[#666666] hover:text-[#181B21]">
          <LogOut className="h-5 w-5" strokeWidth={1.75} />
        </button>
      </div>
    </aside>
  );
}

function Topbar() {
  const [tanggal, setTanggal] = useState("");

  useEffect(() => {
    const t = new Intl.DateTimeFormat("id-ID", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(new Date());
    setTanggal(t.replace(/^(\S+)/, "$1,"));
  }, []);

  return (
    <header className="flex h-[81px] shrink-0 items-center gap-5 border-b border-[#E8E9ED] bg-[#F6F7F8] px-8">
      <div className="relative max-w-[590px] flex-1">
        <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#666666]" />
        <input
          type="text"
          placeholder="Cari data siswa, lowongan, atau perusahaan ....."
          className="h-[52px] w-full rounded-lg border border-[#E8E9ED] bg-white pl-12 pr-4 text-[15px] text-[#181B21] placeholder:text-[#666666] focus:border-[#2E62EA] focus:outline-none focus:ring-2 focus:ring-[#DCE6FD]"
        />
      </div>

      <Link
        href="/lowongan/tambah"
        className="flex h-[52px] items-center gap-3 rounded-lg bg-[#2E62EA] px-7 text-[15px] font-semibold text-white transition-colors hover:bg-[#4276E8]"
      >
        <Plus className="h-5 w-5" strokeWidth={2.25} />
        Tambah Lowongan
      </Link>

      {/* <button
        aria-label="Notifikasi"
        className="relative flex h-[52px] w-[62px] items-center justify-center rounded-lg border border-[#E8E9ED] bg-white text-[#181B21] hover:bg-[#EEF3FE]"
      >
        <Bell className="h-6 w-6" strokeWidth={1.75} />
        <span className="absolute right-[18px] top-[13px] h-2.5 w-2.5 rounded-full bg-red-500 ring-2 ring-white" />
      </button> */}

      <div className="flex h-[52px] min-w-[240px] items-center gap-3 rounded-lg border border-[#E8E9ED] bg-white px-5 text-[15px] text-[#666666]">
        <Calendar className="h-5 w-5" strokeWidth={1.75} />
        <span>{tanggal}</span>
      </div>

      <div className="ml-auto flex items-center gap-3">
        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#2E62EA] text-lg font-bold text-white ring-2 ring-[#DCE6FD]">
          {user.inisial}
        </div>
        <div className="leading-tight">
          <p className="text-xl font-bold text-[#181B21]">{user.nama}</p>
          <span className="mt-1 inline-block rounded-full bg-[#DCE6FD] px-3 py-0.5 text-sm text-[#2E62EA]">
            {user.role}
          </span>
        </div>
      </div>
    </header>
  );
}

/* ============================ TAB: INFORMASI TES ============================ */

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="text-[12px] uppercase text-[#666666]">{label}</p>
      <div className="mt-1.5 text-[13px] font-bold text-[#181B21]">{children}</div>
    </div>
  );
}

function RingkasanItem({
  label,
  value,
  unit,
  note,
}: {
  label: string;
  value: number;
  unit?: string;
  note: string;
}) {
  return (
    <div className="flex items-center justify-between rounded-lg border border-[#E8E9ED] bg-[#EEF3FE]/60 px-3 py-3">
      <div className="leading-tight">
        <p className="text-[11px] uppercase text-[#666666]">{label}</p>
        <p className="mt-1.5 text-[18px] font-bold text-[#181B21]">
          {value}
          {unit && <span className="ml-1 text-[10px] font-normal text-[#666666]">{unit}</span>}
        </p>
        <p className="mt-1 text-[11px] text-[#666666]">{note}</p>
      </div>
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#DCE6FD] text-[#4276E8]">
        <SquarePen className="h-4 w-4" strokeWidth={1.75} />
      </span>
    </div>
  );
}

const HURUF = ["A", "B", "C", "D", "E"];
const WARNA_RANGE = ["bg-green-500", "bg-[#2E62EA]", "bg-amber-500", "bg-red-500"];

function TabInformasi({
  detail,
  ranges,
}: {
  detail: PsikotesDetailData;
  ranges: RentangSkor[];
}) {
  return (
    <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[1fr_370px]">
      {/* ===== Informasi Umum Tes ===== */}
      <section className="rounded-2xl border border-[#E8E9ED] bg-white px-4 py-5">
        <div className="flex items-center gap-3 px-1">
          <span className="flex h-7 w-7 items-center justify-center rounded-md bg-[#DCE6FD] text-[#2E62EA]">
            <FileText className="h-4 w-4" strokeWidth={1.75} />
          </span>
          <h2 className="text-[17px] font-bold text-[#181B21]">Informasi Umum Tes</h2>
        </div>

        <p className="mt-5 rounded-md bg-[#EEF3FE] px-4 py-3.5 text-[13px] text-[#666666]">
          {detail.deskripsi || "Belum ada deskripsi untuk tes psikotes ini."}
        </p>

        <p className="mt-4 flex items-center gap-3 rounded-md bg-[#EEF3FE] px-4 py-3 text-[13px] font-medium text-[#2E62EA]">
          <Info className="h-4 w-4 shrink-0" strokeWidth={1.75} />
          Tes ini dapat dikerjakan oleh siswa dan alumni melalui aplikasi TALENTA.
        </p>

        <div className="mt-6 grid grid-cols-1 gap-x-8 gap-y-6 px-1 sm:grid-cols-2">
          <Field label="Judul Tes">{detail.judul}</Field>
          <Field label="Status Tes">
            <span
              className={`inline-block rounded border px-2 py-0.5 text-[10px] font-semibold ${
                detail.is_active
                  ? "border-emerald-600 bg-green-50 text-emerald-700"
                  : "border-[#D9DBE1] bg-[#F6F7F8] text-[#666666]"
              }`}
            >
              {detail.is_active ? "Aktif" : "Nonaktif"}
            </span>
          </Field>

          <Field label="Percobaan Gratis">{detail.gratis_percobaan} Kali kesempatan pengerjaan</Field>
          <Field label="Durasi Pengerjaan">{detail.durasi_menit} MENIT</Field>

          <Field label="Total Soal Terdaftar">{detail.jumlah_soal} Soal {detail.format_tes || "Pilihan Ganda"}</Field>
          <Field label="Token per Percobaan">{detail.token_cost} Token</Field>

          <Field label="Kategori">{detail.kategori || "Minat & Bakat"}</Field>
          <Field label="Jumlah Percobaan Peserta">{detail.jumlah_percobaan ?? 0} Kali</Field>
        </div>
      </section>

      {/* ===== Ringkasan Konfigurasi ===== */}
      <aside className="rounded-2xl border border-[#E8E9ED] bg-white px-3 py-5">
        <h2 className="px-1 text-[15px] font-bold text-[#181B21]">Ringkasan Konfigurasi</h2>

        <div className="mt-3 space-y-3">
          <RingkasanItem label="Total Soal" value={detail.jumlah_soal ?? 0} note="Butir soal berbobot" />
          <RingkasanItem label="Rentang Skoring" value={ranges.length} note="Kategori kelulusan" />
          <RingkasanItem
            label="Total Penyelesaian"
            value={detail.total_penyelesaian ?? 0}
            note="Kali diselesaikan siswa / alumni"
          />
          <RingkasanItem
            label="Durasi Tes"
            value={detail.durasi_menit ?? 15}
            unit="Menit"
            note="Batas waktu pengerjaan"
          />
        </div>

        <h3 className="mt-6 px-1 text-[15px] font-bold text-[#181B21]">
          {ranges.length} Kategori Kelulusan
        </h3>
        <ul className="mt-3 space-y-2">
          {ranges.map((k, idx) => (
            <li
              key={k.id ?? k.kategori}
              className="flex items-center gap-3 rounded-md bg-[#EEF3FE]/70 px-3 py-2.5 text-[12px]"
            >
              <span className={`h-2 w-2 shrink-0 rounded-full ${WARNA_RANGE[idx % WARNA_RANGE.length]}`} />
              <span className="flex-1 font-medium text-[#181B21]">{k.kategori}</span>
              <span className="text-[10px] text-[#666666]">
                Skor {k.min_skor} - {k.max_skor}
              </span>
            </li>
          ))}
        </ul>
      </aside>
    </div>
  );
}

/* ============================ TAB: SOAL ============================ */

function TabSoal({ testId, questions }: { testId: string; questions: SoalTes[] }) {
  return (
    <div className="max-w-[880px] space-y-4">
      <section className="flex items-center justify-between rounded-xl border border-[#E8E9ED] bg-white px-4 py-3">
        <div className="flex items-center gap-3">
          <span className="flex h-7 w-7 items-center justify-center rounded-md bg-[#DCE6FD] text-[#2E62EA]">
            <ClipboardList className="h-4 w-4" strokeWidth={1.75} />
          </span>
          <h2 className="text-[17px] font-bold text-[#181B21]">Daftar Soal Terdaftar ({questions.length})</h2>
        </div>

        <Link
          href={`/psikotes/${testId}/edit`}
          className="flex h-[38px] items-center gap-2 rounded-md bg-[#DCE6FD] px-5 text-[13px] font-semibold text-[#2E62EA] transition-colors hover:bg-[#c9d9fb]"
        >
          <Plus className="h-4 w-4" strokeWidth={2.25} />
          Kelola / Edit Soal
        </Link>
      </section>

      {questions.map((s, i) => (
        <section key={s.id ?? i} className="rounded-xl border border-[#E8E9ED] bg-white px-3 py-3">
          <div className="flex items-center gap-3">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded bg-[#2E62EA] text-[13px] font-semibold text-white">
              {i + 1}
            </span>
            <p className="text-[14px] font-bold text-[#181B21]">{s.pertanyaan}</p>
          </div>

          <div className="mt-3 space-y-2.5">
            {(s.options ?? []).map((o, oi) => (
              <div key={o.id ?? oi} className="flex items-center gap-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-[#EEF3FE] text-[14px] font-semibold text-[#2E62EA]">
                  {HURUF[oi] ?? String.fromCharCode(65 + oi)}
                </span>
                <p className="flex-1 rounded-md border border-[#D9DBE1] bg-white px-3 py-2 text-[12px] text-[#181B21]">
                  {o.teks}
                </p>
                <span
                  className={`w-[58px] shrink-0 rounded-md py-1 text-center text-[11px] font-semibold ${
                    warnaSkor[o.skor] ?? "bg-[#F6F7F8] text-[#666666]"
                  }`}
                >
                  Skor : {o.skor}
                </span>
              </div>
            ))}
          </div>
        </section>
      ))}

      {questions.length === 0 && (
        <div className="rounded-xl border border-[#E8E9ED] bg-white px-6 py-16 text-center text-[14px] text-[#666666]">
          Belum ada soal. Klik Kelola / Edit Soal untuk menambahkan soal psikotes.
        </div>
      )}
    </div>
  );
}

function TabSkor({ ranges }: { ranges: RentangSkor[] }) {
  return (
    <div className="max-w-[780px] rounded-2xl border border-[#E8E9ED] bg-white p-6">
      <h2 className="text-[17px] font-bold text-[#181B21]">Aturan Rentang Skor &amp; Kategori Hasil</h2>
      <p className="mt-1 text-[13px] text-[#666666]">
        Kategori hasil otomatis diberikan kepada peserta mobile sesuai total akumulasi skor jawaban.
      </p>
      <div className="mt-5 space-y-3">
        {ranges.map((r, idx) => (
          <div
            key={r.id ?? idx}
            className="flex items-start justify-between gap-4 rounded-xl border border-[#E8E9ED] bg-[#EEF3FE]/40 p-4"
          >
            <div>
              <p className="text-[14px] font-bold text-[#181B21]">{r.kategori}</p>
              {r.deskripsi && <p className="mt-1 text-[12px] text-[#666666]">{r.deskripsi}</p>}
            </div>
            <span className="shrink-0 rounded-lg bg-[#DCE6FD] px-3 py-1.5 text-[12px] font-bold text-[#2E62EA]">
              Skor {r.min_skor} – {r.max_skor}
            </span>
          </div>
        ))}
        {ranges.length === 0 && (
          <p className="text-[13px] text-[#666666]">
            Belum ada rentang khusus; sistem menggunakan kategori persentase otomatis saat peserta submit.
          </p>
        )}
      </div>
    </div>
  );
}

function TabRiwayat({ riwayat }: { riwayat: RiwayatPsikotes[] }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-[#E8E9ED] bg-white">
      <table className="w-full text-left text-[13px]">
        <thead className="border-b border-[#E8E9ED] bg-[#EEF3FE]/60 text-[11px] uppercase text-[#181B21]">
          <tr>
            <th className="px-5 py-4">Nama Peserta</th>
            <th className="px-4 py-4">Tipe</th>
            <th className="px-4 py-4">Percobaan</th>
            <th className="px-4 py-4">Status</th>
            <th className="px-4 py-4">Skor</th>
            <th className="px-4 py-4">Kategori Hasil</th>
            <th className="px-4 py-4">Mulai</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#E8E9ED]">
          {riwayat.map((r) => (
            <tr key={r.id}>
              <td className="px-5 py-3.5 font-semibold text-[#181B21]">{r.nama}</td>
              <td className="px-4 py-3.5 text-[#666666]">{r.tipe}</td>
              <td className="px-4 py-3.5">Percobaan {r.percobaan}</td>
              <td className="px-4 py-3.5">{r.status}</td>
              <td className="px-4 py-3.5 font-bold text-[#2E62EA]">{r.skor ?? "-"}</td>
              <td className="px-4 py-3.5">{r.hasil ?? "Dalam pengerjaan"}</td>
              <td className="px-4 py-3.5 text-[#666666]">{r.mulai}</td>
            </tr>
          ))}
          {riwayat.length === 0 && (
            <tr>
              <td colSpan={7} className="px-6 py-12 text-center text-[#666666]">
                Belum ada peserta yang mengerjakan tes psikotes ini.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

/* ============================ HALAMAN ============================ */

export default function DetailPsikotesPage() {
  const params = useParams<{ id: string }>();
  const [tab, setTab] = useState<TabKey>("info");
  const [detail, setDetail] = useState<PsikotesDetailData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    apiRequest<{ data: PsikotesDetailData }>(`/admin/psikotes/${params.id}`)
      .then((res) => {
        if (active) setDetail(res.data);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [params.id]);

  const activeData = detail ?? {
    judul: tes.judul,
    deskripsi: tes.deskripsi,
    is_active: tes.aktif,
    gratis_percobaan: tes.percobaanGratis,
    durasi_menit: tes.durasi,
    jumlah_soal: tes.totalSoal,
    token_cost: tes.token,
    kategori: "Minat & Bakat",
    format_tes: "Pilihan Ganda",
    jumlah_percobaan: tes.totalPenyelesaian,
    total_penyelesaian: tes.totalPenyelesaian,
    questions: [],
    result_ranges: [],
    riwayat: [],
  };

  return (
    <div className="flex h-screen overflow-hidden bg-[#F6F7F8] font-sans text-[#181B21]">
      <Sidebar />

      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar />

        <main className="flex-1 overflow-y-auto px-10 py-8">
          <div className="flex items-start justify-between gap-4">
            <div>
              <Link href="/psikotes" className="text-[13px] font-medium text-[#2E62EA] hover:underline">
                &larr; Kembali ke Daftar Psikotes
              </Link>
              <h1 className="mt-2 text-[28px] font-bold text-[#181B21]">Detail Tes Psikotes</h1>
              <p className="mt-1 text-[13px] text-[#666666]">
                Detail konfigurasi, daftar soal, parameter skoring, dan riwayat pengerjaan peserta.
              </p>
            </div>
            <Link
              href={`/psikotes/${params.id}/edit`}
              className="mt-4 flex h-10 items-center gap-2 rounded-lg bg-[#2E62EA] px-5 text-[13px] font-semibold text-white hover:bg-[#4276E8]"
            >
              <SquarePen className="h-4 w-4" /> Edit Tes &amp; Soal
            </Link>
          </div>

          {loading ? (
            <div className="mt-8 rounded-xl border border-[#E8E9ED] bg-white p-8 text-[14px] text-[#666666]">
              Memuat detail tes psikotes...
            </div>
          ) : (
            <>
              <div className="mt-6 flex items-center gap-7">
                {tabs.map((t) => {
                  const Icon = t.icon;
                  const aktif = tab === t.key;
                  return (
                    <button
                      key={t.key}
                      onClick={() => setTab(t.key)}
                      className={`flex items-center gap-2 border-b-2 pb-2 text-[13px] font-semibold transition-colors ${
                        aktif
                          ? "border-[#2E62EA] text-[#2E62EA]"
                          : "border-transparent text-[#181B21] hover:text-[#2E62EA]"
                      }`}
                    >
                      <Icon className="h-4 w-4" strokeWidth={1.75} />
                      {t.label}
                    </button>
                  );
                })}
              </div>

              <div className="mt-5 pb-6">
                {tab === "info" && (
                  <TabInformasi detail={activeData} ranges={activeData.result_ranges ?? []} />
                )}
                {tab === "soal" && (
                  <TabSoal testId={params.id} questions={activeData.questions ?? []} />
                )}
                {tab === "skor" && <TabSkor ranges={activeData.result_ranges ?? []} />}
                {tab === "riwayat" && <TabRiwayat riwayat={activeData.riwayat ?? []} />}
              </div>
            </>
          )}
        </main>
      </div>
    </div>
  );
}