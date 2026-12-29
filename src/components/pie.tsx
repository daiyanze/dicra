/**
 * The parts of one whole: a pie, or a ring with the sum in it.
 *
 *   <PieChart label="Sales by channel" data={[{ name: "Shop", value: 620 }, { name: "Web", value: 380 }]} />        ring: with the sum in the middle
 *
 * Two to six parts that add up to something. To tell sizes apart, or more parts, a <BarChart across> is read better. The numbers stand beside it, in words and
 * per cent, so nobody has to go by the colours. Looks: shapes/pie.css over chart.css.
 */
/** @jsxRuntime automatic */
/** @jsxImportSource dicranum */
import { oops } from "../dev";
import { computed, signal } from "../reactive";
import { CHART_WORDS, type ChartWords } from "../words";

export interface PiePart {
  name: string;
  value: number;
  /** Which of the theme's six colours; left out: its place in the list. */
  color?: 1 | 2 | 3 | 4 | 5 | 6;
}
/** A piece of a ring from a to b, both parts of 1, clockwise from the top. In a box of 100 round 0,0. */
export const slice = (a: number, b: number, inner: number, outer = 49) => {
  // all of it is two halves: an arc cannot end where it began
  if (b - a > 0.9999)
    return `M0 -${outer}A${outer} ${outer} 0 1 1 0 ${outer}A${outer} ${outer} 0 1 1 0 -${outer}Z${inner ? `M0 -${inner}A${inner} ${inner} 0 1 0 0 ${inner}A${inner} ${inner} 0 1 0 0 -${inner}Z` : ""}`;
  const at = (t: number, r: number) =>
      `${(r * Math.sin(t * 2 * Math.PI)).toFixed(3)} ${(-r * Math.cos(t * 2 * Math.PI)).toFixed(3)}`,
    big = b - a > 0.5 ? 1 : 0;
  return `M${at(a, outer)}A${outer} ${outer} 0 ${big} 1 ${at(b, outer)}L${inner ? `${at(b, inner)}A${inner} ${inner} 0 ${big} 0 ${at(a, inner)}` : "0 0"}Z`;
};
export function PieChart({
  label,
  hideLabel,
  data,
  ring,
  size = 180,
  format,
  words: said,
}: {
  label: string;
  hideLabel?: boolean;
  data: readonly PiePart[] | (() => readonly PiePart[]);
  ring?: boolean;
  /** In px. */
  size?: number;
  format?: (n: number) => string;
  words?: Partial<ChartWords>;
}) {
  const words = { ...CHART_WORDS, ...said },
    on = signal(-1),
    say = format ?? ((n: number) => n.toLocaleString(words.locale)),
    per = (n: number) =>
      n.toLocaleString(words.locale, { style: "percent", maximumFractionDigits: 0 });
  const parts = computed(() => {
    const all = typeof data === "function" ? data() : data;
    if (all.length > 6)
      throw oops(
        `<PieChart label="${label}"> has ${all.length} parts. It takes up to six: add the small ones up into one called "Other", or draw a <BarChart across>.`,
      );
    if (all.some((p) => !(p.value >= 0)))
      throw oops(
        `<PieChart label="${label}">: a part is less than nothing, or no number. Parts of a whole are 0 or more.`,
      );
    const sum = all.reduce((a, p) => a + p.value, 0);
    let from = 0;
    return {
      sum,
      all: all.map((p, i) => {
        const a = from;
        from += sum ? p.value / sum : 0;
        return { ...p, a, b: from, c: p.color ?? i + 1 };
      }),
    };
  });
  return (
    <figure class="cht pie">
      <figcaption class={{ "ui-sr": hideLabel }}>{label}</figcaption>
      <div class="pie-all">
        <svg
          aria-hidden="true"
          viewBox="-50 -50 100 100"
          width={size}
          height={size}
          onPointerLeave={() => {
            on.value = -1;
          }}
        >
          {() => {
            const { all, sum } = parts.value;
            return sum ? (
              all.map(
                (p, i) =>
                  p.b > p.a && (
                    <path
                      class="pie-part"
                      data-c={p.c}
                      data-pale={() => on.value >= 0 && on.value !== i}
                      d={slice(p.a, p.b, ring ? 32 : 0)}
                      onPointerEnter={() => {
                        on.value = i;
                      }}
                    />
                  ),
              )
            ) : (
              <path class="pie-none" d={slice(0, 1, ring ? 32 : 0)} />
            );
          }}
          {ring && (
            <text class="pie-sum" text-anchor="middle" dy=".36em">
              {() => {
                const p = parts.value.all[on.value];
                return say(p ? p.value : parts.value.sum);
              }}
            </text>
          )}
        </svg>
        <table>
          <tbody>
            {() =>
              parts.value.all.map((p, i) => (
                <tr
                  data-pale={() => on.value >= 0 && on.value !== i}
                  onPointerEnter={() => {
                    on.value = i;
                  }}
                  onPointerLeave={() => {
                    on.value = -1;
                  }}
                >
                  <th scope="row">
                    <i data-c={p.c} />
                    {p.name}
                  </th>
                  <td>{say(p.value)}</td>
                  <td>{parts.value.sum ? per(p.value / parts.value.sum) : words.none}</td>
                </tr>
              ))
            }
          </tbody>
          {!ring && (
            <tfoot>
              <tr>
                <th scope="row">{words.total}</th>
                <td>{() => say(parts.value.sum)}</td>
                <td />
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    </figure>
  );
}
