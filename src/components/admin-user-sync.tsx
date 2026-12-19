"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

const PLACEHOLDER_NAMES = new Set(["Doni Subianto", "Fachry Achmad", "Fachry Ahmad"]);
const PLACEHOLDER_INITIALS = new Set(["DN", "FH", "FA"]);

function getLoggedInAdmin(): { nama: string; inisial: string } | null {
  try {
    const raw = localStorage.getItem("talenta_bkk_user");
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const nama = String(parsed.name ?? parsed.nama ?? "").trim();
    if (!nama) return null;
    const inisial = nama
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0].toUpperCase())
      .join("");
    return { nama, inisial: inisial || "AD" };
  } catch {
    return null;
  }
}

export function AdminUserSync() {
  const pathname = usePathname();

  useEffect(() => {
    const admin = getLoggedInAdmin();
    if (!admin) return;

    const applySync = () => {
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      let node: Node | null;
      while ((node = walker.nextNode())) {
        const val = node.nodeValue?.trim();
        if (!val) continue;
        if (PLACEHOLDER_NAMES.has(val) && val !== admin.nama) {
          node.nodeValue = admin.nama;
        } else if (PLACEHOLDER_INITIALS.has(val) && val !== admin.inisial) {
          node.nodeValue = admin.inisial;
        }
      }
    };

    applySync();
    const observer = new MutationObserver(() => applySync());
    observer.observe(document.body, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, [pathname]);

  return null;
}
