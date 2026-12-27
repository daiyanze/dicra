/**
 * A data table with no looks: order, pages, filters, chosen columns and picked rows, for rows at hand or on a server.
 * <DataTable> (components/table.tsx) draws one ready made; for your own markup spread the sets on your elements:
 *
 *   const table = createTable({ columns, key: (r) => r.id, source: localSource(rows, columns), url: true });
 *   <th {...table.head(c)}><button {...table.sortButton(c)}>{c.label}</button></th>
 *   <TableFilter table={table} column="status" />   <input {...table.pick(row)} />   <button {...table.expander(row)}>…</button>   <button {...table.turn("next")}>Next</button>
 *
 * Call it in a component's or a page's body: it ends with them. The source runs in an effect, so a signal it reads before
 * its first await (a day picked elsewhere) asks for the rows again by itself.
 *
 * Styles hang on: head and cell data-align, sort button data-state="asc|desc|none", row data-selected, data-open and aria-current, turn button aria-disabled.
 */
import {
  type DataColumn,
  isFilter,
  pageOf,
  valueOf,
  viewFromUrl,
  viewToUrl,
  type Filter,
  type Page,
  type Sort,
  type Source,
  type View,
} from "../data/view";
import { DEV, oops, peekAt, warn } from "../dev";
import type { Child, JSX } from "../jsx-runtime";
import { appUrl } from "../platform";
import {
  computed,
  drawnFirst,
  effect,
  members,
  onCleanup,
  signal,
  Source as Changing,
  untrack,
  type ReadSignal,
  type Signal,
} from "../reactive";
import { setQuery } from "../url";
import type { FilterWords } from "../words";

export interface Column<R> extends DataColumn<R> {
  label: string;
  /** What the cell shows. Left out: the value as text. */
  cell?: (row: R) => Child;
  /**
   * Instead of cell, for a cell that keeps something: a field, an open menu, a player. It is drawn once for each row and stays when the row changes; row is a
   * signal, read in a function: live: (row) => <Note text={() => row.value.note} />
   */
  live?: (row: ReadSignal<R>) => Child;
  /** "end": numbers, in line at the right */
  align?: "end";
  /** Left out at first; the reader can bring it back (showColumn, the Columns menu). */
  hidden?: boolean;
  /** Any CSS width: "12rem" */
  width?: string;
  /** The cells stay on one line. Days and numbers (filter "date", align "end") do so by themselves. */
  nowrap?: true;
  /** The words for a value of a choice column, in its filter. */
  choice?: (value: string) => string;
}

export interface TableWords extends FilterWords {
  /** which rows of how many are on screen */
  rows: (from: number, to: number, of: number) => string;
  page: (page: number, of: number) => string;
  /** max: when no more than that can be picked */
  selected: (n: number, max?: number) => string;
  empty: string;
  none: string;
  clearFilters: string;
  failed: string;
  retry: string;
  first: string;
  previous: string;
  next: string;
  last: string;
  size: string;
  columns: string;
  pick: string;
  pickAll: string;
  /** The button that opens a row, and the head of its column. */
  details: string;
}
const n = (x: number) => x.toLocaleString("en-US");
/** Those of the filters are with the filters, unless they are given. */
export type WordsOfTable = Omit<TableWords, keyof FilterWords> &
  Partial<FilterWords> & { loading: string };
const WORDS: WordsOfTable = {
  loading: "Loading",
  rows: (a, b, of) => (of ? `${n(a)}–${n(b)} of ${n(of)}` : "0 rows"),
  page: (p, of) => `${n(p)} / ${n(of)}`,
  selected: (x, max) => (max ? `${n(x)} of at most ${n(max)} selected` : `${n(x)} selected`),
  empty: "Nothing here yet.",
  none: "No rows match the filters.",
  clearFilters: "Clear filters",
  failed: "Could not load the rows.",
  retry: "Try again",
  first: "First page",
  previous: "Previous",
  next: "Next",
  last: "Last page",
  size: "Rows per page",
  columns: "Columns",
  pick: "Select row",
  pickAll: "Select all rows on this page",
  details: "Details",
};

export interface PickOptions<R> {
  /** No more than this many: the other checkboxes rest until one is taken out, and there is none for the whole page. */
  max?: number;
  /** The picked rows in a signal of yours: they outlive the table, are shared with another, or change from elsewhere. */
  value?: Signal<ReadonlyMap<string | number, R>>;
  /** What a row's checkbox is called: (r) => `Compare ${r.name}` */
  label?: (row: R) => string;
}
export interface ExpandOptions<R> {
  /** One row open at a time. */
  one?: boolean;
  /** Which rows have something to open: (r) => r.lines.length > 0. Left out: all. */
  can?: (row: R) => boolean;
  /** The keys of the open rows in a signal of yours: to open some at first, or from elsewhere. */
  value?: Signal<ReadonlySet<string | number>>;
  /** What a row's button is called: (r) => `Lines of order ${r.id}` */
  label?: (row: R) => string;
}
export interface TableOptions<R, A extends Page<R> = Page<R>> {
  columns: readonly Column<R>[];
  /** What makes a row the same row in the next answer: its id. */
  key: (row: R) => string | number;
  /** localSource(rows, columns), remoteSource(address, load) or a function of your own. */
  source: Source<R, A>;
  /** The order when nobody has chosen one. */
  sort?: Sort;
  /** Rows on a page (50). Infinity: all of them, with virtualRows(). */
  size?: number;
  /** Sizes the reader can choose from. */
  sizes?: readonly number[];
  /** Keep the view in the address, so that it can be shared and comes back on Back. A word instead of true goes before each name: for the second table on a page. */
  url?: boolean | string;
  /** Rows can be picked: true, or how. */
  select?: boolean | PickOptions<R>;
  /** How rows open, when there is more to show of them: see detail of <DataTable>. */
  expand?: ExpandOptions<R>;
  /**
   * The row a link came for, by its key: it is marked, and brought into view when it is on the first page shown. index, its place in the whole
   * list from 0, opens the table at its page, unless the address asks for a view of its own.
   */
  at?: { key: string | number; index?: number };
  /** How long typing in a filter rests before the rows are asked for, in ms (250). */
  pause?: number;
  /** Words in another language, or of your own. */
  words?: Partial<TableWords>;
}

/** ready: rows on screen. refreshing: the old rows, while others are on their way. empty: there are none. error: see error, retry(). */
export type TableStatus = "loading" | "refreshing" | "ready" | "empty" | "error";
type Tag<K extends keyof HTMLElementTagNameMap> = Omit<JSX.IntrinsicElements[K], "children">;

export interface Table<R, A extends Page<R> = Page<R>> {
  status: ReadSignal<TableStatus>;
  /** Why the last try failed. The rows from before it stay. */
  error: ReadSignal<Error | null>;
  view: ReadSignal<View>;
  rows: ReadSignal<readonly R[]>;
  /** The source's last answer as it came, with what else it says: a total, a date. null before the first. */
  answer: ReadSignal<A | null>;
  /** Rows that pass the filters, on all pages. */
  matched: ReadSignal<number>;
  pages: ReadSignal<number>;
  filtered: ReadSignal<boolean>;
  /** The columns on screen. */
  columns: ReadSignal<readonly Column<R>[]>;
  /** The picked rows by their key, also those on other pages. */
  selected: ReadSignal<ReadonlyMap<string | number, R>>;
  /** The keys of the open rows, also those on other pages. */
  expanded: ReadSignal<ReadonlySet<string | number>>;
  /** The values of a choice column, with how many rows have each. */
  choices(key: string): [value: string, count: number][];

  sortBy(key: string, dir?: "asc" | "desc"): void;
  /** The filter of a column as a signal, for the fields of components/filters.tsx or bindings of your own. {} is none. */
  filter(key: string): Signal<Filter>;
  /** null takes the filter off. wait: somebody is typing, so rest first. */
  setFilter(key: string, filter: Filter | null, wait?: boolean): void;
  clearFilters(): void;
  goTo(page: number): void;
  setSize(size: number): void;
  showColumn(key: string, on: boolean): void;
  clearSelected(): void;
  /** Open a row, or close it. */
  expand(key: string | number, on: boolean): void;
  /** Ask for the same rows again. */
  reload(): void;
  retry(): void;

  head(c: Column<R>): Tag<"th">;
  sortButton(c: Column<R>): Tag<"button">;
  cell(c: Column<R>): Tag<"td">;
  /** For a row, or for its signal from <For>: what is set then follows it. */
  row(r: R | ReadSignal<R>): Tag<"tr">;
  /** The checkbox of a row, and the one that picks the page. */
  pick(r: R | ReadSignal<R>): Tag<"input">;
  pickPage: Tag<"input">;
  /** The button that opens a row; null for one with nothing to open. What it opens has the id of its aria-controls. */
  expander(r: R): Tag<"button"> | null;
  turn(to: "first" | "previous" | "next" | "last"): Tag<"button">;

  readonly all: readonly Column<R>[];
  readonly options: TableOptions<R, A>;
  readonly words: WordsOfTable;
}

let made = 0;
/** The row, of a row or its signal. */
const now = <R>(r: R | ReadSignal<R>) =>
  r instanceof Changing ? (r as unknown as ReadSignal<R>).value : (r as R);

export function createTable<R, A extends Page<R> = Page<R>>(o: TableOptions<R, A>): Table<R, A> {
  const { columns: all, key } = o,
    words = { ...WORDS, ...o.words },
    col = (k: string) => all.find((c) => c.key === k);
  if (typeof o.source !== "function")
    throw oops(
      `createTable({ source }) takes a function, not ${peekAt(o.source)}. Rows at hand: source: localSource(rows, columns). Rows on a server: source: remoteSource("/api/orders", load).`,
    );
  if (typeof key !== "function")
    throw oops(
      "createTable({ key }) is missing: a function that gives a row's id, key: (r) => r.id.",
    );
  const twice = all.find((c, i) => all.findIndex((x) => x.key === c.key) !== i);
  if (twice)
    throw oops(
      `createTable got two columns with the key "${twice.key}". A key names one column in the address and in filters: give each its own.`,
    );
  const need = (k: string, what: string) => {
    const c = col(k);
    if (!c)
      throw oops(
        `${what}: there is no column "${k}". The keys are ${all.map((x) => x.key).join(", ")}.`,
      );
    return c;
  };
  const noFilter = (k: string) =>
    oops(
      `the column "${k}" has no filter. Give it one: filter: "text", "number", "date" or "choice".`,
    );
  if (o.sort) need(o.sort.key, "createTable({ sort })");

  const defaults = {
    sort: o.sort ?? null,
    size: o.size ?? 50,
    maxSize: Math.max(0, ...(o.sizes ?? [])),
    prefix: typeof o.url === "string" ? o.url : "",
  };
  const start = viewFromUrl(
    o.url && typeof location !== "undefined" ? appUrl().searchParams : new URLSearchParams(),
    all,
    defaults,
  );
  // a place in the list means the list as it is unasked
  if (o.at?.index !== undefined && !viewToUrl(start, new URLSearchParams(), defaults).size)
    start.page = Math.floor(o.at.index / start.size) + 1;
  const asked = signal<View>(start);
  const got = signal<{ page: A; of: View } | null>(null),
    busy = signal(true),
    error = signal<Error | null>(null),
    again = signal(0);
  const shown = signal<ReadonlySet<string>>(
    new Set(all.filter((c) => !c.hidden).map((c) => c.key)),
  );
  const {
    max = Infinity,
    value: selected = signal<ReadonlyMap<string | number, R>>(new Map()),
    label: pickName,
  }: PickOptions<R> = typeof o.select === "object" ? o.select : {};

  const {
      one,
      can,
      value: expanded = signal<ReadonlySet<string | number>>(new Set()),
      label: openName,
    }: ExpandOptions<R> = o.expand ?? {},
    id = `tbl-${++made}`;

  // a page past the end came back as the last one: that is the one to show and to keep in the address
  const view = computed(() => {
    const v = asked.value,
      a = got.value;
    return a?.of === v && a.page.page !== v.page ? { ...v, page: a.page.page } : v;
  });
  const rows = computed(() => got.value?.page.rows ?? []),
    matched = computed(() => got.value?.page.matched ?? 0);
  const pages = computed(() => pageOf(matched.value, 1, view.value.size).pages);
  const filtered = computed(() => Object.keys(view.value.filter).length > 0);
  const columns = computed(() => all.filter((c) => shown.value.has(c.key)));
  const status = computed<TableStatus>(() => {
    if (error.value) return "error";
    if (!got.value) return "loading";
    if (busy.value) return "refreshing";
    return got.value.page.matched ? "ready" : "empty";
  });

  // effects wait there: the rows at hand are in the first drawing
  if (o.source.atHand && drawnFirst())
    try {
      const page = untrack(() => o.source(start, new AbortController().signal));
      if (!(page instanceof Promise)) {
        got.value = { page, of: start };
        busy.value = false;
      }
    } catch {
      /* the effect meets it again, and says it */
    }

  effect(() => {
    const v = asked.value,
      stop = new AbortController();
    void again.value;
    onCleanup(() => stop.abort());
    const done = (page: A) => {
      if (stop.signal.aborted) return;
      const first = page.rows[0];
      if (DEV && first)
        for (const c of all)
          if (!c.value && !c.cell && !c.live && !(c.key in (first as object)))
            warn(
              `column "${c.key}" shows nothing: a row has no field of that name (${Object.keys(first as object).join(", ")}). Give the column value: (r) => ... or cell: (r) => ...`,
            );
      // picked rows that came again are the new ones
      const had = selected.peek(),
        now = had.size ? page.rows.filter((r) => had.has(key(r))) : [];
      if (now.length) selected.value = new Map([...had, ...now.map((r) => [key(r), r] as const)]);
      // the same rows once more: nothing is drawn again
      const was = o.source.atHand && got.peek();
      if (
        !was ||
        was.of !== v ||
        was.page.matched !== page.matched ||
        was.page.choices !== page.choices ||
        was.page.rows.length !== page.rows.length ||
        was.page.rows.some((r, i) => r !== page.rows[i])
      )
        got.value = { page, of: v };
      error.value = null;
      busy.value = false;
    };
    const failed = (e: unknown) => {
      if (stop.signal.aborted) return;
      error.value = e instanceof Error ? e : new Error(String(e));
      busy.value = false;
    };
    let answer: A | Promise<A>;
    try {
      answer = o.source(v, stop.signal);
    } catch (e) {
      untrack(() => failed(e));
      return;
    }
    if (answer instanceof Promise) {
      untrack(() => {
        error.value = null;
        busy.value = true;
      });
      answer.then(done, failed);
    } else untrack(() => done(answer as A));
  });
  if (o.url)
    effect(() => {
      const v = view.value,
        now = appUrl().searchParams,
        was = now.toString();
      if (viewToUrl(v, now, defaults).toString() !== was) setQuery(now);
    });

  // ---------------------------------------------------------------- changes

  let typed: Record<string, Filter | null> = {},
    timer: ReturnType<typeof setTimeout> | undefined;
  onCleanup(() => clearTimeout(timer));
  /** Another view. What was typed and still rests goes with it. */
  function change(part: Partial<View>) {
    clearTimeout(timer);
    const was = asked.peek(),
      filter = { ...was.filter };
    for (const [k, f] of Object.entries(typed))
      if (isFilter(f)) filter[k] = f;
      else delete filter[k];
    typed = {};
    const next = { ...was, page: 1, filter, ...part };
    if (JSON.stringify(next) !== JSON.stringify(view.peek())) asked.value = next;
  }
  const setFilter = (k: string, f: Filter | null, wait?: boolean) => {
    if (!need(k, "setFilter").filter) throw noFilter(k);
    typed[k] = f;
    clearTimeout(timer);
    if (wait) timer = setTimeout(change, o.pause ?? 250, {});
    else change({});
  };
  const sortBy = (k: string, dir?: "asc" | "desc") => {
    const c = need(k, "sortBy"),
      now = asked.peek().sort;
    // numbers and days start with the most and the newest
    const start =
      c.align === "end" || c.filter === "number" || c.filter === "date" ? "desc" : "asc";
    change({
      sort: { key: k, dir: dir ?? (now?.key === k ? (now.dir === "asc" ? "desc" : "asc") : start) },
    });
  };
  const goTo = (page: number) =>
    change({ page: pageOf(matched.peek(), page, view.peek().size).page });
  const pickAll = (some: readonly R[], on: boolean) => {
    const next = new Map(selected.peek());
    for (const r of some)
      if (!on) next.delete(key(r));
      else if (next.size < max || next.has(key(r))) next.set(key(r), r);
    selected.value = next;
  };
  const expand = (k: string | number, on: boolean) => {
    const next = new Set(one && on ? [] : expanded.peek());
    if (on) next.add(k);
    else next.delete(k);
    expanded.value = next;
  };
  const reload = () => {
    again.value++;
  };

  // ---------------------------------------------------------------- the sets

  const dirOf = (c: Column<R>) => (view.value.sort?.key === c.key ? view.value.sort.dir : null);
  const target = {
    first: () => 1,
    previous: () => view.value.page - 1,
    next: () => view.value.page + 1,
    last: () => pages.value,
  };
  const isPicked = members(selected),
    isOpen = members(expanded);
  const pickedHere = () => rows.value.filter((r) => selected.value.has(key(r))).length;

  return {
    status,
    error,
    view,
    rows,
    answer: computed(() => got.value?.page ?? null),
    matched,
    pages,
    filtered,
    columns,
    selected,
    expanded,
    all,
    options: o,
    words,
    choices: (k) => got.value?.page.choices?.[k] ?? [],
    filter(k) {
      const c = need(k, "table.filter"),
        now = computed(() => view.value.filter[k] ?? {});
      if (!c.filter) throw noFilter(k);
      return {
        get value() {
          return now.value;
        },
        // words and numbers are typed: the rows wait for a rest
        set value(f) {
          setFilter(k, f, c.filter === "text" || c.filter === "number");
        },
        peek: () => typed[k] ?? now.peek(),
        subscribe: now.subscribe.bind(now),
      };
    },
    sortBy,
    setFilter,
    goTo,
    reload,
    retry: reload,
    clearFilters: () => {
      typed = {};
      change({ filter: {} });
    },
    setSize: (size) => change({ size }),
    showColumn(k, on) {
      need(k, "showColumn");
      const next = new Set(shown.peek());
      if (on) next.add(k);
      else next.delete(k);
      if (next.size) shown.value = next; // a table without columns could not be brought back
    },
    clearSelected: () => {
      selected.value = new Map();
    },
    expand,

    head: (c) => ({
      scope: "col",
      "data-align": c.align,
      style: c.width ? { width: c.width, "min-width": `min(${c.width}, 45cqw)` } : undefined,
      "aria-sort":
        c.sort === false
          ? undefined
          : () => ({ asc: "ascending", desc: "descending", none: "none" })[dirOf(c) ?? "none"],
    }),
    sortButton: (c) => ({
      type: "button",
      "data-state": () => dirOf(c) ?? "none",
      onClick: () => sortBy(c.key),
    }),
    cell: (c) => ({
      "data-align": c.align,
      "data-nowrap": !!(c.nowrap || c.align || c.filter === "date"),
    }),
    row: (r) => {
      const k = () => key(now(r));
      return {
        "data-selected": () => isPicked(k()),
        "data-open": () => isOpen(k()),
        "aria-current": o.at && (() => (k() === o.at!.key ? "true" : undefined)),
      };
    },
    pick: (r) => {
      const k = () => key(now(r));
      return {
        type: "checkbox",
        "aria-label": pickName ? () => pickName(now(r)) ?? words.pick : words.pick,
        checked: () => isPicked(k()),
        disabled: max < Infinity && (() => selected.value.size >= max && !isPicked(k())),
        onChange: (e) =>
          pickAll([rows.peek().find((x) => key(x) === k()) ?? now(r)], e.currentTarget.checked),
      };
    },
    pickPage: {
      type: "checkbox",
      "aria-label": words.pickAll,
      checked: () => rows.value.length > 0 && pickedHere() === rows.value.length,
      indeterminate: () => {
        const k = pickedHere();
        return k > 0 && k < rows.value.length;
      },
      onChange: (e) => pickAll(rows.peek(), e.currentTarget.checked),
    },
    expander: (r) => {
      if (can && !can(r)) return null;
      const k = key(r),
        open = () => isOpen(k);
      return {
        type: "button",
        "aria-label": openName?.(r) ?? words.details,
        "aria-expanded": () => String(open()) as "true",
        "aria-controls": () => (open() ? `${id}-${k}` : undefined),
        onClick: () => untrack(() => expand(k, !open())),
      };
    },
    // aria-disabled, not disabled: a button that goes dead under the keyboard would drop the focus
    turn: (to) => {
      const off = () =>
        to === "first" || to === "previous" ? view.value.page <= 1 : view.value.page >= pages.value;
      return {
        type: "button",
        "aria-disabled": off,
        onClick: () =>
          untrack(() => {
            if (!off()) goTo(target[to]());
          }),
      };
    },
  };
}

/** What a cell shows: the column's cell(), or its value as text. */
export const cellOf = <R>(c: Column<R>, r: R): Child => {
  if (c.cell) return c.cell(r);
  const v = valueOf(c, r);
  return v === null || v === undefined ? "" : String(v);
};
