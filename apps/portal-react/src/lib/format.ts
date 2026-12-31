export function formatWhen(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.slice(0, 16).replace("T", " ");
  return d.toLocaleString(undefined, {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatKg(kg: number | null | undefined): string {
  if (kg == null) return "—";
  return `${kg.toLocaleString()} kg`;
}

/** Paise → rupees display (100 paise = Rs 1). */
export function formatRs(paise: number | null | undefined): string {
  if (paise == null) return "—";
  return `Rs ${(paise / 100).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}