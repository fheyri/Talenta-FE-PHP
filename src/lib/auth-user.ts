"use client";

import { useEffect, useState } from "react";

export type AdminDisplayUser = {
  nama: string;
  inisial: string;
  role: string;
};

const DEFAULT_ADMIN: AdminDisplayUser = {
  nama: "Admin BKK",
  inisial: "AB",
  role: "Admin",
};

function computeInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "AB";
  return parts
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join("");
}

function formatRoleLabel(rawRole: unknown): string {
  const r = String(rawRole ?? "").toLowerCase();
  if (r === "super_admin" || r === "super admin") return "Super Admin";
  if (r === "admin") return "Admin BKK";
  return rawRole ? String(rawRole) : "Admin";
}

export function useCurrentAdminUser(): AdminDisplayUser {
  const [adminUser, setAdminUser] = useState<AdminDisplayUser>(DEFAULT_ADMIN);

  useEffect(() => {
    try {
      const raw = localStorage.getItem("talenta_bkk_user");
      if (!raw) return;
      const parsed = JSON.parse(raw) as Record<string, unknown>;
      const nama = String(parsed.name ?? parsed.nama ?? "").trim();
      if (!nama) return;
      setAdminUser({
        nama,
        inisial: computeInitials(nama),
        role: formatRoleLabel(parsed.role),
      });
    } catch {
      // Ignore malformed localStorage
    }
  }, []);

  return adminUser;
}
