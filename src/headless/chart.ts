/**
 * Reading a chart point by point, with the pointer or the keys, with no looks. components/charts.tsx draws the charts on it.
 *
 *   const c = createChart({ label: "Orders", count: () => rows.value.length, says: (i) => "5 December: 340", find: (x, y) => 4 });
 *   <div {...c.plot}>...</div>       c.at.value is the point being read, or null
 *
 * The plot is one stop of the Tab key and a slider to a screen reader, which so hands it the arrows and reads what it says. Left and Right
 * go to the point beside, Page Up and Page Down a tenth, Home and End to the ends; Escape puts the point away. down: the points lie one under
 * another, and Down goes to the next. row: they lie in rows of so many, and Up and Down go to the one above and below.
 */
import type { JSX } from "../jsx-runtime";
import { computed, onCleanup, signal, type ReadSignal } from "../reactive";
import { onEscape } from "../ui/dom";

export interface ChartOptions {
  label: string;
  /** How many points there are now. */
  count: () => number;
  /** A point in words. */
  says: (i: number) => string;
  /** The point nearest to a place in the plot, in px from its corner; -1 for none. */
  find: (x: number, y: number) => number;
  down?: boolean;
  /** How many points stand in a row of a grid. */
  row?: () => number;
  /** Where the keys begin: the last point, unless "first". */
  from?: "first" | "last";
}
export interface Chart {
  at: ReadSignal<number | null>;
  plot: Omit<JSX.IntrinsicElements["div"], "children">;
}

export function createChart(o: ChartOptions): Chart {
  const set = signal<number | null>(null),
    kept = signal(o.from === "first" ? 0 : Infinity);
  let off = () => {};
  onCleanup(() => off());
  // the rows may have become fewer
  const clamp = (i: number) => Math.max(0, Math.min(o.count() - 1, i)),
    at = computed(() => (set.value === null || !o.count() ? null : clamp(set.value))),
    now = computed(() => clamp(kept.value));
  const go = (i: number) => {
    kept.value = set.value = clamp(i);
  };
  const point = (e: PointerEvent & { currentTarget: HTMLElement }) => {
    const r = e.currentTarget.getBoundingClientRect(),
      i = o.find(e.clientX - r.left, e.clientY - r.top);
    if (i >= 0) go(i);
  };
  return {
    at,
    plot: {
      role: "slider",
      tabindex: 0,
      "aria-label": o.label,
      "aria-orientation": o.down ? "vertical" : "horizontal",
      "aria-valuemin": 1,
      "aria-valuemax": () => Math.max(1, o.count()),
      "aria-valuenow": () => now.value + 1,
      "aria-valuetext": () => (o.count() ? o.says(now.value) : ""),
      "aria-disabled": () => !o.count(),
      onFocus: (e) => {
        const plot = e.currentTarget;
        off();
        off = onEscape(
          () => {
            set.value = null;
          },
          (t) => t === plot && set.peek() !== null,
        );
        if (set.peek() === null && o.count()) go(kept.peek());
      },
      onBlur: () => {
        off();
        set.value = null;
      },
      onPointerMove: point,
      onPointerDown: point,
      onPointerLeave: (e) => {
        if (e.pointerType === "mouse" && document.activeElement !== e.currentTarget)
          set.value = null;
      },
      onKeyDown: (e) => {
        if (e.altKey || e.ctrlKey || e.metaKey || !o.count()) return;
        const i = now.peek(),
          far = o.row ? o.row() * 5 : Math.max(1, Math.round(o.count() / 10)),
          line = o.row?.() ?? 1,
          low = o.down || o.row;
        const to = {
          ArrowRight: i + 1,
          ArrowLeft: i - 1,
          ArrowDown: low ? i + line : i - 1,
          ArrowUp: low ? i - line : i + 1,
          PageDown: low ? i + far : i - far,
          PageUp: low ? i - far : i + far,
          Home: 0,
          End: Infinity,
        }[e.key];
        if (to !== undefined) {
          e.preventDefault();
          // in a grid the column stays: past the last row there is none
          if (o.row && /Up|Down/.test(e.key) && (to < 0 || to >= o.count())) return;
          go(to);
        }
      },
    },
  };
}
