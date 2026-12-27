/**
 * Charts of rows: a line, an area or bars for each series, drawn as SVG in the theme's colours.
 *
 *   <LineChart label="Orders a day" data={days} x="day" series={[{ key: "orders", label: "Orders" }, { key: "returns", label: "Returns" }]} />
 *   <BarChart label="Sales by country" data={countries} x="name" series={[{ key: "sales", label: "Sales" }]} across />
 *   <Sparkline label="Users, last 30 days" values={[3, 5, 4, 8]} />
 *
 * data is a list, or a function that reads a signal. Every chart shows its numbers under the pointer, at the arrow keys, and as a table
 * under it. Looks: shapes/chart.css. Without looks: headless/chart.ts and charts/plot.ts.
 */
/** @jsxRuntime automatic */
/** @jsxImportSource dicra */
import { smoothArea, smoothLine, straightLine, type Pt } from "../charts/path";
import { nearest, plot, type Plot, type PlotInput } from "../charts/plot";
import type { X } from "../charts/scale";
import { oops } from "../dev";
import { createChart } from "../headless/chart";
import { computed, onCleanup, onMount, signal } from "../reactive";
import { CHART_WORDS, type ChartWords } from "../words";

export interface Series<R> {
  label: string;
  /** The field of a row that holds the number, or a function that gives it. null where there is none: a line has a gap there. */
  key: Extract<keyof R, string> | ((row: R) => number | null);
  /** Which of the theme's six colours. Left out: its place in the list. Give it when series come and go, so that each keeps its own. */
  color?: 1 | 2 | 3 | 4 | 5 | 6;
}
export interface ChartProps<R> {
  label: string;
  /** The label is only for screen readers. */
  hideLabel?: boolean;
  data: readonly R[] | (() => readonly R[]);
  /** Where a row stands: a field or a function. A Date, a number or text like 2026-12-05 stands at its value on a line, anything else beside the last. */
  x: Extract<keyof R, string> | ((row: R) => X);
  /** What x is, as the head of its column in the table. */
  xName?: string;
  /** One to six. */
  series: readonly Series<R>[];
  /** In px, with the axis. */
  height?: number;
  /** Writes a number, "$1,200"; short is true on the axis, where there is little room. */
  format?: (n: number, short: boolean) => string;
  xLabel?: (x: X) => string;
  /** True while newer rows are on their way: the old ones stay, paler. */
  busy?: () => boolean;
  words?: Partial<ChartWords>;
}
type Kind = Pick<PlotInput, "kind" | "stacked" | "across" | "fit" | "smooth">;

/** The end of a bar is round, and only that one: the corners are cut in CSS, so a theme can say how much. */
const Drawing = ({ p, color, o }: { p: Plot; color: (s: number) => number; o: Kind }) => (
  <>
    {p.grid.map((g) =>
      o.across ? (
        <line class="cht-grid" x1={g.at} x2={g.at} y1={p.top} y2={p.bottom} />
      ) : (
        <line class="cht-grid" x1={p.left} x2={p.right} y1={g.at} y2={g.at} />
      ),
    )}
    {p.grid.map((g) =>
      o.across ? (
        <text x={g.at} y={p.bottom + 16} text-anchor="middle">
          {g.text}
        </text>
      ) : (
        <text x={p.left - 8} y={g.at} dy=".35em" text-anchor="end">
          {g.text}
        </text>
      ),
    )}
    {p.names.map((x) =>
      o.across ? (
        <text x={p.left - 8} y={x.at} dy=".35em" text-anchor="end">
          {x.text}
        </text>
      ) : (
        <text x={x.at} y={p.bottom + 17} text-anchor="middle">
          {x.text}
        </text>
      ),
    )}
    {p.bars.map((b) => (
      <rect
        class="cht-bar"
        data-c={color(b.s)}
        data-end={b.end}
        x={b.x.toFixed(1)}
        y={b.y.toFixed(1)}
        width={b.w.toFixed(1)}
        height={b.h.toFixed(1)}
      />
    ))}
    {p.lines.map((l) => (
      <g data-c={color(l.s)}>
        {l.area && <path class="cht-area" data-stacked={o.stacked} d={l.area} />}
        <path class="cht-line" d={l.line} />
        {l.alone.map(([x, y]) => (
          <circle class="cht-dot" cx={x} cy={y} r="3" />
        ))}
      </g>
    ))}
    {p.tips.map((t) => (
      <text class="cht-value" x={t.x} y={t.y} dy=".35em">
        {t.text}
      </text>
    ))}
    {(o.kind === "bar" || !o.fit) &&
      (o.across ? (
        <line class="cht-zero" x1={p.zero} x2={p.zero} y1={p.top} y2={p.bottom} />
      ) : (
        <line class="cht-zero" x1={p.left} x2={p.right} y1={p.zero} y2={p.zero} />
      ))}
  </>
);

function Chart<R>({ p: o, kind }: { p: ChartProps<R>; kind: Kind }) {
  const { label, series, x } = o,
    words = { ...CHART_WORDS, ...o.words },
    bar = kind.kind === "bar",
    across = !!kind.across;
  if (!series.length || series.length > 6)
    throw oops(
      `chart "${label}" has ${series.length} series. It takes one to six${series.length ? `: more cannot be told apart. Add the small ones up into one called "Other", or draw several charts` : ""}.`,
    );
  const color = (s: number) => series[s].color ?? s + 1,
    twice = series.find((_, s) => series.some((_, t) => t < s && color(t) === color(s)));
  if (twice)
    throw oops(
      `chart "${label}": two series have the same color, one of them "${twice.label}". Give every series its own from 1 to 6, or none.`,
    );
  const rows = computed(() => (typeof o.data === "function" ? o.data() : o.data)),
    width = signal(640),
    open = signal(false);
  const read = computed(() => ({
    xs: rows.value.map((r) => (typeof x === "function" ? x(r) : r[x]) as X),
    values: series.map(({ key }) =>
      rows.value.map((r) => (typeof key === "function" ? key(r) : r[key]) as number | null),
    ),
  }));
  const height = computed(
    () =>
      o.height ??
      (across
        ? Math.max(1, rows.value.length) *
            (kind.stacked || series.length === 1 ? 28 : 8 + series.length * 18) +
          (series.length > 1 ? 22 : 0)
        : 240),
  );
  const now = computed(() =>
    plot({
      ...kind,
      ...read.value,
      label,
      names: series.map((s) => s.label),
      width: width.value,
      height: height.value,
      locale: words.locale,
      format: o.format,
      xLabel: o.xLabel,
    }),
  );
  const say = (v: number | null) =>
    v === null ? words.none : o.format ? o.format(v, false) : v.toLocaleString(words.locale);
  const sum = (i: number) => say(read.value.values.reduce((a, l) => a + (l[i] ?? 0), 0)),
    total = !!kind.stacked && series.length > 1;
  const says = (i: number) =>
    `${now.value.a.full(i)}: ${series.map((s, k) => `${series.length > 1 ? `${s.label} ` : ""}${say(read.value.values[k][i])}`).join(", ")}${total ? `, ${words.total} ${sum(i)}` : ""}`;
  const c = createChart({
    label,
    count: () => rows.value.length,
    says,
    down: across,
    from: bar && across ? "first" : "last",
    find: (px, py) => nearest(now.peek().at, across ? py : px),
  });

  /** What shows at the point being read: a band behind the bars, or a line through the dots. */
  const Behind = () => {
    const i = c.at.value,
      p = now.value;
    return (
      i !== null &&
      bar &&
      (across ? (
        <rect class="cht-band" x="0" y={p.at[i] - p.band / 2} width={width.value} height={p.band} />
      ) : (
        <rect
          class="cht-band"
          x={p.at[i] - p.band / 2}
          y={p.top}
          width={p.band}
          height={p.bottom - p.top}
        />
      ))
    );
  };
  const Over = () => {
    const i = c.at.value,
      p = now.value;
    return (
      i !== null &&
      !bar && (
        <>
          <line class="cht-cross" x1={p.at[i]} x2={p.at[i]} y1={p.top} y2={p.bottom} />
          {p.dots.map(
            (d, s) =>
              d[i] !== null && (
                <circle class="cht-dot" data-c={color(s)} cx={p.at[i]} cy={d[i]} r="4" />
              ),
          )}
        </>
      )
    );
  };
  const Tip = () => {
    const i = c.at.value,
      p = now.value;
    if (i === null) return null;
    const w = width.value,
      h = height.value,
      left = p.at[i] > w / 2,
      low = p.at[i] > h / 2;
    const place = across
      ? `right:0;${low ? `bottom:${h - p.at[i] + p.band / 2 + 4}px` : `top:${p.at[i] + p.band / 2 + 4}px`}`
      : `top:${p.top}px;${left ? `right:${w - p.at[i] + (bar ? p.band / 2 : 0) + 10}px` : `left:${p.at[i] + (bar ? p.band / 2 : 0) + 10}px`}`;
    return (
      <div class="cht-tip" style={place}>
        <div>{p.a.full(i)}</div>
        {series.map((s, k) => (
          <div>
            <i data-c={color(k)} />
            <b>{say(read.value.values[k][i])}</b> <span>{s.label}</span>
          </div>
        ))}
        {total && (
          <div>
            <i />
            <b>{sum(i)}</b> <span>{words.total}</span>
          </div>
        )}
      </div>
    );
  };

  return (
    <figure class="cht" aria-busy={o.busy}>
      <figcaption class={{ "ui-sr": o.hideLabel }}>{label}</figcaption>
      {series.length > 1 && (
        <ul class="cht-legend">
          {series.map((s, k) => (
            <li>
              <i data-c={color(k)} data-line={!bar} />
              {s.label}
            </li>
          ))}
        </ul>
      )}
      <div
        {...c.plot}
        class="cht-plot"
        ref={(el) => {
          onMount(() => {
            const measure = () => {
              if (el.clientWidth) width.value = el.clientWidth;
            };
            measure();
            const seen = new ResizeObserver(measure);
            seen.observe(el);
            onCleanup(() => seen.disconnect());
          });
        }}
      >
        <svg
          aria-hidden="true"
          viewBox={() => `0 0 ${width.value} ${height.value}`}
          width="100%"
          height={height}
        >
          {Behind}
          {() => rows.value.length > 0 && <Drawing p={now.value} color={color} o={kind} />}
          {Over}
        </svg>
        {() => (rows.value.length ? null : <p class="cht-none">{words.nothing}</p>)}
        {Tip}
      </div>
      <details
        class="cht-data"
        hidden={() => !rows.value.length}
        onToggle={(e) => {
          open.value = e.currentTarget.open;
        }}
      >
        <summary>{words.numbers}</summary>
        {() =>
          open.value && (
            <div role="region" aria-label={label} tabindex="0">
              <table>
                <thead>
                  <tr>
                    {o.xName ? <th scope="col">{o.xName}</th> : <td />}
                    {series.map((s) => (
                      <th scope="col">{s.label}</th>
                    ))}
                    {total && <th scope="col">{words.total}</th>}
                  </tr>
                </thead>
                <tbody>
                  {rows.value.map((_, i) => (
                    <tr>
                      <th scope="row">{now.value.a.full(i)}</th>
                      {series.map((_, k) => (
                        <td>{say(read.value.values[k][i])}</td>
                      ))}
                      {total && <td>{sum(i)}</td>}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        }
      </details>
    </figure>
  );
}

/** Change along time or a scale. smooth bends the line, and never past a number. fit lets the axis begin at the lowest number, not at 0. */
export const LineChart = <R,>(p: ChartProps<R> & { smooth?: boolean; fit?: boolean }) => (
  <Chart p={p} kind={{ kind: "line", smooth: p.smooth, fit: p.fit }} />
);
/** A line with the room under it filled. stacked puts the series on one another: parts of a whole over time. */
export const AreaChart = <R,>(p: ChartProps<R> & { smooth?: boolean; stacked?: boolean }) => (
  <Chart p={p} kind={{ kind: "area", smooth: p.smooth, stacked: p.stacked }} />
);
/** Amounts beside one another. across lays the bars down, for long names and rankings; stacked puts the series on one another. */
export const BarChart = <R,>(p: ChartProps<R> & { stacked?: boolean; across?: boolean }) => (
  <Chart p={p} kind={{ kind: "bar", stacked: p.stacked, across: p.across }} />
);

/** A line as small as a word, for a row of a table or beside a number. Its size: --spark-w and --spark-h. Say the last number in text beside it. */
export function Sparkline(p: {
  /** What it shows, for screen readers. */ label: string;
  values: readonly (number | null)[] | (() => readonly (number | null)[]);
  area?: boolean;
  smooth?: boolean;
  color?: 1 | 2 | 3 | 4 | 5 | 6;
  format?: (n: number) => string;
  words?: Partial<ChartWords>;
}) {
  const words = { ...CHART_WORDS, ...p.words },
    say = p.format ?? ((n: number) => n.toLocaleString(words.locale)),
    draw = p.smooth ? smoothLine : straightLine;
  const list = computed(() => (typeof p.values === "function" ? p.values() : p.values)),
    has = computed(() => list.value.filter((v) => v !== null));
  const text = () => {
    const l = has.value;
    return l.length
      ? `${p.label}: ${words.spark(say(l[0]), say(l[l.length - 1]), say(Math.min(...l)), say(Math.max(...l)))}`
      : `${p.label}: ${words.nothing}`;
  };
  return (
    <svg
      class="spark"
      role="img"
      aria-label={text}
      data-c={p.color ?? 1}
      viewBox="0 0 100 30"
      preserveAspectRatio="none"
    >
      {() => {
        const l = list.value,
          low = Math.min(...has.value),
          high = Math.max(...has.value),
          n = l.length;
        const pts = l.flatMap((v, i): Pt[] =>
            v === null
              ? []
              : [
                  [
                    n > 1 ? 2 + (i / (n - 1)) * 95 : 50,
                    high > low ? 27 - ((v - low) / (high - low)) * 24 : 15,
                  ],
                ],
          ),
          end = pts.at(-1);
        return (
          end && (
            <>
              {p.area && (
                <path
                  class="cht-area"
                  d={
                    p.smooth
                      ? smoothArea(pts, 30)
                      : pts.length > 1
                        ? `${draw(pts)}V30H${pts[0][0]}Z`
                        : ""
                  }
                />
              )}
              <path class="cht-line" d={draw(pts)} />
              <path class="spark-end" d={`M${end[0]},${end[1]}h0`} />
            </>
          )
        );
      }}
    </svg>
  );
}
