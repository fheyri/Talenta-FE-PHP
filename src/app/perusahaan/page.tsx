"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, MotionConfig, type Variants } from "framer-motion";
import {
  apiRequest,
  downloadCompanyDocument,
  fetchCompanyDocumentMap,
  getApiBaseUrl,
  openCompanyDocument,
  type BackendCompanyDocument,
  type BackendCompanyRecord,
} from "@/lib/backend";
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
  Calendar,
  CheckCircle2,
  MoreVertical,
  ArrowLeft,
  ArrowRight,
  Receipt,
  FileText,
  Eye,
  Download,
  Loader2,
} from "lucide-react";
import { BulkImportModal } from "@/components/bulk-import-modal";
import { ThemeToggle } from "@/components/theme-toggle";
import type { LucideIcon } from "lucide-react";

/*
  COLOR PALETTE (dipakai sebagai class Tailwind di bawah)
  #2E62EA  Tombol utama, card utama, active state
  #4276E8  Highlight, icon, elemen interaktif
  #6F94EE  Gradient / secondary element
  #DCE6FD  Background card, selected state
  #EEF3FE  Background section / subtle highlight
  #F6F7F8  Background utama dashboard
  #181B21  Heading dan teks utama
  #666666  Deskripsi / secondary text
  #E8E9ED  Border dan divider
*/

/* ============================ LAYOUT: SIDEBAR + TOPBAR ============================ */

type MenuItem = { label: string; href: string; icon: LucideIcon; badge?: string };

const mainMenu: MenuItem[] = [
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

const systemMenu: MenuItem[] = [
  { label: "Manajemen Admin", href: "/admin", icon: Lock },
  { label: "Pengaturan", href: "/pengaturan", icon: Settings },
];

function NavItem({ item, active }: { item: MenuItem; active: boolean }) {
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      className={`group flex items-center gap-3 rounded-lg px-4 py-3 text-[15px] font-medium transition-all duration-200 hover:translate-x-1 ${
        active ? "bg-[#DCE6FD] text-[#2E62EA]" : "text-[#181B21] hover:bg-[#DCE6FD]/60"
      }`}
    >
      <Icon
        className={`h-5 w-5 transition-transform duration-200 group-hover:scale-110 ${active ? "text-[#2E62EA]" : "text-[#666666]"}`}
        strokeWidth={1.75}
      />
      <span className="flex-1">{item.label}</span>
      {item.badge && (
        <span className="rounded-full bg-[#DCE6FD] px-2 py-0.5 text-xs font-semibold text-[#2E62EA]">
          {item.badge}
        </span>
      )}
    </Link>
  );
}

function Sidebar() {
  const pathname = usePathname();
  const isActive = (href: string) => pathname === href || pathname.startsWith(href + "/");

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
            <NavItem key={m.label} item={m} active={isActive(m.href)} />
          ))}
        </div>

        <p className="mb-3 mt-6 px-5 text-[15px] text-[#666666]">System</p>
        <div className="space-y-1">
          {systemMenu.map((m) => (
            <NavItem key={m.label} item={m} active={isActive(m.href)} />
          ))}
        </div>
      </nav>

      <div className="mx-5 flex items-center gap-3 border-t border-[#E8E9ED] py-5">
        <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#2E62EA] text-base font-bold text-white ring-2 ring-[#DCE6FD]">
          FA
        </div>
        <div className="flex-1 leading-tight">
          <p className="font-bold text-[#181B21]">Fachry Ahmad</p>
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
    setTanggal(t.replace(/^([^\s,]+),?\s*/, "$1, "));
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
        className="flex h-[52px] items-center gap-3 rounded-lg bg-[#2E62EA] px-7 text-[15px] font-semibold text-white transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#4276E8] hover:shadow-md active:scale-[0.98]"
      >
        <Plus className="h-5 w-5" strokeWidth={2.25} />
        Tambah Lowongan
      </Link>

      <ThemeToggle />

      <div className="flex h-[52px] min-w-[240px] items-center gap-3 rounded-lg border border-[#E8E9ED] bg-white px-5 text-[15px] text-[#666666]">
        <Calendar className="h-5 w-5" strokeWidth={1.75} />
        <span>{tanggal}</span>
      </div>

      <div className="ml-auto flex items-center gap-3">
        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#2E62EA] text-lg font-bold text-white ring-2 ring-[#DCE6FD]">
          FA
        </div>
        <div className="leading-tight">
          <p className="text-xl font-bold text-[#181B21]">Fachry Ahmad</p>
          <span className="mt-1 inline-block rounded-full bg-[#DCE6FD] px-3 py-0.5 text-sm text-[#2E62EA]">
            Super Admin
          </span>
        </div>
      </div>
    </header>
  );
}

function AdminShell({ children }: { children: React.ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <div className="flex h-screen overflow-hidden bg-[#F6F7F8] font-sans text-[#181B21]">
        <Sidebar />
        <div className="flex min-w-0 flex-1 flex-col">
          <Topbar />
          <main className="flex-1 overflow-y-auto px-10 py-10">{children}</main>
        </div>
      </div>
    </MotionConfig>
  );
}

/* ============================ ANIMASI ============================ */
// Memakai framer-motion (sudah terpasang di project, dipakai juga di halaman login).
// Otomatis menyesuaikan dengan pengaturan "kurangi animasi" di perangkat (lihat MotionConfig di AdminShell).

const easeHalus: [number, number, number, number] = [0.22, 1, 0.36, 1];

// Kontainer: anak-anaknya muncul satu per satu
const wadah: Variants = {
  tersembunyi: {},
  tampil: { transition: { staggerChildren: 0.07, delayChildren: 0.05 } },
};

// Elemen muncul dari bawah sambil memudar masuk
const naik: Variants = {
  tersembunyi: { opacity: 0, y: 18 },
  tampil: { opacity: 1, y: 0, transition: { duration: 0.5, ease: easeHalus } },
};

// Untuk baris tabel / daftar
const wadahBaris: Variants = {
  tersembunyi: {},
  tampil: { transition: { staggerChildren: 0.045, delayChildren: 0.15 } },
};

const baris: Variants = {
  tersembunyi: { opacity: 0, x: -12 },
  tampil: { opacity: 1, x: 0, transition: { duration: 0.35, ease: easeHalus } },
};

// Angka yang menghitung naik dari 0 saat halaman dibuka
function AngkaNaik({ nilai }: { nilai: string }) {
  const target = Number(nilai.replace(/\D/g, ""));
  const [tampil, setTampil] = useState(0);

  useEffect(() => {
    const kurangiGerak = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const durasi = kurangiGerak ? 0 : 1000;
    const mulai = performance.now();
    let frame = 0;

    const tick = (sekarang: number) => {
      const p = durasi === 0 ? 1 : Math.min((sekarang - mulai) / durasi, 1);
      const halus = 1 - Math.pow(1 - p, 3);
      setTampil(Math.round(target * halus));
      if (p < 1) frame = requestAnimationFrame(tick);
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target]);

  return <>{new Intl.NumberFormat("id-ID").format(tampil)}</>;
}

/* ============================ TOMBOL PILIHAN PERIODE ============================ */

function Segmented({
  options,
  value,
  onChange,
}: {
  options: string[];
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div className="flex rounded-lg border border-[#E8E9ED] bg-[#F6F7F8] p-1">
      {options.map((opt) => (
        <button
          key={opt}
          onClick={() => onChange(opt)}
          className={`rounded-md px-5 py-2 text-[15px] font-medium transition-all active:scale-95 ${
            value === opt
              ? "bg-white text-[#2E62EA] shadow-sm"
              : "text-[#666666] hover:text-[#181B21]"
          }`}
        >
          {opt}
        </button>
      ))}
    </div>
  );
}

/* ============================ DATA DUMMY ============================ */
// Nanti ganti dengan data dari API backend.

type Perusahaan = {
  id: number;
  nama: string;
  kode: string;
  terverifikasi: boolean;
  bidang: string;
  lokasi: string;
  jumlahLowongan: number;
  aktif: boolean;
  lowonganAktif: number;
};

const contoh = [
  { nama: "PT Teknologi Nusantara", bidang: "Teknologi Informasi", lokasi: "Jakarta Selatan" },
  { nama: "PT Kreasi Digital", bidang: "Teknologi Informasi", lokasi: "Jakarta Selatan" },
  { nama: "Studio Kreatif Indonesia", bidang: "Desain & Kreatif", lokasi: "Jakarta Pusat" },
  { nama: "PT Astra Graphia IT", bidang: "Teknologi Informasi", lokasi: "Surabaya" },
  { nama: "PT Mitra Solusi Solusindo", bidang: "Teknologi Informasi", lokasi: "Semarang" },
];

const semuaPerusahaan: Perusahaan[] = Array.from({ length: 50 }, (_, i) => {
  const c = contoh[i % contoh.length];
  return {
    id: i + 1,
    nama: c.nama,
    kode: `0123-2026-${String(i + 1).padStart(3, "0")}`,
    terverifikasi: true,
    bidang: c.bidang,
    lokasi: c.lokasi,
    jumlahLowongan: 12,
    aktif: true,
    lowonganAktif: 3,
  };
});

const PER_HALAMAN = 10;

const stats = [
  {
    title: "TOTAL PERUSAHAAN",
    value: "50",
    note: "Terdaftar di BKK",
    dot: "bg-[#2E62EA]",
    noteColor: "text-[#666666]",
    icon: Briefcase,
    iconBox: "bg-[#DCE6FD] text-[#2E62EA]",
  },
  {
    title: "PERUSAHAAN AKTIF",
    value: "50",
    note: "Status Aktif Di Kemitraan",
    dot: "bg-green-600",
    noteColor: "text-green-600",
    icon: CheckCircle2,
    iconBox: "bg-green-50 text-green-600",
  },
  {
    title: "Lowongan Aktif",
    value: "50",
    note: "Memiliki Kuota Siswa / Alumni",
    dot: "bg-[#2E62EA]",
    noteColor: "text-[#666666]",
    icon: Briefcase,
    iconBox: "bg-[#DCE6FD] text-[#2E62EA]",
  },
  {
    title: "Perusahaan Baru",
    value: "50",
    note: "Bulan Ini",
    dot: "bg-amber-700",
    noteColor: "text-amber-800",
    icon: CheckCircle2,
    iconBox: "bg-amber-100 text-amber-600",
  },
];

/* ============================ KOMPONEN ============================ */

function buatDaftarHalaman(sekarang: number, total: number): (number | "...")[] {
  if (total <= 6) return Array.from({ length: total }, (_, i) => i + 1);
  if (sekarang <= 3) return [1, 2, 3, "...", total];
  if (sekarang >= total - 2) return [1, "...", total - 2, total - 1, total];
  return [1, "...", sekarang - 1, sekarang, sekarang + 1, "...", total];
}

function RowMenu({ id, onHapus }: { id: number; onHapus: () => void }) {
  const [buka, setBuka] = useState(false);

  return (
    <div className="relative inline-block">
      <button
        aria-label="Menu aksi"
        onClick={() => setBuka((b) => !b)}
        className="rounded-md p-1 text-[#181B21] hover:bg-[#EEF3FE]"
      >
        <MoreVertical className="h-5 w-5" />
      </button>

      {buka && (
        <>
          {/* klik di luar menu untuk menutup */}
          <button
            aria-label="Tutup menu"
            className="fixed inset-0 z-10 cursor-default"
            onClick={() => setBuka(false)}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: -4 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.15 }}
            className="absolute right-0 z-20 mt-1 w-40 origin-top-right overflow-hidden rounded-lg border border-[#E8E9ED] bg-white py-1 shadow-lg"
          >
            <Link
              href={`/perusahaan/${id}`}
              className="block px-4 py-2.5 text-[15px] text-[#181B21] hover:bg-[#EEF3FE]"
            >
              Lihat Detail
            </Link>
            <Link
              href={`/perusahaan/${id}/edit`}
              className="block px-4 py-2.5 text-[15px] text-[#181B21] hover:bg-[#EEF3FE]"
            >
              Edit
            </Link>
            <button
              onClick={() => {
                setBuka(false);
                onHapus();
              }}
              className="block w-full px-4 py-2.5 text-left text-[15px] text-red-600 hover:bg-red-50"
            >
              Hapus
            </button>
          </motion.div>
        </>
      )}
    </div>
  );
}

/* ============================ HALAMAN ============================ */

export default function PerusahaanPage() {
  const [periode, setPeriode] = useState("Bulan ini");
  const [data, setData] = useState<Perusahaan[]>([]);
  const [loading, setLoading] = useState(true);
  const [halaman, setHalaman] = useState(1);
  const [importOpen, setImportOpen] = useState(false);

  // Dokumen kerja sama per perusahaan: { [idPerusahaan]: info }. Hanya admin yang bisa memuatnya.
  const [dokumen, setDokumen] = useState<Record<number, BackendCompanyDocument>>({});
  const [dokumenError, setDokumenError] = useState("");
  const [dokumenSibuk, setDokumenSibuk] = useState<number | null>(null);

  const loadCompanies = useCallback(async () => {
    try {
      const res = await apiRequest<{ data: BackendCompanyRecord[] }>("/companies");
      if (res.data && Array.isArray(res.data) && res.data.length > 0) {
        const mapped: Perusahaan[] = res.data.map((c) => ({
          id: c.id,
          nama: c.nama || c.name || "Perusahaan Mitra",
          kode: `0123-2026-${String(c.id).padStart(3, "0")}`,
          terverifikasi: true,
          bidang: c.industri || c.industry || "Teknologi Informasi",
          lokasi: c.lokasi || c.location || "Jakarta",
          jumlahLowongan: c.open_jobs_count || c.jumlah_lowongan || 0,
          aktif: true,
          lowonganAktif: c.open_jobs_count || c.jumlah_lowongan || 0,
        }));
        setData(mapped);
      } else {
        setData(semuaPerusahaan);
      }
    } catch (err) {
      console.error("Gagal load perusahaan:", err);
      setData(semuaPerusahaan);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCompanies();
  }, [loadCompanies]);

  useEffect(() => {
    fetchCompanyDocumentMap()
      .then(setDokumen)
      .catch(() => setDokumen({})); // jika backend belum punya endpoint dokumen, kolom tampil "Belum ada"
  }, []);

  const lihatDokumen = async (id: number) => {
    setDokumenError("");
    const tab = window.open("", "_blank"); // dibuka dulu agar tidak diblokir popup blocker
    setDokumenSibuk(id);
    try {
      await openCompanyDocument(id, dokumen[id], tab);
    } catch (err) {
      tab?.close();
      setDokumenError(err instanceof Error ? err.message : "Gagal membuka dokumen.");
    } finally {
      setDokumenSibuk(null);
    }
  };

  const unduhDokumen = async (id: number) => {
    setDokumenError("");
    setDokumenSibuk(id);
    try {
      await downloadCompanyDocument(id, dokumen[id]);
    } catch (err) {
      setDokumenError(err instanceof Error ? err.message : "Gagal mengunduh dokumen.");
    } finally {
      setDokumenSibuk(null);
    }
  };

  const totalHalaman = Math.max(1, Math.ceil(data.length / PER_HALAMAN));
  const awal = (halaman - 1) * PER_HALAMAN;
  const tampil = data.slice(awal, awal + PER_HALAMAN);

  const hapus = async (id: number, nama: string) => {
    if (window.confirm(`Hapus ${nama}?`)) {
      try {
        const apiUrl = getApiBaseUrl();
        await fetch(`${apiUrl}/companies/${id}`, { method: "DELETE" });
      } catch (e) {
        console.error("Gagal hapus dari API:", e);
      }
      const sisa = data.filter((p) => p.id !== id);
      setData(sisa);
      setHalaman((h) => Math.min(h, Math.max(1, Math.ceil(sisa.length / PER_HALAMAN))));
    }
  };

  return (
    <AdminShell>
      <motion.div variants={wadah} initial="tersembunyi" animate="tampil">
        {/* Judul */}
        <motion.div variants={naik} className="flex flex-wrap items-start justify-between gap-x-8 gap-y-5">
          <div className="min-w-0 max-w-[620px]">
            <h1 className="text-[34px] font-bold text-[#181B21]">Perusahaan</h1>
            <p className="mt-2 text-[15px] leading-relaxed text-[#666666]">
              Kelola data perusahaan yang menjadi sumber informasi lowongan di TALENTA.
            </p>
          </div>

          {/* Sisi kanan: tombol aksi di atas, filter periode di bawah, keduanya rata kanan */}
          <div className="ml-auto flex flex-col items-end gap-4">
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => setImportOpen(true)}
                className="flex h-[52px] items-center gap-2.5 whitespace-nowrap rounded-lg border border-[#2E62EA]/35 bg-[#EEF3FE] px-5 text-[15px] font-semibold text-[#2E62EA] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#DCE6FD] active:scale-[0.98]"
              >
                <FileText className="h-5 w-5" strokeWidth={2} />
                Generate Word / Excel
              </button>
              <Link
                href="/perusahaan/tambah"
                className="flex h-[52px] items-center gap-3 whitespace-nowrap rounded-lg bg-[#2E62EA] px-7 text-[15px] font-semibold text-white transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#4276E8] hover:shadow-md active:scale-[0.98]"
              >
                <Plus className="h-5 w-5" strokeWidth={2.25} />
                Tambah Perusahaan
              </Link>
            </div>
            <Segmented
              options={["Bulan ini", "Bulan lalu", "Tahun 2026"]}
              value={periode}
              onChange={setPeriode}
            />
          </div>
        </motion.div>

        {/* 4 kartu */}
        <div className="mt-9 grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-4">
          {stats
            .map((s, idx) => {
              const totalOpenJobs = data.reduce((acc, p) => acc + (p.lowonganAktif || 0), 0);
              const val =
                idx === 0
                  ? String(data.length)
                  : idx === 1
                    ? String(data.filter((p) => p.aktif).length)
                    : idx === 2
                      ? String(totalOpenJobs)
                      : String(data.length);
              return { ...s, value: loading ? s.value : val };
            })
            .map((s) => {
            const Icon = s.icon;
            return (
              <motion.div
                key={s.title}
                variants={naik}
                whileHover={{ y: -6, transition: { duration: 0.2 } }}
                className="group rounded-2xl border border-[#E8E9ED] bg-white px-6 py-5 shadow-sm transition-[box-shadow,border-color] duration-300 hover:border-[#6F94EE] hover:shadow-lg"
              >
                <p className="text-[15px] text-[#666666]">{s.title}</p>
                <div className="mt-4 flex items-center justify-between">
                  <p className="text-[34px] font-bold leading-none text-[#181B21]">
                    <AngkaNaik nilai={s.value} />
                  </p>
                  <span
                    className={`flex h-11 w-11 items-center justify-center rounded-lg transition-transform duration-300 group-hover:rotate-6 group-hover:scale-110 ${s.iconBox}`}
                  >
                    <Icon className="h-5 w-5" strokeWidth={1.75} />
                  </span>
                </div>
                <p className={`mt-3 flex items-center gap-2 text-[15px] ${s.noteColor}`}>
                  <span className={`h-2 w-2 rounded-full ${s.dot}`} />
                  {s.note}
                </p>
              </motion.div>
            );
          })}
        </div>

        {dokumenError && (
          <div className="mt-6 rounded-xl border border-red-200 bg-red-50 px-5 py-3 text-[14px] text-red-700">
            {dokumenError}
          </div>
        )}

        {/* Tabel */}
        <motion.section
          variants={naik}
          className="mt-9 overflow-hidden rounded-2xl border border-[#E8E9ED] bg-white"
        >
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1100px] text-left text-[15px]">
              <thead>
                <tr className="border-b border-[#E8E9ED] bg-[#EEF3FE]/50 text-[#181B21]">
                  <th className="px-8 py-5 font-bold">Perusahaan</th>
                  <th className="px-4 py-5 font-bold">Bidang</th>
                  <th className="px-4 py-5 font-bold">LOKASI</th>
                  <th className="px-4 py-5 text-center font-bold">Jumlah Lowongan</th>
                  <th className="px-4 py-5 text-center font-bold">STATUS</th>
                  <th className="px-4 py-5 text-center font-bold">Lowongan Aktif</th>
                  <th className="px-4 py-5 text-center font-bold">Dokumen Kerja Sama</th>
                  <th className="px-8 py-5 text-center font-bold">AKSI</th>
                </tr>
              </thead>
              {/* key={halaman}: baris muncul ulang dengan animasi setiap pindah halaman */}
              <motion.tbody key={halaman} variants={wadahBaris} initial="tersembunyi" animate="tampil">
                {tampil.map((p) => (
                  <motion.tr
                    key={p.id}
                    variants={baris}
                    className="group border-b border-[#E8E9ED] transition-colors duration-200 last:border-b-0 hover:bg-[#EEF3FE]/60"
                  >
                    <td className="px-8 py-6">
                      <p className="font-bold text-[#181B21] transition-colors group-hover:text-[#2E62EA]">
                        {p.nama}
                      </p>
                      <p className="mt-1 text-sm text-[#666666]">
                        ID : {p.kode}
                        {p.terverifikasi && " • Terverifikasi"}
                      </p>
                    </td>
                    <td className="px-4 py-6">
                      <span className="inline-block whitespace-nowrap rounded-md bg-[#DCE6FD] px-3.5 py-2 text-sm font-semibold text-[#2E62EA]">
                        {p.bidang}
                      </span>
                    </td>
                    <td className="px-4 py-6 text-[#666666]">{p.lokasi}</td>
                    <td className="px-4 py-6 text-center text-[#666666]">{p.jumlahLowongan}</td>
                    <td className="px-4 py-6 text-center">
                      <span
                        className={`inline-block rounded-md border px-4 py-1.5 font-medium ${
                          p.aktif
                            ? "border-green-300 bg-green-50 text-green-700"
                            : "border-[#E8E9ED] bg-[#F6F7F8] text-[#666666]"
                        }`}
                      >
                        {p.aktif ? "Aktif" : "Nonaktif"}
                      </span>
                    </td>
                    <td className="px-4 py-6 text-center">
                      <span className="inline-block whitespace-nowrap rounded-md border border-green-300 bg-green-50 px-4 py-1.5 font-medium text-green-700">
                        {p.lowonganAktif} Aktif
                      </span>
                    </td>
                    <td className="px-4 py-6 text-center">
                      {dokumen[p.id] ? (
                        <div className="flex items-center justify-center gap-2">
                          <button
                            type="button"
                            onClick={() => lihatDokumen(p.id)}
                            disabled={dokumenSibuk === p.id}
                            title={dokumen[p.id].nama_file || "Dokumen kerja sama"}
                            className="flex h-9 items-center gap-1.5 rounded-md border border-[#2E62EA]/35 bg-[#EEF3FE] px-3 text-sm font-semibold text-[#2E62EA] transition-colors hover:bg-[#DCE6FD] disabled:opacity-60"
                          >
                            {dokumenSibuk === p.id ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <Eye className="h-4 w-4" />
                            )}
                            Lihat
                          </button>
                          <button
                            type="button"
                            onClick={() => unduhDokumen(p.id)}
                            disabled={dokumenSibuk === p.id}
                            aria-label={`Unduh dokumen ${p.nama}`}
                            className="flex h-9 w-9 items-center justify-center rounded-md border border-[#E8E9ED] text-[#181B21] transition-colors hover:bg-[#EEF3FE] disabled:opacity-60"
                          >
                            <Download className="h-4 w-4" />
                          </button>
                        </div>
                      ) : (
                        <span className="text-sm text-[#9AA0A6]">Belum ada</span>
                      )}
                    </td>
                    <td className="px-8 py-6 text-center">
                      <RowMenu id={p.id} onHapus={() => hapus(p.id, p.nama)} />
                    </td>
                  </motion.tr>
                ))}

                {tampil.length === 0 && (
                  <tr>
                    <td colSpan={8} className="px-8 py-14 text-center text-[#666666]">
                      Belum ada data perusahaan. Klik <b>Tambah Perusahaan</b> untuk menambahkan.
                    </td>
                  </tr>
                )}
              </motion.tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#E8E9ED] px-8 py-5">
            <p className="text-[17px] font-bold text-[#181B21]">
              Menampilkan {data.length === 0 ? 0 : awal + 1}-{Math.min(awal + PER_HALAMAN, data.length)} dari{" "}
              {data.length} Perusahaan
            </p>

            <div className="flex items-center gap-3">
              <motion.button
                whileTap={{ scale: 0.94 }}
                onClick={() => setHalaman((h) => Math.max(1, h - 1))}
                disabled={halaman === 1}
                className="flex h-11 items-center gap-2 rounded-lg border border-[#E8E9ED] px-5 text-[15px] font-medium text-[#181B21] transition-colors hover:bg-[#EEF3FE] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <ArrowLeft className="h-4 w-4" /> Previous
              </motion.button>

              {buatDaftarHalaman(halaman, totalHalaman).map((h, i) =>
                h === "..." ? (
                  <span key={`titik-${i}`} className="px-2 text-xl font-bold text-[#181B21]">
                    •••
                  </span>
                ) : (
                  <motion.button
                    key={h}
                    whileTap={{ scale: 0.9 }}
                    onClick={() => setHalaman(h)}
                    className={`h-11 w-11 rounded-lg border text-[15px] font-medium transition-colors ${
                      h === halaman
                        ? "border-[#2E62EA] bg-[#2E62EA] text-white"
                        : "border-[#E8E9ED] text-[#181B21] hover:bg-[#EEF3FE]"
                    }`}
                  >
                    {h}
                  </motion.button>
                )
              )}

              <motion.button
                whileTap={{ scale: 0.94 }}
                onClick={() => setHalaman((h) => Math.min(totalHalaman, h + 1))}
                disabled={halaman === totalHalaman}
                className="flex h-11 items-center gap-2 rounded-lg border border-[#E8E9ED] px-5 text-[15px] font-medium text-[#181B21] transition-colors hover:bg-[#EEF3FE] disabled:cursor-not-allowed disabled:opacity-50"
              >
                Next <ArrowRight className="h-4 w-4" />
              </motion.button>
            </div>
          </div>
        </motion.section>
      </motion.div>

      <BulkImportModal
        open={importOpen}
        mode="company"
        onClose={() => setImportOpen(false)}
        onSuccess={loadCompanies}
      />
    </AdminShell>
  );
}