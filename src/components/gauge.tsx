/**
 * Where one number stands between a lowest and a highest: how full a store is, a score, a load.
 *
 *   <Gauge label="Storage" value={() => used.value} max={500} format={(n) => `${n} GB`}
 *     bands={[{ upTo: 350, tone: "good", label: "Plenty left" }, { upTo: 450, tone: "warn", label: "Filling up" }, { upTo: 500, tone: "bad", label: "Nearly full" }]} />
 *
 * bands say what a number means, in a word and a colour. How far something has come is <Progress>; how a number changed is a <StatCard> or a chart. Looks: shapes/gauge.css.
 */
/** @jsxRuntime automatic */
/** @jsxImportSource dicranum */
import { oops } from "../dev";
import { computed } from "../reactive";
import { CHART_WORDS, type ChartWords } from "../words";
import { slice } from "./pie";

export interface GaugeBand {
  /** Its highest number; it begins where the one before it ends. */
  upTo: number;
  tone?: "good" | "warn" | "bad";
  /** What it means to be there: "Filling up". It stands under the number. */
  label?: string;
}
export function Gauge({
  label,
  hideLabel,
  value,
  min = 0,
  max = 100,
  bands,
  size = 200,
  format,
  words: said,
}: {
  label: string;
  /** The label is only for screen readers. */
  hideLabel?: boolean;
  /** null while nobody knows. */
  value: number | null | (() => number | null);
  min?: number;
  max?: number;
  /** From the lowest to the highest. */
  bands?: readonly GaugeBand[];
  /** The width, in px. */
  size?: number;
  format?: (n: number) => string;
  words?: Partial<ChartWords>;
}) {
  const words = { ...CHART_WORDS, ...said },
    say = format ?? ((n: number) => n.toLocaleString(words.locale));
  if (!(max > min))
    throw oops(`<Gauge label="${label}">: max (${max}) must be more than min (${min}).`);
  if (bands?.some((b, i) => i && b.upTo <= bands[i - 1].upTo))
    throw oops(`<Gauge label="${label}">: the bands must run from the lowest upTo to the highest.`);
  // two thirds of a ring, from the lower left to the lower right
  const at = (v: number) => (Math.max(0, Math.min(1, (v - min) / (max - min))) * 2) / 3 - 1 / 3;
  const now = computed(() => {
      const v = typeof value === "function" ? value() : value;
      return v === null || Number.isNaN(v) ? null : v;
    }),
    band = computed(() => {
      const v = now.value;
      return v === null ? undefined : (bands?.find((b) => v <= b.upTo) ?? bands?.at(-1));
    }),
    text = () => (now.value === null ? words.none : say(now.value));
  return (
    <figure
      class="gauge"
      role="meter"
      aria-label={label}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={() => now.value ?? undefined}
      aria-valuetext={() => [text(), band.value?.label].filter(Boolean).join(", ")}
      style={`max-width:${size}px`}
    >
      <figcaption class={{ "ui-sr": hideLabel }}>{label}</figcaption>
      <svg aria-hidden="true" viewBox="-50 -50 100 82" width="100%">
        <path class="gauge-bg" d={slice(-1 / 3, 1 / 3, 34, 44)} />
        {() => {
          const v = now.value;
          return (
            v !== null &&
            v > min && (
              <path
                class="gauge-fg"
                data-tone={band.value?.tone}
                d={slice(-1 / 3, at(v), 34, 44)}
              />
            )
          );
        }}
        {bands?.map((b, i) => {
          const from = at(i ? bands[i - 1].upTo : min) + (i ? 0.004 : 0),
            to = at(b.upTo);
          return (
            to > from && <path class="gauge-band" data-tone={b.tone} d={slice(from, to, 46.5)} />
          );
        })}
        <text class="gauge-value" text-anchor="middle" dy=".2em">
          {text}
        </text>
        <text class="gauge-word" text-anchor="middle" y="15">
          {() => band.value?.label ?? ""}
        </text>
        <text class="gauge-end" text-anchor="middle" x="-34" y="30">
          {say(min)}
        </text>
        <text class="gauge-end" text-anchor="middle" x="34" y="30">
          {say(max)}
        </text>
      </svg>
    </figure>
  );
}
