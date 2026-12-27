const dateTime = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});
const dateOnly = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
});
const whole = new Intl.NumberFormat("en-US");

export const NONE = "—";

export const formatDateTime = (value?: string | null) =>
  value ? dateTime.format(new Date(value)) : NONE;

export const formatDate = (value?: string | null) =>
  value ? dateOnly.format(new Date(value)) : NONE;

export const formatNumber = (value?: number | null) => (value == null ? NONE : whole.format(value));

export const formatPercent = (value?: number | null) =>
  value == null ? NONE : `${(value * 100).toFixed(1)}%`;

export const formatDecimal = (value?: number | null) => (value == null ? NONE : value.toFixed(3));

export function formatBytes(value?: number | null): string {
  if (value == null) return NONE;
  const units = ["B", "KB", "MB", "GB"];
  let size = value;
  let unit = 0;
  while (size >= 1024 && unit < units.length - 1) {
    size /= 1024;
    unit += 1;
  }
  return `${unit === 0 ? size : size.toFixed(1)} ${units[unit]}`;
}

export function formatDuration(seconds?: number | null): string {
  if (seconds == null) return NONE;
  if (seconds < 10) return `${seconds.toFixed(1)} s`;
  if (seconds < 60) return `${Math.round(seconds)} s`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} min ${Math.round(seconds % 60)} s`;
  return `${Math.floor(minutes / 60)} h ${minutes % 60} min`;
}

export const plural = (count: number, word: string) =>
  `${formatNumber(count)} ${word}${count === 1 ? "" : "s"}`;
