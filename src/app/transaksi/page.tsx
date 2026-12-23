"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { apiRequest } from "@/lib/backend";
import { useCurrentAdminUser } from "@/lib/auth-user";
import { ThemeToggle } from "@/components/theme-toggle";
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
  Receipt,
  CheckCircle2,
  Wallet,
  RotateCcw,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  X,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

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

type TransactionItem = {
  id: number;
  trx_code: string;
  order_id: string;
  user_id: number;
  user_code: string;
  user_name: string;
  user_email: string;
  user_role: string;
  package_name: string;
  jumlah_token: number;
  amount: number;
  status: "paid" | "pending" | "failed" | "expired" | "cancelled" | string;
  payment_type: string;
  gateway_transaction_id: string;
  created_at: string | null;
  paid_at: string | null;
};

type TransactionSummary = {
  total_transaksi: number;
  transaksi_berhasil: number;
  nominal_berhasil: number;
};

function formatRupiah(amount: number): string {
  return `Rp ${Math.round(amount).toLocaleString("id-ID")}`;
}

function formatDateTime(iso: string | null): string {
  if (!iso) return "-";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "-";
  return d.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }) + `, ${d.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })}`;
}

function formatDateLong(iso: string | null): string {
  if (!iso) return "-";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "-";
  return d.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

function formatTimeWib(iso: string | null): string {
  if (!iso) return "-";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "-";
  return `${d.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })} WIB`;
}

function formatMethod(method: string): string {
  const m = method.toLowerCase();
  if (m === "qris") return "QRIS";
  if (m === "gopay") return "GoPay";
  if (m === "shopeepay") return "ShopeePay";
  if (m.includes("bca")) return "BCA Virtual Account";
  if (m.includes("bni")) return "BNI Virtual Account";
  if (m.includes("bri")) return "BRI Virtual Account";
  if (m.includes("mandiri")) return "Mandiri Virtual Account";
  return method ? method.toUpperCase() : "QRIS";
}

function statusMeta(status: string): { label: string; badgeClass: string; dotClass: string } {
  switch (status.toLowerCase()) {
    case "paid":
      return {
        label: "Berhasil",
        badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
        dotClass: "bg-emerald-500",
      };
    case "pending":
      return {
        label: "Menunggu",
        badgeClass: "bg-amber-50 text-amber-700 border-amber-200",
        dotClass: "bg-amber-500",
      };
    case "expired":
      return {
        label: "Kedaluwarsa",
        badgeClass: "bg-slate-100 text-slate-600 border-slate-200",
        dotClass: "bg-slate-400",
      };
    case "failed":
    case "cancelled":
      return {
        label: status.toLowerCase() === "cancelled" ? "Dibatalkan" : "Gagal",
        badgeClass: "bg-red-50 text-red-700 border-red-200",
        dotClass: "bg-red-500",
      };
    default:
      return {
        label: status,
        badgeClass: "bg-slate-100 text-slate-700 border-slate-200",
        dotClass: "bg-slate-500",
      };
  }
}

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
        className={`h-5 w-5 transition-transform duration-200 group-hover:scale-110 ${
          active ? "text-[#2E62EA]" : "text-[#666666]"
        }`}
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

export default function TransaksiTopUpPage() {
  const user = useCurrentAdminUser();
  const [transactions, setTransactions] = useState<TransactionItem[]>([]);
  const [summary, setSummary] = useState<TransactionSummary>({
    total_transaksi: 0,
    transaksi_berhasil: 0,
    nominal_berhasil: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Filters
  const [search, setSearch] = useState("");
  const [dateFilter, setDateFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  // Pagination
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);

  // Detail modal
  const [selected, setSelected] = useState<TransactionItem | null>(null);

  const tanggalSekarang = new Date().toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });

  const fetchTransactions = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);
      try {
        const params = new URLSearchParams();
        if (search.trim()) params.set("q", search.trim());
        if (statusFilter) params.set("status", statusFilter);
        if (dateFilter) params.set("date", dateFilter);

        const qs = params.toString();
        const res = await apiRequest<{
          data?: TransactionItem[];
          summary?: TransactionSummary;
        }>(`/admin/transactions${qs ? `?${qs}` : ""}`);

        setTransactions(Array.isArray(res.data) ? res.data : []);
        if (res.summary) {
          setSummary(res.summary);
        }
        setError("");
      } catch (err) {
        if (!silent) {
          setError(err instanceof Error ? err.message : "Gagal memuat data transaksi.");
        }
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [search, statusFilter, dateFilter]
  );

  // Initial load + filter reactive
  useEffect(() => {
    setPage(1);
    void fetchTransactions(false);
  }, [fetchTransactions]);

  // Realtime polling setiap 5 detik agar langsung sinkron dengan transaksi di aplikasi mobile
  useEffect(() => {
    const timer = setInterval(() => {
      void fetchTransactions(true);
    }, 5000);
    return () => clearInterval(timer);
  }, [fetchTransactions]);

  const totalPages = Math.max(1, Math.ceil(transactions.length / perPage));
  const safePage = Math.min(page, totalPages);
  const paginatedRows = useMemo(() => {
    const start = (safePage - 1) * perPage;
    return transactions.slice(start, start + perPage);
  }, [transactions, safePage, perPage]);

  function resetFilters() {
    setSearch("");
    setDateFilter("");
    setStatusFilter("");
    setPage(1);
  }

  return (
    <div className="min-h-screen bg-[#F6F7F8] text-[#181B21]">
      {/* SIDEBAR */}
      <aside className="fixed inset-y-0 left-0 z-30 flex w-[260px] flex-col border-r border-[#E8E9ED] bg-white">
        <div className="flex h-24 items-center gap-3 px-6">
          <Image src="/images/talenta-logo.png" alt="Logo TALENTA" width={40} height={40} />
          <div>
            <p className="text-[22px] font-bold leading-none text-[#181B21]">TALENTA</p>
            <p className="mt-1 text-xs font-medium text-[#666666]">BKK Admin Portal</p>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-4 pb-6">
          <p className="mb-2 px-4 text-[11px] font-bold tracking-[0.08em] text-[#666666] uppercase">
            Menu Utama
          </p>
          <nav className="space-y-1">
            {mainMenu.map((item) => (
              <NavItem key={item.href} item={item} active={item.href === "/transaksi"} />
            ))}
          </nav>

          <p className="mb-2 mt-7 px-4 text-[11px] font-bold tracking-[0.08em] text-[#666666] uppercase">
            Sistem
          </p>
          <nav className="space-y-1">
            {systemMenu.map((item) => (
              <NavItem key={item.href} item={item} active={false} />
            ))}
          </nav>
        </div>

        <div className="border-t border-[#E8E9ED] p-4">
          <Link
            href="/login"
            className="flex items-center gap-3 rounded-lg px-4 py-3 text-[15px] font-medium text-[#666666] transition-colors hover:bg-red-50 hover:text-red-600"
          >
            <LogOut className="h-5 w-5" strokeWidth={1.75} />
            <span>Keluar</span>
          </Link>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <div className="pl-[260px]">
        {/* TOPBAR */}
        <header className="sticky top-0 z-20 flex h-24 items-center gap-4 border-b border-[#E8E9ED] bg-white px-8">
          <div className="relative flex-1 max-w-[440px]">
            <Search
              className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#666666]"
              strokeWidth={1.75}
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama pengguna atau ID transaksi..."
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

          <ThemeToggle />

          <div className="flex h-[52px] min-w-[220px] items-center gap-3 rounded-lg border border-[#E8E9ED] bg-white px-5 text-[15px] text-[#666666]">
            <Calendar className="h-5 w-5" strokeWidth={1.75} />
            <span>{tanggalSekarang}</span>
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

        {/* PAGE BODY */}
        <main className="mx-auto max-w-[1440px] px-8 py-8">
          {/* Header */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-[28px] font-bold text-[#181B21]">Riwayat Transaksi Top Up</h1>
              <p className="mt-1 text-[14px] text-[#666666]">
                Lihat dan pantau seluruh transaksi pembelian token pengguna TALENTA secara realtime.
              </p>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => fetchTransactions(false)}
                className="inline-flex items-center gap-2 rounded-lg border border-[#E8E9ED] bg-white px-4 py-2 text-[13px] font-semibold text-[#181B21] hover:bg-[#EEF3FE]"
              >
                <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin text-[#2E62EA]" : ""}`} />
                Muat Ulang
              </button>
            </div>
          </div>

          {/* 3 Summary Cards */}
          <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-3">
            <div className="flex items-center justify-between rounded-2xl border border-[#E8E9ED] bg-white p-6">
              <div>
                <p className="text-[11px] font-bold tracking-wider text-[#666666] uppercase">
                  Total Transaksi
                </p>
                <p className="mt-2 text-[30px] font-bold text-[#181B21]">
                  {summary.total_transaksi}
                </p>
                <p className="mt-1 text-[12px] text-[#666666]">Sesuai filter yang aktif</p>
              </div>
              <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#EEF3FE] text-[#2E62EA]">
                <Receipt className="h-6 w-6" />
              </span>
            </div>

            <div className="flex items-center justify-between rounded-2xl border border-[#E8E9ED] bg-white p-6">
              <div>
                <p className="text-[11px] font-bold tracking-wider text-[#666666] uppercase">
                  Transaksi Berhasil
                </p>
                <p className="mt-2 text-[30px] font-bold text-[#181B21]">
                  {summary.transaksi_berhasil}
                </p>
                <p className="mt-1 text-[12px] text-[#666666]">Dikonfirmasi lunas oleh backend</p>
              </div>
              <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                <CheckCircle2 className="h-6 w-6" />
              </span>
            </div>

            <div className="flex items-center justify-between rounded-2xl border border-[#E8E9ED] bg-white p-6">
              <div>
                <p className="text-[11px] font-bold tracking-wider text-[#666666] uppercase">
                  Nominal Pembayaran Berhasil
                </p>
                <p className="mt-2 text-[30px] font-bold text-[#181B21]">
                  {formatRupiah(summary.nominal_berhasil)}
                </p>
                <p className="mt-1 text-[12px] text-[#666666]">Tidak termasuk pending/gagal</p>
              </div>
              <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#EEF3FE] text-[#2E62EA]">
                <Wallet className="h-6 w-6" />
              </span>
            </div>
          </div>

          {/* Filter & Table Card */}
          <div className="mt-6 rounded-2xl border border-[#E8E9ED] bg-white">
            {/* Filter Bar */}
            <div className="flex flex-wrap items-center gap-3 border-b border-[#E8E9ED] p-5">
              <div className="relative flex-1 min-w-[240px]">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#666666]" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Cari nama pengguna atau ID transaksi..."
                  className="h-10 w-full rounded-lg border border-[#E8E9ED] bg-[#F8FAFC] pl-10 pr-4 text-[13.5px] text-[#181B21] focus:border-[#2E62EA] focus:bg-white focus:outline-none"
                />
              </div>

              <input
                type="date"
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
                className="h-10 rounded-lg border border-[#E8E9ED] bg-[#F8FAFC] px-3 text-[13.5px] text-[#181B21] focus:border-[#2E62EA] focus:bg-white focus:outline-none"
              />

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="h-10 rounded-lg border border-[#E8E9ED] bg-[#F8FAFC] px-3.5 text-[13.5px] text-[#181B21] focus:border-[#2E62EA] focus:bg-white focus:outline-none"
              >
                <option value="">Semua Status</option>
                <option value="paid">Berhasil</option>
                <option value="pending">Menunggu</option>
                <option value="failed">Gagal</option>
                <option value="expired">Kedaluwarsa</option>
                <option value="cancelled">Dibatalkan</option>
              </select>

              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#E8E9ED] bg-white px-4 text-[13px] font-semibold text-[#181B21] hover:bg-[#EEF3FE]"
              >
                <RotateCcw className="h-4 w-4" />
                Reset Filter
              </button>
            </div>

            {error && (
              <div className="m-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-[13px] text-red-700">
                {error}
              </div>
            )}

            {/* Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[13.5px]">
                <thead className="border-b border-[#E8E9ED] bg-[#F8FAFC] text-[11px] font-bold tracking-wider text-[#666666] uppercase">
                  <tr>
                    <th className="px-5 py-3.5">ID Transaksi</th>
                    <th className="px-5 py-3.5">Nama Pengguna</th>
                    <th className="px-5 py-3.5">Email</th>
                    <th className="px-5 py-3.5">Paket Token</th>
                    <th className="px-5 py-3.5">Jumlah</th>
                    <th className="px-5 py-3.5">Nominal</th>
                    <th className="px-5 py-3.5">Tanggal Transaksi</th>
                    <th className="px-5 py-3.5">Metode</th>
                    <th className="px-5 py-3.5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E8E9ED]">
                  {loading && transactions.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="px-5 py-12 text-center text-[#666666]">
                        Memuat riwayat transaksi...
                      </td>
                    </tr>
                  ) : paginatedRows.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="px-5 py-12 text-center text-[#666666]">
                        Belum ada transaksi top up yang sesuai filter.
                      </td>
                    </tr>
                  ) : (
                    paginatedRows.map((item) => {
                      const meta = statusMeta(item.status);
                      return (
                        <tr
                          key={item.id}
                          onClick={() => setSelected(item)}
                          className="cursor-pointer transition-colors hover:bg-[#EEF3FE]/60"
                        >
                          <td className="px-5 py-4 font-semibold text-[#181B21] whitespace-nowrap">
                            {item.trx_code}
                          </td>
                          <td className="px-5 py-4 font-medium text-[#181B21]">
                            {item.user_name}
                          </td>
                          <td className="px-5 py-4 text-[#666666] max-w-[190px] truncate">
                            {item.user_email}
                          </td>
                          <td className="px-5 py-4 text-[#181B21] whitespace-nowrap">
                            {item.package_name}
                          </td>
                          <td className="px-5 py-4 font-medium text-[#181B21] whitespace-nowrap">
                            {item.jumlah_token} Token
                          </td>
                          <td className="px-5 py-4 font-semibold text-[#181B21] whitespace-nowrap">
                            {formatRupiah(item.amount)}
                          </td>
                          <td className="px-5 py-4 text-[#666666] whitespace-nowrap">
                            {formatDateTime(item.created_at)}
                          </td>
                          <td className="px-5 py-4 text-[#181B21] whitespace-nowrap">
                            {formatMethod(item.payment_type)}
                          </td>
                          <td className="px-5 py-4 whitespace-nowrap">
                            <span
                              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${meta.badgeClass}`}
                            >
                              <span className={`h-1.5 w-1.5 rounded-full ${meta.dotClass}`} />
                              {meta.label}
                            </span>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Footer Pagination */}
            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#E8E9ED] px-5 py-4 text-[13px] text-[#666666]">
              <div className="flex items-center gap-3">
                <span>
                  Menampilkan {transactions.length === 0 ? 0 : (safePage - 1) * perPage + 1}–
                  {Math.min(safePage * perPage, transactions.length)} dari {transactions.length} transaksi
                </span>
                <div className="flex items-center gap-1.5">
                  <span>Baris:</span>
                  <select
                    value={perPage}
                    onChange={(e) => {
                      setPerPage(Number(e.target.value));
                      setPage(1);
                    }}
                    className="rounded-md border border-[#E8E9ED] bg-white px-2 py-1 text-[13px] text-[#181B21]"
                  >
                    {[10, 20, 50].map((n) => (
                      <option key={n} value={n}>
                        {n}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#E8E9ED] px-3 py-1.5 text-[13px] font-medium text-[#181B21] hover:bg-[#EEF3FE] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronLeft className="h-4 w-4" />
                  Sebelumnya
                </button>
                <span className="rounded-lg bg-[#2E62EA] px-3 py-1.5 text-[13px] font-semibold text-white">
                  {safePage} / {totalPages}
                </span>
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#E8E9ED] px-3 py-1.5 text-[13px] font-medium text-[#181B21] hover:bg-[#EEF3FE] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Berikutnya
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        </main>
      </div>

      {/* DETAIL TRANSAKSI MODAL */}
      {selected && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-[1px]"
          onClick={() => setSelected(null)}
        >
          <div
            className="w-full max-w-[680px] rounded-2xl border border-[#E8E9ED] bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex items-start justify-between border-b border-[#E8E9ED] px-6 py-5">
              <div>
                <div className="flex items-center gap-3">
                  <h2 className="text-[19px] font-bold text-[#181B21]">Detail Transaksi</h2>
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                      statusMeta(selected.status).badgeClass
                    }`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${statusMeta(selected.status).dotClass}`}
                    />
                    {statusMeta(selected.status).label}
                  </span>
                </div>
                <p className="mt-1 text-[12.5px] text-[#666666]">{selected.trx_code}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="rounded-lg p-1.5 text-[#666666] hover:bg-[#F6F7F8] hover:text-[#181B21]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="max-h-[75vh] space-y-5 overflow-y-auto px-6 py-5">
              {/* Highlight Total Pembayaran */}
              <div className="flex items-center justify-between rounded-xl border border-[#E8E9ED] bg-[#F8FAFC] p-4">
                <div>
                  <p className="text-[12px] text-[#666666]">Total Pembayaran</p>
                  <p className="mt-1 text-[26px] font-bold text-[#181B21]">
                    {formatRupiah(selected.amount)}
                  </p>
                  <p className="mt-0.5 text-[12.5px] text-[#666666]">
                    {selected.jumlah_token} Token &bull; {selected.package_name}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-[11px] font-bold tracking-wider text-[#666666] uppercase">
                    Status Transaksi
                  </p>
                  <span
                    className={`mt-1.5 inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${
                      statusMeta(selected.status).badgeClass
                    }`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${statusMeta(selected.status).dotClass}`}
                    />
                    {statusMeta(selected.status).label}
                  </span>
                </div>
              </div>

              {/* Informasi Pengguna */}
              <div>
                <h3 className="mb-2.5 text-[14px] font-bold text-[#181B21]">Informasi Pengguna</h3>
                <div className="grid grid-cols-1 gap-4 rounded-xl border border-[#E8E9ED] p-4 sm:grid-cols-2">
                  <div>
                    <p className="text-[11px] font-bold text-[#666666] uppercase">Nama Lengkap</p>
                    <p className="mt-1 text-[13.5px] font-medium text-[#181B21]">
                      {selected.user_name}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] font-bold text-[#666666] uppercase">Email Pengguna</p>
                    <p className="mt-1 text-[13.5px] text-[#181B21]">{selected.user_email}</p>
                  </div>
                  <div>
                    <p className="text-[11px] font-bold text-[#666666] uppercase">Jenis Akun</p>
                    <p className="mt-1 text-[13.5px] text-[#181B21]">{selected.user_role}</p>
                  </div>
                  <div>
                    <p className="text-[11px] font-bold text-[#666666] uppercase">ID Pengguna</p>
                    <p className="mt-1 text-[13.5px] text-[#181B21]">{selected.user_code}</p>
                  </div>
                </div>
              </div>

              {/* Detail Pembelian */}
              <div>
                <h3 className="mb-2.5 text-[14px] font-bold text-[#181B21]">Detail Pembelian</h3>
                <div className="grid grid-cols-1 gap-4 rounded-xl border border-[#E8E9ED] p-4 sm:grid-cols-2">
                  <div>
                    <p className="text-[11px] font-bold text-[#666666] uppercase">Nama Paket</p>
                    <p className="mt-1 text-[13.5px] font-medium text-[#181B21]">
                      {selected.package_name}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] font-bold text-[#666666] uppercase">Jumlah Token</p>
                    <p className="mt-1 text-[13.5px] text-[#181B21]">
                      {selected.jumlah_token} Token
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] font-bold text-[#666666] uppercase">Harga Paket</p>
                    <p className="mt-1 text-[13.5px] text-[#181B21]">
                      {formatRupiah(selected.amount)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] font-bold text-[#666666] uppercase">
                      Total Pembayaran
                    </p>
                    <p className="mt-1 text-[13.5px] font-semibold text-[#181B21]">
                      {formatRupiah(selected.amount)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] font-bold text-[#666666] uppercase">
                      Tanggal Pembelian
                    </p>
                    <p className="mt-1 text-[13.5px] text-[#181B21]">
                      {formatDateLong(selected.created_at)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] font-bold text-[#666666] uppercase">
                      Waktu Transaksi
                    </p>
                    <p className="mt-1 text-[13.5px] text-[#181B21]">
                      {formatTimeWib(selected.created_at)}
                    </p>
                  </div>
                </div>
              </div>

              {/* Informasi Pembayaran */}
              <div>
                <h3 className="mb-2.5 text-[14px] font-bold text-[#181B21]">
                  Informasi Pembayaran
                </h3>
                <div className="grid grid-cols-1 gap-4 rounded-xl border border-[#E8E9ED] p-4 sm:grid-cols-2">
                  <div>
                    <p className="text-[11px] font-bold text-[#666666] uppercase">
                      Metode Pembayaran
                    </p>
                    <p className="mt-1 text-[13.5px] font-medium text-[#181B21]">
                      {formatMethod(selected.payment_type)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] font-bold text-[#666666] uppercase">
                      ID Transaksi Midtrans
                    </p>
                    <p className="mt-1 text-[13.5px] text-[#181B21]">
                      {selected.gateway_transaction_id}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] font-bold text-[#666666] uppercase">Order ID</p>
                    <p className="mt-1 text-[13.5px] text-[#181B21]">{selected.order_id}</p>
                  </div>
                  <div>
                    <p className="text-[11px] font-bold text-[#666666] uppercase">
                      Waktu Pembayaran
                    </p>
                    <p className="mt-1 text-[13.5px] text-[#181B21]">
                      {selected.paid_at ? formatDateTime(selected.paid_at) + " WIB" : "-"}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="flex justify-end border-t border-[#E8E9ED] px-6 py-4">
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="rounded-lg border border-[#E8E9ED] bg-white px-5 py-2 text-[13.5px] font-semibold text-[#181B21] hover:bg-[#F6F7F8]"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
