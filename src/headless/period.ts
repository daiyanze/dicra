/**
 * Months, quarters and years as text: "2026-12", "2026-Q4", "2026". With no DOM; <PeriodField> (components/when.tsx) is the field for them.
 *
 *   periodDays("2026-Q4")      { from: "2026-10-01", to: "2026-12-31" }: what a table, a server or <DateRange> filters with
 */
export type Period = "month" | "quarter" | "year";

/** How many of them a year has. */
export const perYear = { month: 12, quarter: 4, year: 1 } as const;
const pad = (n: number, w = 2) => String(n).padStart(w, "0");

/** Its place in the row of all of them, for reckoning: the month after n is n + 1. null: it is none. A day, or a smaller part of a year, stands for the one it is in. */
export function periodAt(by: Period, s: string): number | null {
  const m = /^(\d{4})(?:[-/. ]?q([1-4])|[-/.](\d{1,2})(?:[-/.]\d{1,2})?)?$/i.exec(s.trim());
  if (!m || (m[3] && !(Number(m[3]) >= 1 && Number(m[3]) <= 12))) return null;
  const year = Number(m[1]),
    month = m[3] ? Number(m[3]) - 1 : m[2] ? (Number(m[2]) - 1) * 3 : null;
  if (by === "year") return year;
  if (month === null || (by === "month" && m[2])) return null;
  return by === "month" ? year * 12 + month : year * 4 + Math.floor(month / 3);
}
/** The text of the one at that place. */
export function periodOf(by: Period, n: number): string {
  const per = perYear[by],
    year = pad(Math.floor(n / per), 4),
    k = (n % per) + 1;
  return by === "year" ? year : by === "quarter" ? `${year}-Q${k}` : `${year}-${pad(k)}`;
}
/** The first and the last day of a month, a quarter or a year. null when the text is none of them. */
export function periodDays(period: string): { from: string; to: string } | null {
  const by = /q/i.test(period) ? "quarter" : /^\d{4}$/.test(period.trim()) ? "year" : "month",
    n = periodAt(by, period);
  if (n === null) return null;
  const months = 12 / perYear[by],
    year = Math.floor(n / perYear[by]),
    start = (n % perYear[by]) * months,
    end = start + months;
  return {
    from: `${pad(year, 4)}-${pad(start + 1)}-01`,
    to: `${pad(year, 4)}-${pad(end)}-${new Date(Date.UTC(2000 + (year % 400), end, 0)).getUTCDate()}`,
  };
}
