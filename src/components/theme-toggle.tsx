"use client";

import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";

const STORAGE_KEY = "talenta_web_dark_mode";

export function ThemeToggle({ className = "" }: { className?: string }) {
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY) === "1";
    setIsDark(saved);
    document.documentElement.classList.toggle("dark", saved);
  }, []);

  function toggleTheme() {
    const next = !isDark;
    setIsDark(next);
    localStorage.setItem(STORAGE_KEY, next ? "1" : "0");
    document.documentElement.classList.toggle("dark", next);
  }

  return (
    <button
      type="button"
      onClick={toggleTheme}
      role="switch"
      aria-checked={isDark}
      aria-label={isDark ? "Aktifkan Mode Terang" : "Aktifkan Mode Gelap"}
      title={isDark ? "Mode Terang" : "Mode Gelap"}
      className={`relative inline-flex h-[38px] w-[72px] shrink-0 cursor-pointer items-center justify-between rounded-full border p-1 transition-colors duration-200 ${
        isDark
          ? "border-[#334066] bg-[#252E4A]"
          : "border-[#E2E8F0] bg-white shadow-sm"
      } ${className}`}
    >
      {/* Thumb lingkaran biru yang bergeser */}
      <span
        className={`absolute left-1 top-1 h-[30px] w-[30px] rounded-full bg-[#2F52E0] shadow-md transition-transform duration-200 ease-out ${
          isDark ? "translate-x-[34px]" : "translate-x-0"
        }`}
      />
      <span className="relative z-10 flex h-[30px] w-[30px] items-center justify-center">
        <Sun
          className={`h-4 w-4 transition-colors ${
            isDark ? "text-[#A3ACCB]" : "text-white"
          }`}
        />
      </span>
      <span className="relative z-10 flex h-[30px] w-[30px] items-center justify-center">
        <Moon
          className={`h-4 w-4 transition-colors ${
            isDark ? "text-white" : "text-[#94A3B8]"
          }`}
        />
      </span>
    </button>
  );
}
