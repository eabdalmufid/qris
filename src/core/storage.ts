import type { FeeType, SavedQRIS } from "./types";

const SAVED_QRIS_KEY = "qris_dinamis_saved_v1";
const ACTIVE_QRIS_KEY = "qris_dinamis_active_id_v1";

function isValidFeeType(value: unknown): value is FeeType {
  return value === "none" || value === "fixed" || value === "percentage";
}

function isSavedQRIS(item: unknown): item is SavedQRIS {
  if (!item || typeof item !== "object") return false;
  const obj = item as Record<string, unknown>;
  return (
    typeof obj.id === "string" &&
    typeof obj.label === "string" &&
    typeof obj.qrisString === "string" &&
    typeof obj.merchantName === "string" &&
    typeof obj.merchantCity === "string" &&
    (obj.defaultMerchantName === undefined || typeof obj.defaultMerchantName === "string") &&
    isValidFeeType(obj.defaultFeeType) &&
    typeof obj.defaultFeeValue === "string" &&
    typeof obj.createdAt === "number" &&
    typeof obj.updatedAt === "number"
  );
}

export function loadSavedQRIS(): { items: SavedQRIS[]; error?: string } {
  try {
    const raw = localStorage.getItem(SAVED_QRIS_KEY);
    if (!raw) return { items: [] };
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return { items: [], error: "Format penyimpanan lokal tidak sesuai." };
    }
    const items = parsed.filter(isSavedQRIS).sort((a, b) => b.updatedAt - a.updatedAt);
    return { items };
  } catch {
    return {
      items: [],
      error: "Gagal membaca daftar QRIS dari penyimpanan lokal.",
    };
  }
}

export function persistSavedQRIS(items: SavedQRIS[]): { ok: boolean; error?: string } {
  try {
    localStorage.setItem(SAVED_QRIS_KEY, JSON.stringify(items));
    return { ok: true };
  } catch {
    return {
      ok: false,
      error: "Penyimpanan lokal penuh atau diblokir oleh browser.",
    };
  }
}

export function loadActiveQRISId(): string | null {
  try {
    return localStorage.getItem(ACTIVE_QRIS_KEY);
  } catch {
    return null;
  }
}

export function persistActiveQRISId(id: string | null): void {
  try {
    if (id) {
      localStorage.setItem(ACTIVE_QRIS_KEY, id);
    } else {
      localStorage.removeItem(ACTIVE_QRIS_KEY);
    }
  } catch {
    // Ignore storage write errors for non-critical active selection.
  }
}

export function createSavedQRISId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `qris-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

