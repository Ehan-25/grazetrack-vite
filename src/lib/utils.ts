// ============================================================
//  utils.ts — ported 1:1 from the original app's gt-utils.js so
//  dates, ids, and area math behave identically.
// ============================================================

export function uid(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID();
  return Date.now().toString(36) + Math.random().toString(36).slice(2);
}

export function positiveInteger(value: string): number | null {
  const parsed = Number(value);
  return value.trim() && Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
}

export function optionalPositiveNumber(value: string): { valid: boolean; value: number | null } {
  if (!value.trim()) return { valid: true, value: null };
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0
    ? { valid: true, value: parsed }
    : { valid: false, value: null };
}

export function todayStr(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Johannesburg' }).format(new Date());
}

export function addDays(d: string, n: number): string {
  const dt = new Date(`${d}T00:00:00Z`);
  dt.setUTCDate(dt.getUTCDate() + n);
  return dt.toISOString().slice(0, 10);
}

export function daysBetween(a: string, b: string): number {
  return Math.max(0, Math.round((+new Date(b) - +new Date(a)) / 86400000) + 1);
}

export function daysSince(d: string): number {
  return Math.round((+new Date(`${todayStr()}T00:00:00Z`) - +new Date(`${d}T00:00:00Z`)) / 86400000);
}

export function fmtDate(s: string): string {
  const [y, m, d] = s.split('-');
  return `${d}/${m}/${y}`;
}

export function cap(s: string): string {
  if (!s) return s;
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export function groupMark(type: string): string {
  const map: Record<string, string> = {
    cattle: 'CA', sheep: 'SH', goats: 'GO', horses: 'HO', pigs: 'PI', mixed: 'MX',
  };
  return map[(type || '').toLowerCase()] || 'AN';
}

export function download(filename: string, content: string, type: string) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([content], { type }));
  a.download = filename;
  a.click();
  URL.revokeObjectURL(a.href);
}
