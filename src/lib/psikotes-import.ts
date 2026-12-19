import mammoth from "mammoth";
import * as XLSX from "xlsx";

export type ImportedOpsi = { huruf: string; teks: string; skor: number };
export type ImportedSoal = {
  id: number;
  teks: string;
  gambar?: string;
  opsi: ImportedOpsi[];
};

const DEFAULT_SCORES = [5, 4, 3, 2, 1];

function buildOpsi(entries: { huruf: string; teks: string }[]): ImportedOpsi[] {
  return entries.map((e, i) => ({
    huruf: e.huruf,
    teks: e.teks,
    skor: DEFAULT_SCORES[i] ?? 1,
  }));
}

function extractOptionsFromLine(
  line: string,
  existingCount: number
): { huruf: string; teks: string }[] {
  const markerRegex = /(?:^|\s)([A-Ea-e])[.)\]:\-]\s+/g;
  const matches: { huruf: string; markerStart: number; textStart: number }[] = [];
  let m: RegExpExecArray | null;
  while ((m = markerRegex.exec(line)) !== null) {
    matches.push({
      huruf: m[1].toUpperCase(),
      markerStart: m.index,
      textStart: m.index + m[0].length,
    });
  }

  // Pecah multi-opsi hanya jika penanda berurutan (A, B, C, D, ...) dan dimulai di awal baris
  if (matches.length >= 2 && matches[0].markerStart === 0) {
    const order = ["A", "B", "C", "D", "E"];
    let expectedIdx = existingCount;
    const sequential: typeof matches = [];
    for (const item of matches) {
      if (item.huruf === order[expectedIdx]) {
        sequential.push(item);
        expectedIdx++;
      }
    }
    if (sequential.length >= 2) {
      return sequential
        .map((item, idx) => {
          const end =
            idx + 1 < sequential.length
              ? sequential[idx + 1].markerStart
              : line.length;
          return {
            huruf: item.huruf,
            teks: line.slice(item.textStart, end).trim(),
          };
        })
        .filter((o) => o.teks.length > 0);
    }
  }

  const single = line.match(/^([A-Ea-e])[.)\]:\-]\s*(.+)$/);
  if (single) {
    return [{ huruf: single[1].toUpperCase(), teks: single[2].trim() }];
  }
  return [];
}

function parseWordText(
  rawText: string,
  imagesByLineIndex?: Map<number, string>
): ImportedSoal[] {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const result: ImportedSoal[] = [];
  let currentQuestion = "";
  let currentImage: string | undefined;
  let currentOptions: { huruf: string; teks: string }[] = [];

  const flush = () => {
    if (!currentQuestion.trim() && !currentImage) return;
    const opsi =
      currentOptions.length >= 2
        ? buildOpsi(currentOptions)
        : buildOpsi([
            { huruf: "A", teks: "" },
            { huruf: "B", teks: "" },
            { huruf: "C", teks: "" },
            { huruf: "D", teks: "" },
          ]);
    result.push({
      id: result.length + 1,
      teks: currentQuestion.trim(),
      ...(currentImage ? { gambar: currentImage } : {}),
      opsi,
    });
    currentQuestion = "";
    currentImage = undefined;
    currentOptions = [];
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const lineImg = imagesByLineIndex?.get(i);

    const parsedOptions = currentQuestion
      ? extractOptionsFromLine(line, currentOptions.length)
      : [];
    if (parsedOptions.length > 0) {
      currentOptions.push(...parsedOptions);
      if (lineImg && !currentImage) currentImage = lineImg;
      continue;
    }

    const qMatch = line.match(/^\d+[.)\]:\-]\s*(.+)$/);
    if (qMatch) {
      flush();
      currentQuestion = qMatch[1].trim();
      currentImage = lineImg;
      continue;
    }

    if (!currentQuestion) {
      currentQuestion = line;
      if (lineImg) currentImage = lineImg;
    } else if (currentOptions.length === 0) {
      currentQuestion += ` ${line}`;
      if (lineImg && !currentImage) currentImage = lineImg;
    }
  }

  flush();
  return result;
}

function parseWordHtmlToLinesAndImages(html: string): {
  text: string;
  imagesByLineIndex: Map<number, string>;
} {
  if (typeof DOMParser === "undefined") {
    return { text: html.replace(/<[^>]+>/g, "\n"), imagesByLineIndex: new Map() };
  }

  const doc = new DOMParser().parseFromString(html, "text/html");
  const blocks = doc.body.querySelectorAll("p, li, h1, h2, h3, h4, tr");
  const lines: string[] = [];
  const imagesByLineIndex = new Map<number, string>();
  let pendingImage: string | undefined;

  blocks.forEach((el) => {
    const imgEl = el.querySelector("img");
    const imgSrc = imgEl?.getAttribute("src") ?? undefined;
    const text = (el.textContent ?? "").replace(/\s+/g, " ").trim();

    if (!text && imgSrc) {
      if (lines.length > 0 && !imagesByLineIndex.has(lines.length - 1)) {
        imagesByLineIndex.set(lines.length - 1, imgSrc);
      } else {
        pendingImage = imgSrc;
      }
      return;
    }

    if (text) {
      const idx = lines.length;
      lines.push(text);
      if (imgSrc) {
        imagesByLineIndex.set(idx, imgSrc);
      } else if (pendingImage) {
        imagesByLineIndex.set(idx, pendingImage);
        pendingImage = undefined;
      }
    }
  });

  return { text: lines.join("\n"), imagesByLineIndex };
}

export async function parsePsikotesFile(file: File): Promise<ImportedSoal[]> {
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  const buffer = await file.arrayBuffer();

  if (ext === "docx") {
    const { value: html } = await mammoth.convertToHtml({ arrayBuffer: buffer });
    const { text, imagesByLineIndex } = parseWordHtmlToLinesAndImages(html);
    if (text.trim()) {
      return parseWordText(text, imagesByLineIndex);
    }
    const { value: raw } = await mammoth.extractRawText({ arrayBuffer: buffer });
    return parseWordText(raw);
  }

  if (ext === "xlsx" || ext === "xls" || ext === "csv") {
    const workbook = XLSX.read(buffer, { type: "array" });
    const firstSheet = workbook.SheetNames[0];
    if (!firstSheet) return [];
    const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(
      workbook.Sheets[firstSheet],
      { defval: "" }
    );

    const parsed: ImportedSoal[] = [];
    for (const row of rows) {
      const normalized: Record<string, string> = {};
      for (const [k, v] of Object.entries(row)) {
        normalized[k.trim().toLowerCase()] = String(v ?? "").trim();
      }

      const teks =
        normalized["pertanyaan"] ||
        normalized["soal"] ||
        normalized["question"] ||
        "";
      if (!teks) continue;

      const opsiEntries: { huruf: string; teks: string }[] = [];
      for (const h of ["A", "B", "C", "D", "E"]) {
        const val =
          normalized[h.toLowerCase()] ||
          normalized[`opsi ${h.toLowerCase()}`] ||
          normalized[`pilihan ${h.toLowerCase()}`] ||
          "";
        if (val) {
          opsiEntries.push({ huruf: h, teks: val });
        }
      }

      parsed.push({
        id: parsed.length + 1,
        teks,
        opsi:
          opsiEntries.length >= 2
            ? buildOpsi(opsiEntries)
            : buildOpsi([
                { huruf: "A", teks: "" },
                { huruf: "B", teks: "" },
                { huruf: "C", teks: "" },
                { huruf: "D", teks: "" },
              ]),
      });
    }
    return parsed;
  }

  throw new Error("Format file harus .docx (Word), .xlsx, .xls, atau .csv.");
}

export function downloadPsikotesCsvTemplate() {
  const csv = [
    "Pertanyaan,A,B,C,D,E",
    '"Saya lebih suka bekerja secara terstruktur dengan target jelas","Sangat Setuju","Setuju","Netral","Kurang Setuju","Tidak Setuju"',
    '"Jika menghadapi masalah baru, saya mencari akar penyebabnya terlebih dahulu","Selalu","Sering","Kadang-kadang","Jarang","Tidak Pernah"',
  ].join("\n");

  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "template_soal_psikotes.csv";
  a.click();
  URL.revokeObjectURL(url);
}
