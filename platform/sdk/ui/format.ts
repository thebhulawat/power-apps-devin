/** "Nov 27, 2026, 09:10 UTC" */
export function formatWhen(d: Date) {
  return (
    d.toLocaleString("en-US", { timeZone: "UTC", month: "short", day: "numeric", year: "numeric", hour: "2-digit", minute: "2-digit", hour12: false }) +
    " UTC"
  );
}

/** Turns the audit before/after JSON into "status: pending → approved". */
export function describeChange(before: string | null, after: string | null): string {
  if (!before && !after) return "";
  const b = before ? JSON.parse(before) : {};
  const a = after ? JSON.parse(after) : {};
  return [...new Set([...Object.keys(b), ...Object.keys(a)])]
    .filter((k) => b[k] !== a[k])
    .map((k) => `${k}: ${b[k] ?? "none"} → ${a[k] ?? "none"}`)
    .join(" · ");
}
