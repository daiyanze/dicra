/**
 * A number for each pair of two lists, as the strength of a colour: orders by day of the week and hour, visits by page and month.
 *
 *   <Heatmap label="Orders by hour" data={rows} x="hour" y="day" value="orders" />        a row of data: { hour: "09", day: "Mon", orders: 12 }
 *
 * For a pattern in many numbers; to read or compare a few exactly, a table or a <BarChart>. Numbers below 0 have a colour of their own. The pointer and the arrow keys, up and
 * down too, say each number, and it opens as a table. Looks: shapes/heat.css over chart.css.
 */
/** @jsxRuntime automatic */
/** @jsxImportSource dicranum */
import { cut, wide } from "../charts/scale";
import { oops, peekAt } from "../dev";
import { createChart } from "../headless/chart";
import { computed, signal } from "../reactive";
import { CHART_WORDS, type ChartWords } from "../words";
import { beside, ChartBox } from "../charts/box";

type Of<R, V> = Extract<keyof R, string> | ((row: R) => V);
export interface HeatmapProps<R> {
  label: string;
  /** The label is only for screen readers. */
  hideLabel?: boolean;
  data: readonly R[] | (() => readonly R[]);
  /** Where a row stands along the top, and which line it is in. */
  x: Of<R, string | number>;
  y: Of<R, string | number>;
  /** The number, null where there is none. A pair that no row has is none too. */
  value: Of<R, number | null>;
  /** The columns and the lines in their order. Left out: as they first come in data. */
  xs?: readonly (string | number)[];
  ys?: readonly (string | number)[];
  /** What the lines are, as the head of their column in the table. */
  yName?: string;
  /** The number with the full colour. Left out: the largest there is. Give it to compare two of them. */
  most?: number;
  /** The height of a line, in px. */
  row?: number;
  format?: (n: number) => string;
  busy?: () => boolean;
  words?: Partial<ChartWords>;
}

export function Heatmap<R>(o: HeatmapProps<R>) {
  const words = { ...CHART_WORDS, ...o.words },
    { label, row = 28 } = o,
    width = signal(640);
  const get = <V,>(of: Of<R, V>, r: R) => (typeof of === "function" ? of(r) : (r[of] as V));
  const read = computed(() => {
    const data = typeof o.data === "function" ? o.data() : o.data,
      xs = new Map((o.xs ?? []).map((x, i) => [String(x), i])),
      ys = new Map((o.ys ?? []).map((y, i) => [String(y), i])),
      at = data.map((r, i) => {
        const x = String(get(o.x, r)),
          y = String(get(o.y, r)),
          v = get(o.value, r) ?? null;
        if (v !== null && !Number.isFinite(v))
          throw oops(
            `chart "${label}": value gives ${peekAt(v)} in row ${i}. It must be a number, or null where there is none.`,
          );
        if (!xs.has(x)) xs.set(x, xs.size);
        if (!ys.has(y)) ys.set(y, ys.size);
        return { x, y, v };
      });
    const n = xs.size,
      cells: (number | null)[] = Array(n * ys.size).fill(null),
      set = new Set<number>();
    let low = 0,
      high = 0;
    for (const { x, y, v } of at) {
      const i = ys.get(y)! * n + xs.get(x)!;
      if (set.has(i))
        throw oops(
          `chart "${label}": two rows stand at ${x}, ${y}. Add them up first: each pair has one number.`,
        );
      set.add(i);
      cells[i] = v;
      low = Math.min(low, v ?? 0);
      high = Math.max(high, v ?? 0);
    }
    return {
      xs: [...xs.keys()],
      ys: [...ys.keys()],
      cells,
      low,
      high,
      most: o.most ?? Math.max(high, -low, 0),
    };
  });
  const now = computed(() => {
    const { xs, ys } = read.value,
      w = width.value,
      left = Math.min(w * 0.35, Math.max(0, ...ys.map(wide))) + 14,
      cell = (w - left) / Math.max(1, xs.length),
      // every so many columns are named, so that no name touches the next
      each = Math.max(1, Math.ceil((Math.max(0, ...xs.map(wide)) + 8) / cell));
    return { left, cell, each };
  });
  const height = computed(() => 22 + Math.max(2, read.value.ys.length) * row);
  const say = (v: number | null) =>
    v === null ? words.none : o.format ? o.format(v) : v.toLocaleString(words.locale);
  /** How strong the colour is, in per cent: what is something is never quite as pale as nothing. */
  const strong = (v: number) => {
    const { most } = read.value;
    return v && most ? Math.round(12 + 88 * Math.min(1, Math.abs(v) / most)) : 5;
  };
  const c = createChart({
    label,
    count: () => read.value.cells.length,
    row: () => read.value.xs.length,
    from: "first",
    says: (i) => {
      const { xs, ys, cells } = read.value;
      return `${ys[Math.floor(i / xs.length)]}, ${xs[i % xs.length]}: ${say(cells[i])}`;
    },
    find: (px, py) => {
      const { xs, ys } = read.peek(),
        { left, cell } = now.peek(),
        x = Math.floor((px - left) / cell),
        y = Math.floor((py - 22) / row);
      return x < 0 || y < 0 || x >= xs.length || y >= ys.length ? -1 : y * xs.length + x;
    },
  });
  const place = (i: number) => {
    const n = read.value.xs.length,
      { left, cell } = now.value;
    return { x: left + (i % n) * cell, y: 22 + Math.floor(i / n) * row };
  };
  const box = (i: number) => {
    const { x, y } = place(i),
      gap = now.value.cell > 8 ? 2 : 0.5;
    return {
      x: (x + gap / 2).toFixed(1),
      y: y + 1,
      width: Math.max(0.5, now.value.cell - gap).toFixed(1),
      height: row - 2,
    };
  };
  return (
    <ChartBox
      label={label}
      hideLabel={o.hideLabel}
      busy={o.busy}
      words={words}
      plot={c.plot}
      width={width}
      height={height}
      some={() => read.value.cells.length > 0}
      legend={() => {
        const { low, most } = read.value;
        return (
          most > 0 && (
            <div class="heat-key">
              <span>{say(low < 0 ? -most : 0)}</span>
              <i data-both={low < 0} aria-hidden="true" />
              <span>{say(most)}</span>
            </div>
          )
        );
      }}
      tip={() => {
        const i = c.at.value;
        if (i === null) return null;
        const { xs, ys, cells } = read.value,
          { x, y } = place(i),
          half = now.value.cell / 2;
        return (
          <div
            class="cht-tip"
            style={beside(x + half, y + row / 2, width.value, height.value, row / 2 + 4)}
          >
            <div>{`${ys[Math.floor(i / xs.length)]}, ${xs[i % xs.length]}`}</div>
            <b>{say(cells[i])}</b>
          </div>
        );
      }}
      table={() => {
        const { xs, ys, cells } = read.value;
        return (
          <table>
            <thead>
              <tr>
                {o.yName ? <th scope="col">{o.yName}</th> : <td />}
                {xs.map((x) => (
                  <th scope="col">{x}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {ys.map((y, k) => (
                <tr>
                  <th scope="row">{y}</th>
                  {xs.map((_, i) => (
                    <td>{say(cells[k * xs.length + i])}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        );
      }}
    >
      {() => {
        const { xs, ys, cells } = read.value,
          { left, cell, each } = now.value;
        return (
          <>
            {xs.map(
              (x, i) =>
                i % each === 0 && (
                  <text x={left + (i + 0.5) * cell} y="14" text-anchor="middle">
                    {cut(x, Math.max(cell * each, 24))}
                  </text>
                ),
            )}
            {ys.map((y, k) => (
              <text x={left - 8} y={22 + (k + 0.5) * row} dy=".35em" text-anchor="end">
                {cut(y, left - 8)}
              </text>
            ))}
            {cells.map((v, i) =>
              v === null ? (
                <rect class="heat-none" {...box(i)} />
              ) : (
                <rect
                  class="heat-cell"
                  data-c={v < 0 ? 2 : 1}
                  style={`--heat:${strong(v)}%`}
                  {...box(i)}
                />
              ),
            )}
          </>
        );
      }}
      {() => c.at.value !== null && <rect class="heat-on" {...box(c.at.value)} />}
    </ChartBox>
  );
}
