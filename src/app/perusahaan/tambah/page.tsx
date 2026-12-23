"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { motion, MotionConfig, type Variants } from "framer-motion";
import { getApiBaseUrl, getAuthHeaders, uploadCompanyDocument } from "@/lib/backend";
import { DokumenKerjaSamaField } from "@/components/dokumen-kerja-sama";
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
  ArrowLeft,
  Info,
  ChevronDown,
  Receipt,
} from "lucide-react";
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

// Kartu yang isinya (kolom form) ikut muncul berurutan
const naikKartu: Variants = {
  tersembunyi: { opacity: 0, y: 18 },
  tampil: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.5, ease: easeHalus, staggerChildren: 0.05, delayChildren: 0.15 },
  },
};

const baris: Variants = {
  tersembunyi: { opacity: 0, x: -12 },
  tampil: { opacity: 1, x: 0, transition: { duration: 0.35, ease: easeHalus } },
};

/* ============================ DATA & VALIDASI FORM ============================ */

const BIDANG = [
  "Teknologi Informasi",
  "Desain & Kreatif",
  "Manufaktur & Industri",
  "Perdagangan & Retail",
  "Keuangan & Perbankan",
  "Kesehatan",
  "Pendidikan",
  "Pariwisata & Perhotelan",
  "Logistik & Transportasi",
  "Lainnya",
];

type FormData = {
  namaPerusahaan: string;
  bidang: string;
  kota: string;
  website: string;
  status: string;
  alamat: string;
  picNama: string;
  picJabatan: string;
  picTelepon: string;
};

type Errors = Partial<Record<keyof FormData, string>>;

function validasi(v: FormData): Errors {
  const e: Errors = {};
  if (!v.namaPerusahaan.trim()) e.namaPerusahaan = "Nama perusahaan wajib diisi";
  if (!v.bidang) e.bidang = "Pilih bidang sektor industri";
  if (!v.kota.trim()) e.kota = "Kota / lokasi kantor wajib diisi";
  if (v.website.trim() && !/^https?:\/\/\S+\.\S+/i.test(v.website.trim()))
    e.website = "Format tidak valid, contoh: https://perusahaan.co.id";
  if (!v.alamat.trim()) e.alamat = "Alamat lengkap kantor wajib diisi";
  if (!v.picNama.trim()) e.picNama = "Nama narahubung wajib diisi";
  if (!v.picJabatan.trim()) e.picJabatan = "Jabatan wajib diisi";
  if (!/^[0-9+\-\s]{8,16}$/.test(v.picTelepon.trim()))
    e.picTelepon = "Nomor telepon / WhatsApp tidak valid";
  return e;
}

/* ============================ KOMPONEN FORM ============================ */

const inputClass = (error?: string) =>
  `h-[50px] w-full rounded-lg border bg-white px-4 text-[15px] text-[#181B21] placeholder:text-[#9AA0A6] focus:outline-none focus:ring-2 focus:ring-[#DCE6FD] ${
    error ? "border-red-400" : "border-[#E8E9ED] focus:border-[#2E62EA]"
  }`;

function Field({
  label,
  error,
  className = "",
  children,
}: {
  label: string;
  error?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <motion.label variants={baris} className={`block ${className}`}>
      <span className="mb-2 block text-[15px] font-medium text-[#181B21]">{label}</span>
      {children}
      {error && (
        <motion.span
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-1.5 block text-sm text-red-600"
        >
          {error}
        </motion.span>
      )}
    </motion.label>
  );
}

function FormPerusahaan({
  judul,
  form,
  errors,
  ubah,
}: {
  judul: string;
  form: FormData;
  errors: Errors;
  ubah: (k: keyof FormData, v: string) => void;
}) {
  return (
    <motion.section
      variants={naikKartu}
      className="rounded-2xl border border-[#E8E9ED] bg-white px-8 py-8 transition-shadow duration-300 hover:shadow-md"
    >
      <h2 className="flex items-center gap-3 text-[24px] font-bold text-[#181B21]">
        <Info className="h-7 w-7 text-[#2E62EA]" strokeWidth={1.75} />
        {judul}
      </h2>
      <p className="mt-2 text-[15px] text-[#666666]">
        Pastikan kelengkapan legalitas dan identitas kontak PIC valid untuk memudahkan verifikasi
        rekrutmen alumni & penempatan siswa.
      </p>

      {/* Informasi Data Perusahaan */}
      <h3 className="mt-9 text-[24px] font-bold text-[#2E62EA]">Informasi Data Perusahaan</h3>
      <div className="mt-4 grid grid-cols-1 gap-x-16 gap-y-5 lg:grid-cols-2">
        <Field label="Nama Resmi Perusahaan" error={errors.namaPerusahaan}>
          <input
            type="text"
            value={form.namaPerusahaan}
            onChange={(e) => ubah("namaPerusahaan", e.target.value)}
            placeholder="PT Teknologi Nusantara"
            className={inputClass(errors.namaPerusahaan)}
          />
        </Field>

        <Field label="Bidang Sektor Industri" error={errors.bidang}>
          <div className="relative">
            <select
              value={form.bidang}
              onChange={(e) => ubah("bidang", e.target.value)}
              className={`${inputClass(errors.bidang)} appearance-none pr-10 ${
                form.bidang ? "" : "text-[#9AA0A6]"
              }`}
            >
              <option value="">Pilih bidang industri</option>
              {BIDANG.map((b) => (
                <option key={b} value={b} className="text-[#181B21]">
                  {b}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#666666]" />
          </div>
        </Field>

        <Field label="Kota / Lokasi Kantor" error={errors.kota}>
          <input
            type="text"
            value={form.kota}
            onChange={(e) => ubah("kota", e.target.value)}
            placeholder="Contoh: Jakarta Selatan"
            className={inputClass(errors.kota)}
          />
        </Field>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <Field label="Website Resmi Perusahaan" error={errors.website}>
            <input
              type="text"
              value={form.website}
              onChange={(e) => ubah("website", e.target.value)}
              placeholder="https://www.teknologinusantara.co.id"
              className={inputClass(errors.website)}
            />
          </Field>

          <Field label="Status Kemitraan">
            <div className="relative">
              <select
                value={form.status}
                onChange={(e) => ubah("status", e.target.value)}
                className={`${inputClass()} appearance-none pr-10`}
              >
                <option value="Aktif">Aktif</option>
                <option value="Nonaktif">Nonaktif</option>
              </select>
              <ChevronDown className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#666666]" />
            </div>
          </Field>
        </div>

        <Field label="Alamat Lengkap Kantor" error={errors.alamat} className="lg:col-span-2">
          <textarea
            value={form.alamat}
            onChange={(e) => ubah("alamat", e.target.value)}
            placeholder="Jakarta Selatan ....."
            rows={3}
            className={`${inputClass(errors.alamat)} h-[110px] resize-none py-3`}
          />
        </Field>
      </div>

      {/* Narahubung */}
      <h3 className="mt-10 text-[24px] font-bold text-[#2E62EA]">Narahubung</h3>
      <div className="mt-4 grid grid-cols-1 gap-x-10 gap-y-5 md:grid-cols-3">
        <Field label="Nama Lengkap" error={errors.picNama}>
          <input
            type="text"
            value={form.picNama}
            onChange={(e) => ubah("picNama", e.target.value)}
            placeholder="Nama lengkap narahubung"
            className={inputClass(errors.picNama)}
          />
        </Field>

        <Field label="Jabatan" error={errors.picJabatan}>
          <input
            type="text"
            value={form.picJabatan}
            onChange={(e) => ubah("picJabatan", e.target.value)}
            placeholder="cth : HR Specialist"
            className={inputClass(errors.picJabatan)}
          />
        </Field>

        <Field label="Nomer Telepon / Whatsapp" error={errors.picTelepon}>
          <input
            type="tel"
            value={form.picTelepon}
            onChange={(e) => ubah("picTelepon", e.target.value)}
            placeholder="cth : 0892831827"
            className={inputClass(errors.picTelepon)}
          />
        </Field>
      </div>
    </motion.section>
  );
}

/* ============================ HALAMAN TAMBAH PERUSAHAAN ============================ */

const formKosong: FormData = {
  namaPerusahaan: "",
  bidang: "",
  kota: "",
  website: "",
  status: "Aktif",
  alamat: "",
  picNama: "",
  picJabatan: "",
  picTelepon: "",
};

export default function TambahPerusahaanPage() {
  const router = useRouter();
  const [form, setForm] = useState<FormData>(formKosong);
  const [errors, setErrors] = useState<Errors>({});
  const [menyimpan, setMenyimpan] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [submitErrorDetail, setSubmitErrorDetail] = useState("");

  // Dokumen kerja sama (1 file PDF): dipilih di form ini, diunggah setelah perusahaan tersimpan.
  const [fileDokumen, setFileDokumen] = useState<File | null>(null);
  // Setelah perusahaan berhasil dibuat, klik berikutnya hanya mengulang unggah dokumen (tidak membuat perusahaan ganda).
  const [tersimpan, setTersimpan] = useState(false);
  const [createdId, setCreatedId] = useState<number | string | null>(null);

  const ubah = (k: keyof FormData, v: string) => {
    setForm((f) => ({ ...f, [k]: v }));
    if (errors[k]) {
      setErrors((e) => {
        const baru = { ...e };
        delete baru[k];
        return baru;
      });
    }
  };

  const simpan = async (e: React.FormEvent) => {
    e.preventDefault();

    // Perusahaan sudah dibuat tetapi server tidak memberi ID: tidak ada yang bisa diulang.
    if (tersimpan && createdId === null) {
      router.push("/perusahaan");
      return;
    }

    if (!tersimpan) {
      const hasil = validasi(form);
      setErrors(hasil);
      if (Object.keys(hasil).length > 0) return;
    }

    setSubmitError("");
    setSubmitErrorDetail("");
    setMenyimpan(true);
    const apiUrl = getApiBaseUrl();

    try {
      let idPerusahaan = createdId;

      // 1) Buat perusahaan (dilewati jika sudah pernah berhasil dibuat)
      if (!tersimpan) {
        const res = await fetch(`${apiUrl}/companies`, {
          method: "POST",
          headers: getAuthHeaders({ "Content-Type": "application/json" }),
          body: JSON.stringify({
            nama: form.namaPerusahaan,
            industri: form.bidang,
            lokasi: form.kota,
            website: form.website,
            alamat: form.alamat,
            pic_nama: form.picNama,
            pic_jabatan: form.picJabatan,
            pic_telepon: form.picTelepon,
          }),
        });

        const respons = await res.json().catch(() => ({}));
        if (!res.ok) {
          setSubmitError(`Gagal menyimpan perusahaan (HTTP ${res.status}).`);
          setSubmitErrorDetail(
            String(
              respons?.message ||
                "Periksa kembali isian form serta pastikan MySQL dan server Laravel berjalan."
            )
          );
          return;
        }

        idPerusahaan = respons?.data?.id ?? respons?.id ?? respons?.company?.id ?? null;
        setTersimpan(true);
        setCreatedId(idPerusahaan);
      }

      // 2) Tanpa dokumen: selesai
      if (!fileDokumen) {
        router.push("/perusahaan");
        return;
      }

      if (idPerusahaan === null) {
        setSubmitError("Perusahaan tersimpan, tetapi server tidak mengirim ID perusahaan.");
        setSubmitErrorDetail(
          "Dokumen belum bisa diunggah otomatis. Buka perusahaan ini dari daftar, pilih Edit, lalu unggah dokumennya di sana."
        );
        return;
      }

      // 3) Unggah dokumen kerja sama
      try {
        await uploadCompanyDocument(idPerusahaan, fileDokumen);
        router.push("/perusahaan");
      } catch (err) {
        setSubmitError("Perusahaan berhasil disimpan, tetapi dokumen gagal diunggah.");
        setSubmitErrorDetail(
          `${err instanceof Error ? err.message : "Terjadi kesalahan saat mengunggah."} Klik tombol "Ulangi Unggah Dokumen" untuk mencoba lagi, atau lewati dan unggah nanti lewat menu Edit perusahaan.`
        );
      }
    } catch (err: unknown) {
      console.error("Gagal simpan perusahaan:", err);
      const msg = err instanceof Error ? err.message : String(err);
      const isNetworkError =
        err instanceof TypeError ||
        /failed to fetch|networkerror|err_connection|load failed/i.test(msg);
      if (isNetworkError) {
        setSubmitError(`Tidak dapat terhubung ke server backend (${apiUrl}).`);
        setSubmitErrorDetail(
          "Penyebab: Server Laravel belum menyala atau port 8000 tertutup. Pastikan MySQL di XAMPP aktif, lalu jalankan 'php artisan serve --host=0.0.0.0 --port=8000' di folder talenta-api."
        );
      } else {
        setSubmitError(msg || "Terjadi kesalahan saat menyimpan perusahaan.");
        setSubmitErrorDetail("");
      }
    } finally {
      setMenyimpan(false);
    }
  };

  const labelTombol = menyimpan
    ? "Menyimpan..."
    : tersimpan && createdId === null
      ? "Kembali ke Daftar"
      : tersimpan
        ? "Ulangi Unggah Dokumen"
        : "Tambah Perusahaan";

  return (
    <AdminShell>
      <motion.div variants={wadah} initial="tersembunyi" animate="tampil">
        <motion.div variants={naik}>
          <Link
            href="/perusahaan"
            className="inline-flex items-center gap-3 text-[15px] font-medium text-[#2E62EA] hover:underline"
          >
            <ArrowLeft className="h-5 w-5" />
            Batal dan Kembali
          </Link>

          <h1 className="mt-7 text-[34px] font-bold text-[#181B21]">Tambah Perusahaan</h1>
        </motion.div>

        <form onSubmit={simpan} noValidate className="mt-7">
          {/* Setelah perusahaan berhasil dibuat, isian dikunci agar tidak membingungkan saat mengulang unggah dokumen */}
          <fieldset disabled={tersimpan} className="min-w-0 border-0 p-0">
            <FormPerusahaan
              judul="Tambah Data Perusahaan ( DUDI )"
              form={form}
              errors={errors}
              ubah={ubah}
            />
          </fieldset>

          <motion.div variants={naik} className="mt-6">
            <DokumenKerjaSamaField
              file={fileDokumen}
              onFileChange={setFileDokumen}
              disabled={menyimpan}
            />
          </motion.div>

          {submitError && (
            <div className="mt-6 rounded-xl border border-red-200 bg-red-50 px-5 py-4">
              <p className="text-[14px] font-semibold text-red-700">{submitError}</p>
              {submitErrorDetail && (
                <p className="mt-1 text-[13px] leading-relaxed text-red-600">
                  {submitErrorDetail}
                </p>
              )}
            </div>
          )}

          <motion.div variants={naik} className="mt-8 flex flex-wrap items-center justify-end gap-4">
            {tersimpan && createdId !== null && (
              <Link
                href="/perusahaan"
                className="text-[15px] font-medium text-[#2E62EA] hover:underline"
              >
                Lewati dan kembali ke daftar
              </Link>
            )}
            <motion.button
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.97 }}
              type="submit"
              disabled={menyimpan}
              className="flex h-[54px] items-center gap-3 rounded-lg bg-[#2E62EA] px-8 text-[16px] font-semibold text-white transition-colors hover:bg-[#4276E8] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Plus className="h-5 w-5" strokeWidth={2.25} />
              {labelTombol}
            </motion.button>
          </motion.div>
        </form>
      </motion.div>
    </AdminShell>
  );
}