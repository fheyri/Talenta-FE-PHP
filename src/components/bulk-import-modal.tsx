"use client";

import React, { useRef, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  FileText,
  Loader2,
  Upload,
  X,
} from "lucide-react";
import { apiRequest } from "@/lib/backend";
import {
  downloadCompanyTemplate,
  downloadStudentTemplate,
  ImportedCompanyRow,
  ImportedStudentRow,
  parseCompaniesFile,
  parseStudentsFile,
} from "@/lib/bulk-word-import";

type ImportMode = "company" | "student";

interface BulkImportModalProps {
  open: boolean;
  mode: ImportMode;
  onClose: () => void;
  onSuccess: () => Promise<void> | void;
}

type BulkApiResponse = {
  message?: string;
  created?: number;
  skipped?: number;
  errors?: string[];
};

export function BulkImportModal({
  open,
  mode,
  onClose,
  onSuccess,
}: BulkImportModalProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [fileName, setFileName] = useState("");
  const [companies, setCompanies] = useState<ImportedCompanyRow[]>([]);
  const [students, setStudents] = useState<ImportedStudentRow[]>([]);
  const [parsing, setParsing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [resultMsg, setResultMsg] = useState<string | null>(null);
  const [warningErrors, setWarningErrors] = useState<string[]>([]);

  if (!open) return null;

  const isCompany = mode === "company";
  const rowsCount = isCompany ? companies.length : students.length;

  const resetState = () => {
    setFileName("");
    setCompanies([]);
    setStudents([]);
    setErrorMsg(null);
    setResultMsg(null);
    setWarningErrors([]);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleClose = () => {
    if (submitting) return;
    resetState();
    onClose();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setParsing(true);
    setErrorMsg(null);
    setResultMsg(null);
    setWarningErrors([]);
    setFileName(file.name);

    try {
      if (isCompany) {
        const parsed = await parseCompaniesFile(file);
        if (parsed.length === 0) {
          setErrorMsg(
            "Tidak ada data perusahaan yang terbaca. Pastikan file Word berisi tabel atau baris berformat `Nama | Industri | Lokasi` dengan header yang jelas.",
          );
        }
        setCompanies(parsed);
      } else {
        const parsed = await parseStudentsFile(file);
        if (parsed.length === 0) {
          setErrorMsg(
            "Tidak ada data siswa yang terbaca. Pastikan file Word/Excel memiliki kolom minimal `Nama` dan `Email`.",
          );
        }
        setStudents(parsed);
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Gagal membaca file dokumen.",
      );
      setCompanies([]);
      setStudents([]);
    } finally {
      setParsing(false);
    }
  };

  const handleSubmit = async () => {
    if (rowsCount === 0 || submitting) return;
    setSubmitting(true);
    setErrorMsg(null);
    setResultMsg(null);
    setWarningErrors([]);

    try {
      const res = isCompany
        ? await apiRequest<BulkApiResponse>("/companies/bulk", {
            method: "POST",
            body: JSON.stringify({ companies }),
          })
        : await apiRequest<BulkApiResponse>("/admin/siswa/import", {
            method: "POST",
            body: JSON.stringify({ students }),
          });

      setResultMsg(res.message || "Data berhasil diimpor.");
      if (Array.isArray(res.errors) && res.errors.length > 0) {
        setWarningErrors(res.errors.slice(0, 6));
      }
      await onSuccess();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Gagal menyimpan data import.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs">
      <div className="relative flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-[#E8E9ED] bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-[#E8E9ED] px-6 py-5">
          <div>
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#EEF3FE] text-[#2E62EA]">
                <FileText className="h-5 w-5" />
              </div>
              <h2 className="text-[20px] font-bold text-[#181B21]">
                {isCompany
                  ? "Generate Perusahaan dari Word / Excel"
                  : "Generate Siswa dari Word / Excel"}
              </h2>
            </div>
            <p className="mt-1.5 text-[13.5px] text-[#666666]">
              Upload file Word (<code>.docx</code>) berisi tabel/daftar atau
              file Excel (<code>.xlsx</code>, <code>.csv</code>) untuk
              menambahkan banyak data sekaligus.
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="rounded-lg p-2 text-[#666666] transition-colors hover:bg-[#F5F6FA] hover:text-[#181B21]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
          {/* Panduan + Download Template */}
          <div className="flex flex-col justify-between gap-4 rounded-xl border border-[#E8E9ED] bg-[#F8FAFF] p-4 sm:flex-row sm:items-center">
            <div className="space-y-1 text-[13px] text-[#4B5563]">
              <p className="font-semibold text-[#181B21]">
                Format yang Didukung (.docx / .xlsx / .csv)
              </p>
              {isCompany ? (
                <p>
                  Kolom tabel Word/Excel:{" "}
                  <span className="font-medium text-[#2E62EA]">
                    Nama Perusahaan, Industri, Lokasi
                  </span>{" "}
                  (opsional: Alamat, Website, Nama PIC, Jabatan PIC, Telepon PIC).
                </p>
              ) : (
                <p>
                  Kolom tabel Word/Excel:{" "}
                  <span className="font-medium text-[#2E62EA]">
                    Nama, Email
                  </span>{" "}
                  (opsional: NIS, Kelas, Jurusan, No HP, Alamat, Password —
                  default password = NIS atau <code>talenta123</code>).
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={
                isCompany ? downloadCompanyTemplate : downloadStudentTemplate
              }
              className="inline-flex shrink-0 items-center gap-2 rounded-lg border border-[#2E62EA]/30 bg-white px-4 py-2.5 text-[13.5px] font-semibold text-[#2E62EA] transition-all hover:bg-[#EEF3FE]"
            >
              <Download className="h-4 w-4" />
              Download Template
            </button>
          </div>

          {/* Dropzone / Input File */}
          <div
            onClick={() => fileInputRef.current?.click()}
            className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-[#D3D8E6] bg-[#FAFAFC] px-6 py-8 text-center transition-colors hover:border-[#2E62EA] hover:bg-[#F4F7FF]"
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".docx,.xlsx,.xls,.csv"
              onChange={handleFileChange}
              className="hidden"
            />
            {parsing ? (
              <Loader2 className="h-9 w-9 animate-spin text-[#2E62EA]" />
            ) : (
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#EEF3FE] text-[#2E62EA]">
                <Upload className="h-6 w-6" />
              </div>
            )}
            <p className="mt-3 text-[15px] font-semibold text-[#181B21]">
              {fileName
                ? `File terpilih: ${fileName}`
                : "Klik untuk pilih file Word (.docx) atau Excel (.xlsx / .csv)"}
            </p>
            <p className="mt-1 text-[12.5px] text-[#666666]">
              Di Word (.docx), gunakan tabel dengan baris pertama sebagai judul
              kolom atau format key-value (`Nama: ...`).
            </p>
          </div>

          {/* Error / Success Alerts */}
          {errorMsg && (
            <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-[13.5px] text-red-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {resultMsg && (
            <div className="space-y-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-[13.5px] text-emerald-800">
              <div className="flex items-center gap-2 font-semibold">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>{resultMsg}</span>
              </div>
              {warningErrors.length > 0 && (
                <ul className="list-disc pl-6 text-[12.5px] text-amber-800">
                  {warningErrors.map((w, i) => (
                    <li key={i}>{w}</li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {/* Preview Table */}
          {rowsCount > 0 && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-[14px] font-semibold text-[#181B21]">
                  <FileSpreadsheet className="h-4 w-4 text-[#2E62EA]" />
                  <span>Preview Data Terbaca ({rowsCount} baris)</span>
                </div>
                <button
                  type="button"
                  onClick={resetState}
                  className="text-[12.5px] font-medium text-[#666666] hover:text-red-600"
                >
                  Reset File
                </button>
              </div>

              <div className="max-h-64 overflow-auto rounded-xl border border-[#E8E9ED]">
                <table className="w-full border-collapse text-left text-[13px]">
                  <thead className="sticky top-0 bg-[#F5F6FA] text-[12px] font-semibold uppercase text-[#666666]">
                    {isCompany ? (
                      <tr>
                        <th className="px-3.5 py-2.5">#</th>
                        <th className="px-3.5 py-2.5">Nama Perusahaan</th>
                        <th className="px-3.5 py-2.5">Industri</th>
                        <th className="px-3.5 py-2.5">Lokasi</th>
                        <th className="px-3.5 py-2.5">PIC</th>
                      </tr>
                    ) : (
                      <tr>
                        <th className="px-3.5 py-2.5">#</th>
                        <th className="px-3.5 py-2.5">Nama</th>
                        <th className="px-3.5 py-2.5">Email</th>
                        <th className="px-3.5 py-2.5">NIS</th>
                        <th className="px-3.5 py-2.5">Kelas / Jurusan</th>
                      </tr>
                    )}
                  </thead>
                  <tbody className="divide-y divide-[#E8E9ED]">
                    {isCompany
                      ? companies.map((c, idx) => (
                          <tr key={`${c.nama}-${idx}`} className="hover:bg-[#FAFAFC]">
                            <td className="px-3.5 py-2 text-[#666666]">
                              {idx + 1}
                            </td>
                            <td className="px-3.5 py-2 font-medium text-[#181B21]">
                              {c.nama}
                            </td>
                            <td className="px-3.5 py-2 text-[#4B5563]">
                              {c.industri}
                            </td>
                            <td className="px-3.5 py-2 text-[#4B5563]">
                              {c.lokasi}
                            </td>
                            <td className="px-3.5 py-2 text-[#4B5563]">
                              {c.pic_nama || "-"}
                            </td>
                          </tr>
                        ))
                      : students.map((s, idx) => (
                          <tr key={`${s.email}-${idx}`} className="hover:bg-[#FAFAFC]">
                            <td className="px-3.5 py-2 text-[#666666]">
                              {idx + 1}
                            </td>
                            <td className="px-3.5 py-2 font-medium text-[#181B21]">
                              {s.name}
                            </td>
                            <td className="px-3.5 py-2 text-[#4B5563]">
                              {s.email}
                            </td>
                            <td className="px-3.5 py-2 text-[#4B5563]">
                              {s.nis || "-"}
                            </td>
                            <td className="px-3.5 py-2 text-[#4B5563]">
                              {[s.kelas, s.jurusan].filter(Boolean).join(" • ") ||
                                "-"}
                            </td>
                          </tr>
                        ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 border-t border-[#E8E9ED] px-6 py-4">
          <button
            type="button"
            onClick={handleClose}
            disabled={submitting}
            className="rounded-lg border border-[#E8E9ED] bg-white px-5 py-2.5 text-[14px] font-semibold text-[#4B5563] transition-colors hover:bg-[#F5F6FA] disabled:opacity-50"
          >
            Tutup
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={rowsCount === 0 || submitting}
            className="inline-flex items-center gap-2 rounded-lg bg-[#2E62EA] px-5 py-2.5 text-[14px] font-semibold text-white transition-all hover:bg-[#4276E8] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            {submitting
              ? "Mengimpor..."
              : `Import ${rowsCount > 0 ? `${rowsCount} Data` : "Data"}`}
          </button>
        </div>
      </div>
    </div>
  );
}
