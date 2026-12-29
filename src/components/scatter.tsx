/**
 * Two numbers of each thing against one another: a dot for each, to see whether they go together and what stands apart.
 *
 *   <ScatterChart label="Price and orders" data={products} x="price" y="orders" xName="Price" yName="Orders a week" name="title" group="kind" />
 *
 * size gives each dot a third number, as its area. A number over time is a <LineChart>. It is read as the other charts are: with the pointer, at the arrow keys from
 * left to right, and as a table. Looks: shapes/scatter.css over chart.css.
 */
/** @jsxRuntime automatic */
/** @jsxImportSource dicranum */
import { axisText, ticks, wide } from "../charts/scale";
import { oops, peekAt } from "../dev";
import { createChart } from "../headless/chart";
import { computed, signal } from "../reactive";
import { CHART_WORDS, type ChartWords } from "../words";
import { beside, ChartBox } from "../charts/box";

/** A field of a row, or a function that gives it. */
type Of<R, V> = Extract<keyof R, string> | ((row: R) => V);
export interface ScatterProps<R> {
  label: string;
  /** The label is only for screen readers. */
  hideLabel?: boolean;
  data: readonly R[] | (() => readonly R[]);
  /** The two numbers. A row without one of them (null) has no dot. */
  x: Of<R, number | null>;
  y: Of<R, number | null>;
  /** What they are: they stand at the axes, in the tip and over the table. */
  xName: string;
  yName: string;
  /** A third number, the area of the dot; and what it is. */
  size?: Of<R, number | null>;
  sizeName?: string;
  /** What a dot is called: the name of the product. */
  name?: Of<R, string>;
  /** The kind of a row: each has a colour, up to six. */
  group?: Of<R, string>;
  /** The kinds in the order of their colours, so that each keeps its own when others are filtered away. Left out: as they come. */
  groups?: readonly string[];
  /** The axes begin at 0. Without it they run over the numbers there are. */
  zero?: boolean;
  /** In px, with the axes. */
  height?: number;
  /** Writes the numbers of y, "$1,200", and those of x and of size; short is true on the axis. */
  format?: (n: number, short: boolean) => string;
  xFormat?: (n: number, short: boolean) => string;
  sizeFormat?: (n: number) => string;
  busy?: () => boolean;
  words?: Partial<ChartWords>;
}
const BIG = 20;

export function ScatterChart<R>(o: ScatterProps<R>) {
  const words = { ...CHART_WORDS, ...o.words },
    { label } = o,
    width = signal(640),
    height = signal(o.height ?? 300);
  const get =
    <V,>(of: Of<R, V>) =>
    (r: R) =>
      typeof of === "function" ? of(r) : (r[of] as V);
  const number = (of: Of<R, number | null>, what: string) => {
    const f = get(of);
    return (r: R, i: number) => {
      const v = f(r) ?? null;
      if (v !== null && !Number.isFinite(v))
        throw oops(
          `chart "${label}": ${what} gives ${peekAt(v)} in row ${i}. It must be a number, or null where there is none.`,
        );
      return v;
    };
  };
  const xOf = number(o.x, "x"),
    yOf = number(o.y, "y"),
    sizeOf = o.size && number(o.size, "size"),
    nameOf = o.name && get(o.name),
    groupOf = o.group && get(o.group);
  /** The dots from left to right, as the keys go. */
  const dots = computed(() =>
    (typeof o.data === "function" ? o.data() : o.data)
      .flatMap((r, i) => {
        const x = xOf(r, i),
          y = yOf(r, i),
          size = sizeOf ? sizeOf(r, i) : null;
        return x === null || y === null
          ? []
          : [{ x, y, size, name: nameOf?.(r), group: groupOf?.(r) ?? "" }];
      })
      .sort((a, b) => a.x - b.x || a.y - b.y),
  );
  const groups = computed(() => {
    const all = [...new Set([...(o.groups ?? []), ...dots.value.map((d) => d.group)])];
    if (all.length > 6)
      throw oops(
        `chart "${label}" has ${all.length} groups. It takes up to six: more cannot be told apart. Put the small ones into one called "Other".`,
      );
    return all;
  });
  const color = (g: string) => groups.value.indexOf(g) + 1;
  const say = (v: number, of?: (n: number, short: boolean) => string) =>
      of ? of(v, false) : v.toLocaleString(words.locale),
    facts = (d: (typeof dots.value)[number]): [string, string][] => [
      [o.xName, say(d.x, o.xFormat)],
      [o.yName, say(d.y, o.format)],
      ...(d.size === null
        ? []
        : [[o.sizeName ?? "", say(d.size, o.sizeFormat)] as [string, string]]),
    ],
    titleOf = (d: (typeof dots.value)[number]) => [d.name, d.group].filter(Boolean).join(", ");

  const now = computed(() => {
    const all = dots.value,
      w = width.value,
      h = height.value,
      ends = (list: number[], n: number) => {
        let min = o.zero ? 0 : Infinity,
          max = o.zero ? 0 : -Infinity;
        for (const v of list) {
          min = Math.min(min, v);
          max = Math.max(max, v);
        }
        return ticks(min > max ? 0 : min, min > max ? 1 : max, n);
      };
    const top = 26,
      bottom = h - 40;
    const ys = ends(
        all.map((d) => d.y),
        Math.max(2, Math.floor((bottom - top) / 48)),
      ),
      yText = o.format ? ys.map((v) => o.format!(v, true)) : axisText(ys, words.locale),
      left = Math.max(...yText.map(wide)) + 8;
    const xs = ends(
        all.map((d) => d.x),
        Math.max(2, Math.floor((w - left) / 90)),
      ),
      xText = o.xFormat ? xs.map((v) => o.xFormat!(v, true)) : axisText(xs, words.locale),
      right = w - Math.max(8, wide(xText.at(-1)!) / 2);
    const px = (v: number) => left + ((v - xs[0]) / (xs.at(-1)! - xs[0])) * (right - left),
      py = (v: number) => bottom - ((v - ys[0]) / (ys.at(-1)! - ys[0])) * (bottom - top);
    let most = 0;
    for (const d of all) most = Math.max(most, d.size ?? 0);
    return {
      left,
      right,
      top,
      bottom,
      x: xs.map((v, i) => ({ at: px(v), text: xText[i] })),
      y: ys.map((v, i) => ({ at: py(v), text: yText[i] })),
      at: all.map((d) => ({
        x: px(d.x),
        y: py(d.y),
        // the area goes with the number, not the width
        r: sizeOf ? Math.max(2, Math.sqrt(Math.max(0, d.size ?? 0) / (most || 1)) * BIG) : 4,
      })),
    };
  });
  const c = createChart({
    label,
    count: () => dots.value.length,
    from: "first",
    says: (i) => {
      const d = dots.value[i],
        t = titleOf(d);
      return `${t && `${t}: `}${facts(d)
        .map((f) => f.join(" ").trim())
        .join(", ")}`;
    },
    find: (x, y) => {
      let best = -1,
        far = Infinity;
      now.peek().at.forEach((p, i) => {
        const d = Math.max(0, Math.hypot(p.x - x, p.y - y) - p.r) + p.r / 1000;
        if (d < far) {
          far = d;
          best = i;
        }
      });
      return best;
    },
  });
  const Dots = () => {
    const p = now.value,
      all = dots.value;
    // large ones first, so that small ones lie over them
    if (sizeOf)
      return p.at
        .map((d, i) => ({ ...d, c: color(all[i].group) }))
        .sort((a, b) => b.r - a.r)
        .map((d) => (
          <circle
            class="sct-size"
            data-c={d.c}
            cx={d.x.toFixed(1)}
            cy={d.y.toFixed(1)}
            r={d.r.toFixed(1)}
          />
        ));
    // one path for all of a colour: thousands of dots cost no more than a line
    return groups.value.map((g) => (
      <path
        class="sct-dots"
        data-c={color(g)}
        d={p.at
          .filter((_, i) => all[i].group === g)
          .map((d) => `M${d.x.toFixed(1)},${d.y.toFixed(1)}h0`)
          .join("")}
      />
    ));
  };
  const drawing = () => {
    const p = now.value;
    return (
      <>
        {p.y.map((g) => (
          <>
            <line class="cht-grid" x1={p.left} x2={p.right} y1={g.at} y2={g.at} />
            <text x={p.left - 8} y={g.at} dy=".35em" text-anchor="end">
              {g.text}
            </text>
          </>
        ))}
        {p.x.map((g) => (
          <>
            <line class="cht-grid" x1={g.at} x2={g.at} y1={p.top} y2={p.bottom} />
            <text x={g.at} y={p.bottom + 17} text-anchor="middle">
              {g.text}
            </text>
          </>
        ))}
        <text class="cht-value" x="0" y="12">
          {o.yName}
        </text>
        <text class="cht-value" x={p.right} y={p.bottom + 36} text-anchor="end">
          {o.xName}
        </text>
        {Dots()}
      </>
    );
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
      some={() => dots.value.length > 0}
      legend={() =>
        o.group &&
        groups.value.length > 1 && (
          <ul class="cht-legend">
            {groups.value.map((g) => (
              <li>
                <i class="sct-key" data-c={color(g)} />
                {g}
              </li>
            ))}
          </ul>
        )
      }
      tip={() => {
        const i = c.at.value;
        if (i === null) return null;
        const p = now.value.at[i],
          d = dots.value[i],
          t = titleOf(d);
        return (
          <div class="cht-tip" style={beside(p.x, p.y, width.value, height.value, p.r + 8)}>
            {t && <div>{t}</div>}
            {facts(d).map(([name, v]) => (
              <p>
                <b>{v}</b> <span>{name}</span>
              </p>
            ))}
          </div>
        );
      }}
      table={() => (
        <table>
          <thead>
            <tr>
              {o.name && <td />}
              {o.group && <td />}
              <th scope="col">{o.xName}</th>
              <th scope="col">{o.yName}</th>
              {o.size && <th scope="col">{o.sizeName}</th>}
            </tr>
          </thead>
          <tbody>
            {dots.value.map((d) => (
              <tr>
                {o.name && <th scope="row">{d.name}</th>}
                {o.group && <td>{d.group}</td>}
                <td>{say(d.x, o.xFormat)}</td>
                <td>{say(d.y, o.format)}</td>
                {o.size && <td>{d.size === null ? words.none : say(d.size, o.sizeFormat)}</td>}
              </tr>
            ))}
          </tbody>
        </table>
      )}
    >
      {() => dots.value.length > 0 && drawing()}
      {() => {
        const i = c.at.value,
          p = i !== null && now.value.at[i];
        return (
          p && (
            <circle
              class="sct-on"
              data-c={color(dots.value[i!].group)}
              cx={p.x}
              cy={p.y}
              r={p.r + 2}
            />
          )
        );
      }}
    </ChartBox>
  );
}
