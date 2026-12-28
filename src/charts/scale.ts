/** Where a chart's axes begin and end, what they say, and what fits beside what. No DOM in this file. */

/** A place along a chart: a name, a number, or a moment (a Date, or text as in 2026-12, 2026-12-05, 2026-12-05T10:00). */
export type X = string | number | Date;

/** Round numbers from below min to above max, about n of them. whole: none between two whole numbers, for what is counted. */
export function ticks(min: number, max: number, n: number, whole = false): number[] {
  if (min === max) {
    if (max > 0 && min >= 0) min = 0;
    else if (min < 0) max = 0;
    else max = 1;
  }
  const rough = (max - min) / Math.max(1, n),
    ten = 10 ** Math.floor(Math.log10(rough)),
    round = [1, 2, 2.5, 5, 10].map((m) => m * ten),
    step =
      round.find((s) => s >= rough * 0.999 && (!whole || Number.isInteger(s))) ??
      // under 0.1 a step, no round one is whole
      1;
  const first = Math.floor(min / step + 1e-9),
    last = Math.ceil(max / step - 1e-9);
  // by whole steps and rounded, so 0.1 + 0.2 stays 0.3
  return Array.from({ length: last - first + 1 }, (_, i) =>
    Number(((first + i) * step).toPrecision(12)),
  );
}

/** What an axis says: in full up to 9,999, else 10K, one style for all of it; in full too where the short ones would be the same. */
export function axisText(at: readonly number[], locale: string): string[] {
  const step = at.length > 1 ? Math.abs(at[1] - at[0]) : 1,
    full = new Intl.NumberFormat(locale, {
      maximumFractionDigits: Math.min(12, Math.max(0, 1 - Math.floor(Math.log10(step)))),
    });
  if (at.every((n) => Math.abs(n) < 10_000)) return at.map((n) => full.format(n));
  const short = new Intl.NumberFormat(locale, { notation: "compact", maximumFractionDigits: 1 }),
    out = at.map((n) => short.format(n));
  return new Set(out).size === out.length ? out : at.map((n) => full.format(n));
}

/** About how wide a text is, in px, at the size of an axis: enough to keep two from touching without measuring. */
export const wide = (s: string) => {
  let w = 0;
  for (const c of s) w += c > "\u2e80" ? 13 : 7.6;
  return w;
};
/** The text, cut to fit. */
export function cut(s: string, room: number): string {
  if (wide(s) <= room) return s;
  let out = "";
  for (const c of s) {
    if (wide(out + c) > room - 8) break;
    out += c;
  }
  return `${out.trimEnd()}…`;
}

const MONTH = /^\d{4}-\d\d$/,
  DAY = /^\d{4}-\d\d-\d\d$/,
  TIME = /^\d{4}-\d\d-\d\dT\d\d:\d\d/;
export interface Along {
  /** Where each stands by its value, when all are numbers or moments; else null, and they stand side by side. */
  by: number[] | null;
  /** For the axis, and in full for the tip and the table. */
  short: (i: number) => string;
  full: (i: number) => string;
  /** Months since the year 0, for a span long enough that the axis names months and not days. */
  month: {
    of: (i: number) => number;
    year: (i: number) => string;
    first: (i: number) => boolean;
  } | null;
}
/** Reads the places of a chart: what they are called and how far apart they stand. */
export function along(xs: readonly X[], locale: string, name?: (x: X) => string): Along {
  const text = xs.every((x) => typeof x === "string"),
    moments =
      !!xs.length &&
      (xs.every((x) => x instanceof Date) ||
        (text && [MONTH, DAY, TIME].some((r) => xs.every((x) => r.test(x)))));
  const by = moments
    ? xs.map((x) => (x instanceof Date ? x.getTime() : Date.parse(x as string)))
    : xs.length && xs.every((x) => typeof x === "number")
      ? (xs as number[])
      : null;
  if (!moments)
    return {
      by,
      short: (i) => (name ?? String)(xs[i]),
      full: (i) => (name ?? String)(xs[i]),
      month: null,
    };
  // a month or a day is the same everywhere; a time is the reader's
  const clock = xs[0] instanceof Date || TIME.test(xs[0] as string),
    months = text && MONTH.test(xs[0] as string),
    timeZone = clock ? undefined : "UTC";
  const f = (o: Intl.DateTimeFormatOptions) => {
    const g = new Intl.DateTimeFormat(locale, { ...o, timeZone });
    return (i: number) => g.format(by![i]);
  };
  const span = (by![by!.length - 1] - by![0]) / 864e5,
    long = months || span > 120,
    d = (i: number) => new Date(by![i]);
  const of = (i: number) =>
    clock
      ? d(i).getFullYear() * 12 + d(i).getMonth()
      : d(i).getUTCFullYear() * 12 + d(i).getUTCMonth();
  const full = months
    ? f({ month: "long", year: "numeric" })
    : clock
      ? f({ dateStyle: "medium", timeStyle: "short" })
      : f({ day: "numeric", month: "short", year: "numeric" });
  const short = long
    ? f({ month: "short" })
    : clock && span <= 2
      ? f({ hour: "2-digit", minute: "2-digit" })
      : f({ day: "numeric", month: "short" });
  if (name) return { by, short: (i) => name(xs[i]), full: (i) => name(xs[i]), month: null };
  return {
    by,
    short,
    full,
    month: long
      ? {
          of,
          year: f({ month: "short", year: "numeric" }),
          first: (i) =>
            i ? of(i) !== of(i - 1) : (clock ? d(i).getDate() : d(i).getUTCDate()) === 1,
        }
      : null,
  };
}

/** Which of the places the axis names: evenly spread, none touching another. at: their middles; room: the width of the drawing. */
export function pick(
  at: readonly number[],
  a: Along,
  room: number,
): { i: number; at: number; text: string }[] {
  const m = a.month;
  const put = (i: number, first: boolean) => {
    // a long span names the year once at its start, and again at each January
    const text = m && (first || m.of(i) % 12 === 0) ? m.year(i) : a.short(i),
      half = wide(text) / 2;
    return { i, text, half, at: Math.max(half, Math.min(room - half, at[i])) };
  };
  const fits = (list: number[]) => {
    const out = list.map((i, k) => put(i, !k));
    return out.every((x, k) => !k || x.at - out[k - 1].at >= x.half + out[k - 1].half + 8)
      ? out
      : null;
  };
  if (m) {
    const starts = at.map((_, i) => i).filter(m.first);
    for (const k of [1, 2, 3, 6, 12, 24, 60, 120, 600]) {
      const out = fits(starts.filter((i) => m.of(i) % k === 0));
      if (out && out.length > 1) return out;
    }
  }
  for (let k = 1; k < at.length; k++) {
    const some: number[] = [];
    for (let i = 0; i < at.length; i += k) some.push(i);
    const out = fits(some);
    if (out) return out;
  }
  return at.length ? [put(0, true)] : [];
}
