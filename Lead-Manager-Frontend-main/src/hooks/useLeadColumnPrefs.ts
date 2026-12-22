import { useEffect, useState } from "react";
import {
  LEAD_COLUMNS,
  LEAD_DEFAULT_COLUMNS,
  LEAD_COLUMNS_STORAGE_KEY,
  sortLeadColumns,
  type LeadColumnKey,
} from "@/lib/leadColumns";

/** Kam se kam itne column hamesha table me rahenge (table khali na ho jaye). */
const MIN_COLUMNS = 1;

const loadColumns = (): LeadColumnKey[] => {
  if (typeof window === "undefined") return [...LEAD_DEFAULT_COLUMNS];
  const raw = window.localStorage.getItem(LEAD_COLUMNS_STORAGE_KEY);
  if (!raw) return [...LEAD_DEFAULT_COLUMNS];
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      const filtered = parsed.filter((k) =>
        LEAD_COLUMNS.includes(k as LeadColumnKey)
      ) as LeadColumnKey[];
      return filtered.length >= MIN_COLUMNS
        ? sortLeadColumns(filtered)
        : [...LEAD_DEFAULT_COLUMNS];
    }
  } catch {
    // ignore
  }
  return [...LEAD_DEFAULT_COLUMNS];
};

export const useLeadColumnPrefs = () => {
  const [visibleColumns, setVisibleColumns] =
    useState<LeadColumnKey[]>(loadColumns);

  useEffect(() => {
    if (typeof window === "undefined") return;
    window.localStorage.setItem(
      LEAD_COLUMNS_STORAGE_KEY,
      JSON.stringify(visibleColumns)
    );
  }, [visibleColumns]);

  const toggleColumn = (key: LeadColumnKey, checked: boolean) => {
    setVisibleColumns((prev) => {
      if (checked) {
        return prev.includes(key) ? prev : sortLeadColumns([...prev, key]);
      }
      const next = prev.filter((k) => k !== key);
      // aakhri column off nahi hone dete
      return next.length >= MIN_COLUMNS ? next : prev;
    });
  };

  const resetColumns = () => setVisibleColumns([...LEAD_DEFAULT_COLUMNS]);

  return { visibleColumns, setVisibleColumns, toggleColumn, resetColumns };
};
