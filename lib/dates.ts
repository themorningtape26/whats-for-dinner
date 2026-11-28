export function isoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function today(): string {
  return isoDate(new Date());
}

export function addDays(iso: string, n: number): string {
  const [y, m, d] = iso.split("-").map(Number);
  return isoDate(new Date(y, m - 1, d + n));
}

export function daysUntil(iso: string): number {
  const [y, m, d] = iso.split("-").map(Number);
  const target = new Date(y, m - 1, d).getTime();
  const [ty, tm, td] = today().split("-").map(Number);
  const now = new Date(ty, tm - 1, td).getTime();
  return Math.round((target - now) / 86400000);
}

export function dayShort(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-US", { weekday: "short" }).toUpperCase();
}

export function shelfLabel(iso?: string): string {
  if (!iso) return "";
  const n = daysUntil(iso);
  if (n < 0) return "PAST DATE";
  if (n === 0) return "TODAY";
  if (n === 1) return "1 DAY";
  if (n < 7) return `${n} DAYS`;
  const w = Math.round(n / 7);
  return w === 1 ? "1 WEEK" : `${w} WEEKS`;
}
