/** What a chart draws and where, worked out from numbers: no DOM in this file, so it can be tested and runs on a server. */
import { oops } from "../dev";
import { between, smoothArea, smoothLine, straightLine, type Pt } from "./path";
import { along, axisText, cut, pick, ticks, wide, type Along, type X } from "./scale";

export interface PlotInput {
  kind: "line" | "area" | "bar";
  /** The chart's label, for what goes wrong. */
  label: string;
  xs: readonly X[];
  names: readonly string[];
  /** One list for each series, as long as xs; null where there is no number. */
  values: readonly (readonly (number | null)[])[];
  width: number;
  height: number;
  stacked?: boolean;
  /** Bars that run to the right, one under another. */
  across?: boolean;
  /** The axis runs over the numbers there are, and need not hold 0. */
  fit?: boolean;
  smooth?: boolean;
  locale: string;
  /** Writes a number; short: for the axis. */
  format?: (n: number, short: boolean) => string;
  xLabel?: (x: X) => string;
}
export interface Bar {
  s: number;
  i: number;
  x: number;
  y: number;
  w: number;
  h: number;
  /** the side that is the end of the bar, and round */ end?: "up" | "down" | "right" | "left";
}
export interface Plot {
  /** The part the numbers are drawn in. */
  left: number;
  top: number;
  right: number;
  bottom: number;
  a: Along;
  /** The lines of the axis of numbers, and what they say; where 0 is, or the end nearest to it. */
  grid: { at: number; text: string }[];
  zero: number;
  names: { i: number; at: number; text: string }[];
  /** The middle of each place along the chart, and how much room one has. */
  at: number[];
  band: number;
  lines: {
    s: number;
    line: string;
    area: string;
    /** numbers with none beside them */ alone: Pt[];
  }[];
  bars: Bar[];
  /** The number at the end of each bar, when there is one series across. */
  tips: { i: number; x: number; y: number; text: string; before: boolean }[];
  /** Where the line of a series is at a place, for the dot on it. */
  dots: (number | null)[][];
}

const bad = (o: PlotInput, what: string) => oops(`chart "${o.label}": ${what}`);

export function plot(o: PlotInput): Plot {
  const { kind, values, xs, width, height } = o,
    n = xs.length,
    bar = kind === "bar",
    across = bar && !!o.across,
    stacked = !!o.stacked && values.length > 1,
    a = along(xs, o.locale, o.xLabel);
  values.forEach((list, s) =>
    list.forEach((v, i) => {
      if (v !== null && !Number.isFinite(v))
        throw bad(
          o,
          `series "${o.names[s]}" gives ${JSON.stringify(v) ?? "undefined"} in row ${i}. It must be a number, or null where there is none.`,
        );
      if (v !== null && v < 0 && stacked && !bar)
        throw bad(
          o,
          `series "${o.names[s]}" is ${v} in row ${i}, and a stacked area cannot go below 0. Leave stacked out, or use <LineChart>.`,
        );
    }),
  );
  const by = bar ? null : a.by;
  a.by?.forEach((v, i) => {
    if (Number.isNaN(v)) throw bad(o, `row ${i} has no date in x: ${String(xs[i])}.`);
    if (by && i && v <= by[i - 1])
      throw bad(
        o,
        `the rows must run from the lowest x to the highest, each once: row ${i} (${a.full(i)}) comes after ${a.full(i - 1)}. Sort them first, or reverse a list that is newest first.`,
      );
  });

  // from: where each piece begins, to: where it ends, in the chart's own numbers
  const up = xs.map(() => 0),
    down = xs.map(() => 0);
  const span = values.map((list) =>
    list.map((v, i): [number, number] | null => {
      if (v === null) return null;
      if (!stacked) return [0, v];
      const side = v < 0 ? down : up,
        from = side[i];
      return [from, (side[i] += v)];
    }),
  );
  let min = Infinity,
    max = -Infinity;
  for (const list of span)
    for (const p of list)
      if (p) {
        min = Math.min(min, p[1]);
        max = Math.max(max, p[1]);
      }
  if (min > max) min = max = 0;
  if (!o.fit) {
    min = Math.min(0, min);
    max = Math.max(0, max);
  }
  const steps = ticks(
    min,
    max,
    Math.max(2, Math.floor((across ? width - 120 : height) / (across ? 90 : 48))),
    values.every((list) => list.every((v) => v === null || Number.isInteger(v))),
  );
  const says = o.format ? steps.map((v) => o.format!(v, true)) : axisText(steps, o.locale),
    said = (v: number) => (o.format ? o.format(v, false) : v.toLocaleString(o.locale));

  // one series across: each bar says its number, and no axis is needed
  const single = across && values.length === 1,
    room = across
      ? Math.min(width * 0.4, Math.max(0, ...xs.map((_, i) => wide(a.short(i))))) + 8
      : Math.max(...says.map(wide)) + 8;
  const tail = single
    ? Math.max(0, ...values[0].map((v) => (v === null || v < 0 ? 0 : wide(said(v))))) + 6
    : across
      ? wide(says.at(-1)!) / 2
      : 0;
  const left = room,
    top = across ? 0 : 8,
    right = Math.max(left + 1, width - Math.max(bar ? 0 : 6, tail)),
    bottom = height - (single ? 0 : 22);
  // across, the first and the last number are the axis's ends only when it is drawn
  const lo = single ? min : steps[0],
    hi = single ? (max === min ? min + 1 : max) : steps.at(-1)!;
  const num = across
    ? (v: number) => left + ((v - lo) / (hi - lo)) * (right - left)
    : (v: number) => bottom - ((v - lo) / (hi - lo)) * (bottom - top);
  const zero = num(Math.max(lo, Math.min(hi, 0)));

  const long = across ? bottom - top : right - left,
    start = across ? top : left,
    band = long / Math.max(1, n);
  const at = xs.map((_, i) =>
    bar
      ? start + band * (i + 0.5)
      : by && n > 1
        ? left + ((by[i] - by[0]) / (by[n - 1] - by[0])) * long
        : n > 1
          ? left + (i / (n - 1)) * long
          : left + long / 2,
  );

  const bars: Bar[] = [],
    lines: Plot["lines"] = [],
    tips: Plot["tips"] = [];
  if (bar) {
    const side = stacked ? 1 : Math.max(1, values.length),
      gap = band / side > 6 ? 2 : band / side > 3 ? 1 : 0,
      thick = Math.max(
        0.5,
        Math.min(24, (band - Math.max(gap, band > 8 ? band * 0.25 : 0) - gap * (side - 1)) / side),
      );
    span.forEach((list, s) =>
      list.forEach((p, i) => {
        if (!p || p[0] === p[1]) return;
        const less = p[1] < p[0],
          outer =
            !stacked ||
            !span
              .slice(s + 1)
              .some((l) => l[i] && l[i]![0] !== l[i]![1] && l[i]![1] < l[i]![0] === less);
        const from = num(p[0]),
          to = num(p[1]),
          trim = stacked && p[0] !== 0 && Math.abs(to - from) > 3 ? 2 : 0,
          size = Math.max(1, Math.abs(to - from) - trim);
        const first =
          at[i] - (thick * side + gap * (side - 1)) / 2 + (stacked ? 0 : s * (thick + gap));
        // the end stays where the number is; what is trimmed or added is at the other side
        const near = to < from ? to : to - size;
        bars.push(
          across
            ? {
                s,
                i,
                x: near,
                y: first,
                w: size,
                h: thick,
                end: outer ? (less ? "left" : "right") : undefined,
              }
            : {
                s,
                i,
                x: first,
                y: near,
                w: thick,
                h: size,
                end: outer ? (less ? "down" : "up") : undefined,
              },
        );
      }),
    );
    if (single)
      values[0].forEach((v, i) => {
        if (v !== null)
          tips.push({
            i,
            x: v < 0 ? zero + 6 : num(v) + 6,
            y: at[i],
            text: said(v),
            before: false,
          });
      });
  } else {
    const draw = o.smooth ? smoothLine : straightLine;
    span.forEach((list, s) => {
      const out = { s, line: "", area: "", alone: [] as Pt[] };
      for (let i = 0; i < n; i++) {
        const run: Pt[] = [],
          under: Pt[] = [];
        for (; i < n && list[i]; i++) {
          run.push([at[i], num(list[i]![1])]);
          under.push([at[i], num(list[i]![0])]);
        }
        if (run.length === 1) out.alone.push(run[0]);
        if (run.length < 2) continue;
        out.line += draw(run);
        if (kind === "area")
          out.area += stacked
            ? between(run, under, draw)
            : o.smooth
              ? smoothArea(run, zero)
              : between(
                  run,
                  run.map((q): Pt => [q[0], zero]),
                  draw,
                );
      }
      lines.push(out);
    });
  }
  return {
    left,
    top,
    right,
    bottom,
    a,
    zero,
    at,
    band,
    bars,
    lines,
    tips,
    grid: single ? [] : steps.map((v, i) => ({ at: num(v), text: says[i] })),
    names: across
      ? xs.map((_, i) => ({ i, at: at[i], text: cut(a.short(i), room - 8) }))
      : pick(at, a, width),
    dots: span.map((list) => list.map((p) => p && num(p[1]))),
  };
}

/** The place nearest to a point along the chart. at runs upwards. */
export function nearest(at: readonly number[], x: number): number {
  let a = 0,
    b = at.length - 1;
  while (b - a > 1) {
    const m = (a + b) >> 1;
    if (at[m] < x) a = m;
    else b = m;
  }
  return b < 0 ? -1 : x - at[a] <= at[b] - x ? a : b;
}
