"use client";

/*
  Kolom "Dokumen Kerja Sama" untuk form perusahaan (halaman Tambah dan Edit).
  Simpan di: src/components/dokumen-kerja-sama.tsx

  - Admin hanya perlu memilih 1 file PDF, tanpa mengisi nama atau tanggal.
  - Di halaman Edit (ada `companyId`), dokumen yang sudah tersimpan ikut ditampilkan
    dengan tombol Lihat / Unduh / Hapus.
  - Dokumen bersifat internal: hanya admin yang bisa melihatnya. Pembatasan akses
    sebenarnya dijaga di backend (lihat BACKEND-dokumen-kerja-sama.md).
*/

import { useEffect, useRef, useState } from "react";
import { AlertCircle, Download, Eye, FileText, Loader2, Lock, Trash2, Upload, X } from "lucide-react";
import {
  downloadCompanyDocument,
  fetchCompanyDocument,
  openCompanyDocument,
  type BackendCompanyDocument,
} from "@/lib/backend";

export const MAKS_UKURAN_MB = 10;

/** Mengembalikan alasan penolakan, atau null jika file boleh dipakai. */
export function cekBerkasPdf(file: File): string | null {
  if (!file.name.toLowerCase().endsWith(".pdf")) return "file harus berformat PDF.";
  if (file.size === 0) return "file kosong.";
  if (file.size > MAKS_UKURAN_MB * 1024 * 1024) return `ukuran melebihi ${MAKS_UKURAN_MB} MB.`;
  return null;
}

function formatUkuran(byte?: number): string {
  if (!byte || byte <= 0) return "";
  if (byte < 1024 * 1024) return `${Math.max(1, Math.round(byte / 1024))} KB`;
  return `${(byte / (1024 * 1024)).toFixed(1)} MB`;
}

export function DokumenKerjaSamaField({
  companyId,
  file,
  onFileChange,
  hapusDokumen = false,
  onHapusChange,
  disabled = false,
}: {
  /** Isi di halaman Edit agar dokumen yang sudah tersimpan ditampilkan. */
  companyId?: string | number;
  file: File | null;
  onFileChange: (file: File | null) => void;
  /** Hanya di halaman Edit: dokumen tersimpan ditandai untuk dihapus saat form disimpan. */
  hapusDokumen?: boolean;
  onHapusChange?: (hapus: boolean) => void;
  disabled?: boolean;
}) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [existing, setExisting] = useState<BackendCompanyDocument | null | undefined>(undefined);
  const [pesan, setPesan] = useState("");
  const [sibuk, setSibuk] = useState<"lihat" | "unduh" | null>(null);

  // undefined = sedang memuat, null = belum ada dokumen
  useEffect(() => {
    if (companyId === undefined) return;
    let batal = false;
    fetchCompanyDocument(companyId)
      .then((d) => {
        if (!batal) setExisting(d);
      })
      .catch(() => {
        if (!batal) setExisting(null);
      });
    return () => {
      batal = true;
    };
  }, [companyId]);

  const memuat = companyId !== undefined && existing === undefined;
  const adaTersimpan = companyId !== undefined && !!existing;

  function pilih(f: File | undefined) {
    if (!f) return;
    const alasan = cekBerkasPdf(f);
    if (alasan) {
      setPesan(`${f.name}: ${alasan}`);
      return;
    }
    setPesan("");
    onFileChange(f);
    onHapusChange?.(false); // file baru otomatis menggantikan dokumen lama
  }

  async function lihat() {
    if (companyId === undefined) return;
    setPesan("");
    const tab = window.open("", "_blank"); // dibuka dulu agar tidak diblokir popup blocker
    setSibuk("lihat");
    try {
      await openCompanyDocument(companyId, existing, tab);
    } catch (err) {
      tab?.close();
      setPesan(err instanceof Error ? err.message : "Gagal membuka dokumen.");
    } finally {
      setSibuk(null);
    }
  }

  async function unduh() {
    if (companyId === undefined) return;
    setPesan("");
    setSibuk("unduh");
    try {
      await downloadCompanyDocument(companyId, existing);
    } catch (err) {
      setPesan(err instanceof Error ? err.message : "Gagal mengunduh dokumen.");
    } finally {
      setSibuk(null);
    }
  }

  return (
    <section className="rounded-2xl border border-[#E8E9ED] bg-white px-8 py-8 transition-shadow duration-300 hover:shadow-md">
      <h2 className="flex items-center gap-3 text-[24px] font-bold text-[#181B21]">
        <FileText className="h-7 w-7 text-[#2E62EA]" strokeWidth={1.75} />
        Dokumen Kerja Sama
      </h2>
      <p className="mt-2 text-[15px] text-[#666666]">
        Opsional. Unggah surat atau dokumen kerja sama dengan perusahaan ini dalam bentuk PDF.
      </p>

      <div className="mt-5 flex items-start gap-3 rounded-xl border border-[#DCE6FD] bg-[#EEF3FE] px-4 py-3">
        <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[#2E62EA]" strokeWidth={2} />
        <p className="text-[14px] leading-relaxed text-[#181B21]">
          Dokumen ini <b>internal</b>: hanya admin yang dapat melihatnya di website, tidak
          ditampilkan kepada siswa maupun alumni.
        </p>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept=".pdf,application/pdf"
        className="hidden"
        onChange={(e) => {
          pilih(e.target.files?.[0]);
          e.target.value = "";
        }}
      />

      <div className="mt-6 space-y-4">
        {memuat && (
          <p className="flex items-center gap-2 text-[15px] text-[#666666]">
            <Loader2 className="h-4 w-4 animate-spin" /> Memeriksa dokumen tersimpan...
          </p>
        )}

        {/* Dokumen yang sudah tersimpan (halaman Edit) */}
        {adaTersimpan && existing && (
          <div
            className={`flex flex-wrap items-center gap-4 rounded-xl border px-4 py-4 ${
              hapusDokumen ? "border-red-200 bg-red-50" : "border-[#DCE6FD] bg-[#EEF3FE]"
            }`}
          >
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border border-[#E8E9ED] bg-white text-[#181B21]">
              <FileText className="h-5 w-5" strokeWidth={1.5} />
            </span>
            <div className="min-w-0 flex-1 leading-snug">
              <p
                className={`truncate font-bold ${hapusDokumen ? "text-[#666666] line-through" : "text-[#181B21]"}`}
                title={existing.nama_file}
              >
                {existing.nama_file || "Dokumen kerja sama.pdf"}
              </p>
              <p className="text-[13px] text-[#666666]">
                {hapusDokumen
                  ? "Akan dihapus saat kamu menyimpan perubahan."
                  : [`Dokumen tersimpan`, formatUkuran(existing.ukuran)].filter(Boolean).join(" • ")}
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              {hapusDokumen ? (
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => onHapusChange?.(false)}
                  className="h-10 rounded-lg border border-[#E8E9ED] bg-white px-4 text-[14px] font-medium text-[#181B21] hover:bg-[#EEF3FE] disabled:opacity-60"
                >
                  Batalkan
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    disabled={sibuk !== null}
                    onClick={lihat}
                    className="flex h-10 items-center gap-2 rounded-lg border border-[#2E62EA]/35 bg-white px-4 text-[14px] font-semibold text-[#2E62EA] hover:bg-[#EEF3FE] disabled:opacity-60"
                  >
                    {sibuk === "lihat" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Eye className="h-4 w-4" />}
                    Lihat
                  </button>
                  <button
                    type="button"
                    disabled={sibuk !== null}
                    onClick={unduh}
                    aria-label="Unduh dokumen"
                    className="flex h-10 items-center gap-2 rounded-lg border border-[#E8E9ED] bg-white px-3 text-[#181B21] hover:bg-[#F6F7F8] disabled:opacity-60"
                  >
                    {sibuk === "unduh" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
                  </button>
                  {onHapusChange && (
                    <button
                      type="button"
                      disabled={disabled}
                      onClick={() => onHapusChange(true)}
                      aria-label="Hapus dokumen"
                      className="flex h-10 items-center gap-2 rounded-lg border border-red-200 bg-white px-3 text-red-600 hover:bg-red-50 disabled:opacity-60"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </>
              )}
            </div>
          </div>
        )}

        {/* File yang baru dipilih */}
        {file ? (
          <div className="flex items-center gap-4 rounded-xl border border-[#6F94EE] bg-[#EEF3FE]/60 px-4 py-4">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border border-[#E8E9ED] bg-white text-[#2E62EA]">
              <FileText className="h-5 w-5" strokeWidth={1.5} />
            </span>
            <div className="min-w-0 flex-1 leading-snug">
              <p className="truncate font-bold text-[#181B21]" title={file.name}>
                {file.name}
              </p>
              <p className="text-[13px] text-[#666666]">
                {formatUkuran(file.size)}
                {adaTersimpan && existing ? " • Akan menggantikan dokumen yang tersimpan" : " • Diunggah saat disimpan"}
              </p>
            </div>
            <button
              type="button"
              disabled={disabled}
              onClick={() => onFileChange(null)}
              aria-label="Batalkan file yang dipilih"
              className="rounded-md p-2 text-[#666666] hover:bg-red-50 hover:text-red-600 disabled:opacity-60"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <button
            type="button"
            disabled={disabled}
            onClick={() => inputRef.current?.click()}
            className="flex w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-[#6F94EE] bg-[#EEF3FE]/50 px-6 py-8 text-center transition-colors hover:bg-[#EEF3FE] disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Upload className="h-7 w-7 text-[#2E62EA]" strokeWidth={1.75} />
            <span className="text-[16px] font-semibold text-[#2E62EA]">
              {adaTersimpan && existing ? "Pilih file PDF pengganti" : "Pilih file PDF dokumen kerja sama"}
            </span>
            <span className="text-[13px] text-[#666666]">PDF · maksimal {MAKS_UKURAN_MB} MB</span>
          </button>
        )}

        {pesan && (
          <div className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
            <p className="text-[13px] leading-relaxed text-red-700">{pesan}</p>
          </div>
        )}
      </div>
    </section>
  );
}