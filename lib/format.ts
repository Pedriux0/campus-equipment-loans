// Date formatting shared by public and staff pages. Client-safe.

/** YYYY-MM-DD -> "Fri, Dec 11, 2026" (parsed as UTC so it never shifts a day). */
export function formatDay(day: string): string {
  return new Date(`${day}T12:00:00Z`).toLocaleDateString("en-CA", {
    timeZone: "UTC", weekday: "short", month: "short", day: "numeric", year: "numeric",
  });
}

/** ISO timestamp -> "Dec 10, 2026, 3:28 p.m." in campus time. */
export function formatTimestamp(iso: string | null): string | null {
  if (!iso) return null;
  return new Date(iso).toLocaleString("en-CA", { timeZone: "America/Toronto", dateStyle: "medium", timeStyle: "short" });
}

/** ISO timestamp -> the campus calendar day "YYYY-MM-DD" (en-CA formats dates as YYYY-MM-DD). */
export function campusDayOf(iso: string): string {
  return new Date(iso).toLocaleDateString("en-CA", { timeZone: "America/Toronto" });
}
