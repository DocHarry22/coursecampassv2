/** Parsing for the page-local form. Blank is missing; zero is a real mark. */
export function parseFitMark(raw: string): { mark?: number; error?: string } {
  if (!raw.trim()) return {};
  const mark = Number(raw);
  if (!Number.isFinite(mark) || !Number.isInteger(mark) || mark < 0 || mark > 100) return { error: "Enter a whole percentage from 0 to 100." };
  return { mark };
}
export function subjectLabel(id: string) { return id.split("-").map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(" "); }
export function courseDate(value: string) {
  const date = new Date(`${value}T12:00:00Z`);
  return Number.isFinite(date.getTime()) ? date.toLocaleDateString("en-ZA", { day: "numeric", month: "short", year: "numeric", timeZone: "Africa/Johannesburg" }) : value;
}
