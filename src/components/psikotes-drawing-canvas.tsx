"use client";

import { useRef, useState } from "react";
import { Eraser, Pencil, Trash2, Undo2 } from "lucide-react";

type Tool = "pencil" | "eraser";

export function PsikotesDrawingCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [tool, setTool] = useState<Tool>("pencil");
  const [isDrawing, setIsDrawing] = useState(false);
  const [history, setHistory] = useState<ImageData[]>([]);

  function saveSnapshot() {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const snap = ctx.getImageData(0, 0, canvas.width, canvas.height);
    setHistory((prev) => [...prev.slice(-19), snap]);
  }

  function getPoint(e: React.PointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) * canvas.width) / rect.width,
      y: ((e.clientY - rect.top) * canvas.height) / rect.height,
    };
  }

  function handlePointerDown(e: React.PointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    saveSnapshot();
    const { x, y } = getPoint(e);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.lineWidth = tool === "eraser" ? 18 : 2.5;
    ctx.strokeStyle = tool === "eraser" ? "#FFFFFF" : "#181B21";
    setIsDrawing(true);
  }

  function handlePointerMove(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!isDrawing) return;
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    const { x, y } = getPoint(e);
    ctx.lineTo(x, y);
    ctx.stroke();
  }

  function handlePointerUp() {
    setIsDrawing(false);
  }

  function handleUndo() {
    if (history.length === 0) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const prevSnap = history[history.length - 1];
    ctx.putImageData(prevSnap, 0, 0);
    setHistory((prev) => prev.slice(0, -1));
  }

  function clearCanvas() {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    saveSnapshot();
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  }

  return (
    <div className="flex gap-3 rounded-xl border border-[#D9DBE1] bg-[#F8FAFC] p-3">
      {/* Toolbar di sebelah kiri: Pensil, Penghapus, Bersihkan */}
      <div className="flex flex-col gap-2">
        <button
          type="button"
          title="Pensil"
          onClick={() => setTool("pencil")}
          className={`flex h-10 w-10 items-center justify-center rounded-lg border transition-colors ${
            tool === "pencil"
              ? "border-[#2E62EA] bg-[#2E62EA] text-white"
              : "border-[#D9DBE1] bg-white text-[#181B21] hover:bg-[#EEF3FE]"
          }`}
        >
          <Pencil className="h-4 w-4" />
        </button>

        <button
          type="button"
          title="Penghapus"
          onClick={() => setTool("eraser")}
          className={`flex h-10 w-10 items-center justify-center rounded-lg border transition-colors ${
            tool === "eraser"
              ? "border-[#2E62EA] bg-[#2E62EA] text-white"
              : "border-[#D9DBE1] bg-white text-[#181B21] hover:bg-[#EEF3FE]"
          }`}
        >
          <Eraser className="h-4 w-4" />
        </button>

        <button
          type="button"
          title="Undo"
          onClick={handleUndo}
          disabled={history.length === 0}
          className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#D9DBE1] bg-white text-[#181B21] hover:bg-[#EEF3FE] disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Undo2 className="h-4 w-4" />
        </button>

        <button
          type="button"
          title="Hapus Semua"
          onClick={clearCanvas}
          className="mt-auto flex h-10 w-10 items-center justify-center rounded-lg border border-red-200 bg-white text-red-600 hover:bg-red-50"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>

      {/* Halaman Kosong untuk Gambar */}
      <div className="flex-1 overflow-hidden rounded-lg border border-dashed border-[#CBD5E1] bg-white">
        <canvas
          ref={canvasRef}
          width={760}
          height={340}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerLeave={handlePointerUp}
          className="h-[260px] w-full cursor-crosshair touch-none bg-white"
        />
      </div>
    </div>
  );
}
