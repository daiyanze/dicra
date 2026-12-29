/** What every chart with a plot has round it: its name, the legend, the drawing as wide as its place, the tip, and the numbers as a table. */
/** @jsxRuntime automatic */
/** @jsxImportSource dicranum */
import type { Chart } from "../headless/chart";
import type { Child } from "../jsx-runtime";
import { onCleanup, onMount, signal, type ReadSignal, type Signal } from "../reactive";
import type { ChartWords } from "../words";

export function ChartBox({
  label,
  hideLabel,
  busy,
  words,
  plot,
  width,
  height,
  some,
  legend,
  tip,
  table,
  children,
}: {
  label: string;
  hideLabel?: boolean;
  busy?: () => boolean;
  words: ChartWords;
  plot: Chart["plot"];
  /** Measured here. */
  width: Signal<number>;
  height: ReadSignal<number>;
  /** Whether there is anything to draw. */
  some: () => boolean;
  legend?: Child;
  tip: () => Child;
  /** Drawn when it is opened. */
  table: () => Child;
  children: Child;
}) {
  const open = signal(false);
  return (
    <figure class="cht" aria-busy={busy}>
      <figcaption class={{ "ui-sr": hideLabel }}>{label}</figcaption>
      {legend}
      <div
        {...plot}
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
          {children}
        </svg>
        {() => (some() ? null : <p class="cht-none">{words.nothing}</p>)}
        {tip}
      </div>
      <details
        class="cht-data"
        hidden={() => !some()}
        onToggle={(e) => {
          open.value = e.currentTarget.open;
        }}
      >
        <summary>{words.numbers}</summary>
        {() =>
          open.value && (
            <div role="region" aria-label={label} tabindex="0">
              {table()}
            </div>
          )
        }
      </details>
    </figure>
  );
}
/** Where the tip stands beside a point: on the side with more room, and never outside the chart. */
export const beside = (x: number, y: number, w: number, h: number, far = 12) =>
  `${x > w / 2 ? `right:${w - x + far}px` : `left:${x + far}px`};${y > h / 2 ? `bottom:${Math.max(0, h - y + far)}px` : `top:${y + far}px`}`;
