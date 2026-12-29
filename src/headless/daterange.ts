/**
 * A first and a last day, picked from a calendar, typed, or taken from a shortcut, with no looks. <DateRange>
 * (components/filters.tsx) is it ready made.
 *
 *   const d = createDateRange({ id: "when", value });      // value = signal<Filter>({ from: "2026-12-01", to: "2026-12-24" })
 *
 * Days are strings, 2026-12-05. Either end may be left out, and may be given in part when typed: 2026, 2026-12. The second press in the
 * calendar takes the span; Escape leaves the old one. In the calendar the arrows move a day or a week, Home and End to the ends of the
 * week, Page Up and Page Down a month, with Shift a year.
 *
 * Styles hang on day data-mark="only|start|in|end", data-out (another month), aria-disabled, aria-current; trigger data-state, data-empty.
 */
import type { Filter } from "../data/view";
import type { JSX } from "../jsx-runtime";
import { computed, onCleanup, onMount, signal, type ReadSignal, type Signal } from "../reactive";
import { popover, type Popover } from "../ui/popover";
import { FILTER_WORDS, type FilterWords } from "../words";

type Tag<K extends keyof HTMLElementTagNameMap> = Omit<JSX.IntrinsicElements[K], "children">;

const pad = (n: number, w = 2) => String(n).padStart(w, "0");
const iso = (d: Date) =>
  `${pad(d.getUTCFullYear(), 4)}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
const at = (s: string) => {
  const [y, m = 1, d = 1] = s.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
};
/** The day n days later. */
export const addDays = (day: string, n: number) => {
  const d = at(day);
  d.setUTCDate(d.getUTCDate() + n);
  return iso(d);
};
/** The same day n months later, or the last one of a shorter month. */
export const addMonths = (day: string, n: number) => {
  const d = at(day),
    to = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + n + 1, 0));
  to.setUTCDate(Math.min(d.getUTCDate(), to.getUTCDate()));
  return iso(to);
};
/** Today where the reader is. */
export const today = () => {
  const d = new Date();
  return `${pad(d.getFullYear(), 4)}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};
/** What was typed as a day or a part of one (2026/2/3 is 2026-02-03); "" for nothing, null when it is none. */
export function typedDay(s: string): string | null {
  if (!s.trim()) return "";
  const m = /^(\d{4})(?:[-/.](\d{1,2})(?:[-/.](\d{1,2}))?)?$/.exec(s.trim());
  if (!m) return null;
  const day = [m[1], m[2], m[3]]
    .filter(Boolean)
    .map((x) => x.padStart(2, "0"))
    .join("-");
  return iso(at(day)).startsWith(day) ? day : null;
}
/** The days of a month in weeks, with those of the months beside it that fill the first and the last. */
export function weeksOf(month: string, weekStart = 1): string[][] {
  const first = `${month.slice(0, 7)}-01`,
    lead = (at(first).getUTCDay() - weekStart + 7) % 7,
    out: string[][] = [];
  for (
    let d = addDays(first, -lead);
    !out.length || d.slice(0, 7) === first.slice(0, 7);
    d = addDays(d, 7)
  )
    out.push(Array.from({ length: 7 }, (_, i) => addDays(d, i)));
  return out;
}
/** A span in a few words: "2026-12-01 – …" */
export const spanText = (f: Filter) =>
  !f.from && !f.to ? "" : f.from === f.to ? f.from! : `${f.from || "…"} – ${f.to || "…"}`;

/** Making a format takes the browser long: each is made once for the page. */
const formats = new Map<string, Intl.DateTimeFormat>();
export function formatFor(locale: string | undefined, f: Intl.DateTimeFormatOptions) {
  const key = `${locale} ${JSON.stringify(f)}`;
  let made = formats.get(key);
  if (!made) formats.set(key, (made = new Intl.DateTimeFormat(locale, { ...f, timeZone: "UTC" })));
  return made;
}

export interface DateRangeOptions {
  id: string;
  value: Signal<Filter>;
  /** The first and the last day that can be picked. */
  min?: string;
  max?: string;
  /** One day, taken by the first press: from and to are the same. */
  one?: boolean;
  /** It stays open when a day was pressed: something else is chosen beside the day. */
  stay?: boolean;
  words?: Partial<FilterWords>;
}

export interface DateRange {
  open: ReadSignal<boolean>;
  /** The month on show, by its first day, and its name. */
  month: ReadSignal<string>;
  title: ReadSignal<string>;
  weeks: ReadSignal<string[][]>;
  /** The names of the days of the week, short and whole. */
  weekdays: readonly (readonly [string, string])[];
  label: Tag<"label">;
  trigger: Tag<"button">;
  panel: Tag<"div">;
  /** A text field for one end. */
  input(end: "from" | "to"): Tag<"input">;
  /** The <table> of the month, and the button of a day in its <td {...cell(d)}>. */
  grid: Tag<"table">;
  cell(day: string): Tag<"td">;
  day(day: string): Tag<"button">;
  /** Another month: -1, 1; a year: -12, 12. */
  turn(months: number): Tag<"button">;
  /** The last n days up to today; null: no span at all. */
  shortcut(n: number | null): Tag<"button">;
  /** Closes it, with the focus back on the button. */
  close(): void;
}

export function createDateRange(o: DateRangeOptions): DateRange {
  const words = { ...FILTER_WORDS, ...o.words },
    open = signal(false),
    start = signal(""),
    over = signal(""),
    focus = signal("");
  const month = computed(() => `${(focus.value || "2000-01").slice(0, 7)}-01`),
    weeks = computed(() => (open.value ? weeksOf(month.value, words.weekStart) : []));
  const name = (day: string, f: Intl.DateTimeFormatOptions) =>
    formatFor(words.locale, f).format(at(day));
  const usable = (d: string) => (!o.min || d >= o.min) && (!o.max || d <= o.max);
  let button!: HTMLButtonElement,
    panel!: HTMLElement,
    table!: HTMLElement,
    box: Popover | undefined;
  onMount(() => {
    box = popover({
      button,
      panel,
      fixed: true,
      onOpen() {
        const { from, to } = o.value.peek(),
          now = today(),
          near = to || from || (o.max && o.max < now ? o.max : o.min && o.min > now ? o.min : now);
        start.value = over.value = "";
        // a day given in part stands for its first
        focus.value = iso(at(near));
        open.value = true;
        box!.place();
        toDay();
      },
      onClose() {
        open.value = false;
      },
    });
    onCleanup(() => box!.close());
  });
  const toDay = () =>
    table
      .querySelector<HTMLElement>(`[data-day="${focus.peek()}"]`)
      ?.focus({ preventScroll: true });
  const take = (f: Filter) => {
    const { from, to } = f;
    o.value.value = { ...(from && { from }), ...(to && { to }) };
    if (o.stay) toDay();
    else box!.close(true);
  };
  function pick(d: string) {
    if (!usable(d)) return;
    const a = start.peek();
    focus.value = d;
    if (o.one) take({ from: d, to: d });
    else if (!a) {
      start.value = over.value = d;
      toDay();
    } else take(a < d ? { from: a, to: d } : { from: d, to: a });
  }
  function go(to: string) {
    focus.value = o.min && to < o.min ? o.min : o.max && to > o.max ? o.max : to;
    if (start.peek()) over.value = focus.peek();
  }
  const mark = (d: string) => {
    const a = start.value,
      b = over.value || a,
      { from = "", to = "" } = a
        ? a < b
          ? { from: a, to: b }
          : { from: b, to: a }
        : o.value.value;
    if (!from && !to) return undefined;
    const first = !!from && d.startsWith(from) && (from.length === 10 || d === iso(at(from))),
      last = to.length === 10 && d === to;
    if (first && last) return "only";
    if (first) return "start";
    if (last) return "end";
    return d >= from && (!to || d.slice(0, to.length) <= to) ? "in" : undefined;
  };
  const inputs: Partial<Record<"from" | "to", HTMLInputElement>> = {};
  /** What the two fields say, taken when both can be read. */
  function typed(e: KeyboardEvent) {
    if (e.key !== "Enter" || e.isComposing) return;
    e.preventDefault();
    const [a, b] = (["from", "to"] as const).map((k) => {
      const d = typedDay(inputs[k]!.value);
      inputs[k]!.setAttribute("aria-invalid", String(d === null));
      return d;
    });
    if (a === null || b === null) {
      (a === null ? inputs.from : inputs.to)!.focus();
      return;
    }
    take(a && b && a > b ? { from: b, to: a } : { from: a, to: b });
  }
  return {
    open,
    month,
    weeks,
    title: computed(() => name(month.value, { month: "long", year: "numeric" })),
    // 2024-01-01 was a Monday
    get weekdays() {
      return Array.from({ length: 7 }, (_, i) => {
        const d = addDays("2024-01-01", (i + words.weekStart + 6) % 7);
        return [name(d, { weekday: "short" }), name(d, { weekday: "long" })] as const;
      });
    },
    label: { id: `${o.id}-label`, for: o.id },
    trigger: {
      id: o.id,
      type: "button",
      "aria-haspopup": "dialog",
      "aria-expanded": "false",
      "aria-controls": `${o.id}-panel`,
      "data-state": () => (open.value ? "open" : "closed"),
      "data-empty": () => !spanText(o.value.value),
      ref: (el) => {
        button = el;
      },
      onKeyDown: (e) => {
        if (e.key === "ArrowDown") {
          e.preventDefault();
          box!.open();
        }
      },
    },
    panel: {
      id: `${o.id}-panel`,
      role: "dialog",
      "aria-labelledby": `${o.id}-label`,
      hidden: true,
      ref: (el) => {
        panel = el;
      },
      onFocusOut: (e) => {
        const to = e.relatedTarget as Node | null;
        if (to && !panel.contains(to) && to !== button) box!.close();
      },
    },
    input: (end) => ({
      type: "text",
      inputmode: "numeric",
      autocomplete: "off",
      maxlength: 10,
      placeholder: words[end],
      "aria-label": words[end],
      ref: (el) => {
        inputs[end] = el;
      },
      onKeyDown: typed,
      value: () => {
        void open.value;
        const a = start.value,
          b = over.value;
        return a ? (end === "from" ? (a < b ? a : b) : a < b ? b : a) : (o.value.value[end] ?? "");
      },
      onInput: (e) => e.currentTarget.removeAttribute("aria-invalid"),
    }),
    grid: {
      role: "grid",
      "aria-label": () => name(month.value, { month: "long", year: "numeric" }),
      ref: (el) => {
        table = el;
      },
      onPointerOver: (e) => {
        const d = (e.target as HTMLElement).closest<HTMLElement>("[data-day]")?.dataset.day;
        if (d && start.peek()) over.value = d;
      },
      onKeyDown: (e) => {
        const d = focus.peek(),
          k = e.key,
          week = (at(d).getUTCDay() - words.weekStart + 7) % 7,
          months = e.shiftKey ? 12 : 1;
        const to = (
          {
            ArrowLeft: () => addDays(d, -1),
            ArrowRight: () => addDays(d, 1),
            ArrowUp: () => addDays(d, -7),
            ArrowDown: () => addDays(d, 7),
            Home: () => addDays(d, -week),
            End: () => addDays(d, 6 - week),
            PageUp: () => addMonths(d, -months),
            PageDown: () => addMonths(d, months),
          } as Record<string, () => string>
        )[k]?.();
        if (!to) return;
        e.preventDefault();
        go(to);
        toDay();
      },
    },
    cell: (d) => ({ role: "gridcell", "aria-selected": () => mark(d) !== undefined }),
    day: (d) => ({
      type: "button",
      "data-day": d,
      "aria-label": name(d, { weekday: "long", year: "numeric", month: "long", day: "numeric" }),
      "aria-disabled": usable(d) ? undefined : "true",
      "aria-current": d === today() ? "date" : undefined,
      "data-out": () => d.slice(0, 7) !== month.value.slice(0, 7),
      "data-mark": () => mark(d),
      tabindex: () => (d === focus.value ? 0 : -1),
      onClick: () => pick(d),
    }),
    turn: (n) => ({
      type: "button",
      "aria-label":
        n < 0
          ? words[n === -1 ? "previousMonth" : "previousYear"]
          : words[n === 1 ? "nextMonth" : "nextYear"],
      onClick: () => go(addMonths(focus.peek(), n)),
    }),
    shortcut: (n) => ({
      type: "button",
      onClick: () => take(n === null ? {} : { from: addDays(today(), 1 - n), to: today() }),
    }),
    close: () => box!.close(true),
  };
}
