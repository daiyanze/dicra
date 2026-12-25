/**
 * A data table with no looks: order, pages, filters, chosen columns and picked rows, for rows at hand or on a server.
 * <DataTable> (components/table.tsx) draws one ready made; for your own markup spread the sets on your elements:
 *
 *   const table = createTable({ columns, key: (r) => r.id, source: localSource(rows, columns), url: true });
 *   <th {...table.head(c)}><button {...table.sortButton(c)}>{c.label}</button></th>
 *   <input {...table.pick(row)} />   <button {...table.turn("next")}>Next</button>
 *
 * Call it in a component's or a page's body: it ends with them. The source runs in an effect, so a signal it reads before
 * its first await (a day picked elsewhere) asks for the rows again by itself.
 *
 * Styles hang on: head and cell data-align, sort button data-state="asc|desc|none", row data-selected, turn button aria-disabled.
 */
import { type DataColumn, type FilterKind, isFilter, pageOf, valueOf, viewFromUrl, viewToUrl, type Filter, type Page, type Sort, type Source, type View } from "../data/view";
import { oops, peekAt, warn } from "../dev";
import type { Child, JSX } from "../jsx-runtime";
import { appUrl } from "../platform";
import { computed, effect, onCleanup, signal, untrack, type ReadSignal } from "../reactive";
import { setQuery } from "../url";

export interface Column<R> extends DataColumn<R> {
  label: string;
  /** What the cell shows. Left out: the value as text. */
  cell?: (row: R) => Child;
  /** "end": numbers, in line at the right */
  align?: "end";
  /** Left out at first; the reader can bring it back (showColumn, the Columns menu). */
  hidden?: boolean;
  /** Any CSS width: "12rem" */
  width?: string;
  /** The words for a value of a choice column, in its filter. */
  choice?: (value: string) => string;
}

export interface TableWords {
  /** which rows of how many are on screen */
  rows: (from: number, to: number, of: number) => string;
  page: (page: number, of: number) => string;
  selected: (n: number) => string;
  filter: (label: string) => string;
  loading: string; empty: string; none: string; clear: string; failed: string; retry: string;
  first: string; previous: string; next: string; last: string; size: string;
  columns: string; all: string; min: string; max: string; from: string; to: string; pick: string; pickAll: string;
}
const n = (x: number) => x.toLocaleString("en-US");
const WORDS: TableWords = {
  rows: (a, b, of) => (of ? `${n(a)}–${n(b)} of ${n(of)}` : "0 rows"), page: (p, of) => `${n(p)} / ${n(of)}`, selected: (x) => `${n(x)} selected`, filter: (label) => `Filter ${label}`,
  loading: "Loading", empty: "Nothing here yet.", none: "No rows match the filters.", clear: "Clear filters", failed: "Could not load the rows.", retry: "Try again",
  first: "First page", previous: "Previous", next: "Next", last: "Last page", size: "Rows per page",
  columns: "Columns", all: "All", min: "min", max: "max", from: "from", to: "to", pick: "Select row", pickAll: "Select all rows on this page",
};

export interface TableOptions<R> {
  columns: readonly Column<R>[];
  /** What makes a row the same row in the next answer: its id. */
  key: (row: R) => string | number;
  /** localSource(rows, columns), remoteSource(address, load) or a function of your own. */
  source: Source<R>;
  /** The order when nobody has chosen one. */
  sort?: Sort;
  /** Rows on a page (50). Infinity: all of them, with virtualRows(). */
  size?: number;
  /** Sizes the reader can choose from. */
  sizes?: readonly number[];
  /** Keep the view in the address, so that it can be shared and comes back on Back. A word instead of true goes before each name: for the second table on a page. */
  url?: boolean | string;
  /** Rows can be picked. */
  select?: boolean;
  /** How long typing in a filter rests before the rows are asked for, in ms (250). */
  pause?: number;
  /** Words in another language, or of your own. */
  words?: Partial<TableWords>;
}

/** ready: rows on screen. refreshing: the old rows, while others are on their way. empty: there are none. error: see error, retry(). */
export type TableStatus = "loading" | "refreshing" | "ready" | "empty" | "error";
type Tag<K extends keyof HTMLElementTagNameMap> = Omit<JSX.IntrinsicElements[K], "children">;

export interface Table<R> {
  status: ReadSignal<TableStatus>;
  /** Why the last try failed. The rows from before it stay. */
  error: ReadSignal<Error | null>;
  view: ReadSignal<View>;
  rows: ReadSignal<readonly R[]>;
  /** Rows that pass the filters, on all pages. */
  matched: ReadSignal<number>;
  pages: ReadSignal<number>;
  filtered: ReadSignal<boolean>;
  /** The columns on screen. */
  columns: ReadSignal<readonly Column<R>[]>;
  /** The picked rows by their key, also those on other pages. */
  selected: ReadSignal<ReadonlyMap<string | number, R>>;
  /** The values of a choice column, with how many rows have each. */
  choices(key: string): [value: string, count: number][];

  sortBy(key: string, dir?: "asc" | "desc"): void;
  /** null takes the filter off. wait: somebody is typing, so rest first. */
  setFilter(key: string, filter: Filter | null, wait?: boolean): void;
  clearFilters(): void;
  goTo(page: number): void;
  setSize(size: number): void;
  showColumn(key: string, on: boolean): void;
  clearSelected(): void;
  /** Ask for the same rows again. */
  reload(): void;
  retry(): void;

  head(c: Column<R>): Tag<"th">;
  sortButton(c: Column<R>): Tag<"button">;
  cell(c: Column<R>): Tag<"td">;
  row(r: R): Tag<"tr">;
  /** The checkbox of a row, and the one that picks the page. */
  pick(r: R): Tag<"input">;
  pickPage: Tag<"input">;
  /** The field of a filter. Which part of it: text; min, max; from, to. */
  field(c: Column<R>, part: "text" | "min" | "max" | "from" | "to"): Tag<"input">;
  /** The <select> of a choice column. Its options: value "" for all, then choices(key). */
  choiceField(c: Column<R>): Tag<"select">;
  turn(to: "first" | "previous" | "next" | "last"): Tag<"button">;

  readonly all: readonly Column<R>[];
  readonly options: TableOptions<R>;
  readonly words: TableWords;
}

export function createTable<R>(o: TableOptions<R>): Table<R> {
  const { columns: all, key } = o, words = { ...WORDS, ...o.words }, col = (k: string) => all.find((c) => c.key === k);
  if (typeof o.source !== "function") throw oops(`createTable({ source }) takes a function, not ${peekAt(o.source)}. Rows at hand: source: localSource(rows, columns). Rows on a server: source: remoteSource("/api/orders", load).`);
  if (typeof key !== "function") throw oops("createTable({ key }) is missing: a function that gives a row's id, key: (r) => r.id.");
  const twice = all.find((c, i) => all.findIndex((x) => x.key === c.key) !== i);
  if (twice) throw oops(`createTable got two columns with the key "${twice.key}". A key names one column in the address and in filters: give each its own.`);
  const need = (k: string, what: string) => { const c = col(k); if (!c) throw oops(`${what}: there is no column "${k}". The keys are ${all.map((x) => x.key).join(", ")}.`); return c; };
  if (o.sort) need(o.sort.key, "createTable({ sort })");

  const defaults = { sort: o.sort ?? null, size: o.size ?? 50, maxSize: Math.max(0, ...(o.sizes ?? [])), prefix: typeof o.url === "string" ? o.url : "" };
  const asked = signal<View>(viewFromUrl(o.url && typeof location !== "undefined" ? appUrl().searchParams : new URLSearchParams(), all, defaults));
  const got = signal<{ page: Page<R>; of: View } | null>(null), busy = signal(true), error = signal<Error | null>(null), again = signal(0);
  const shown = signal<ReadonlySet<string>>(new Set(all.filter((c) => !c.hidden).map((c) => c.key)));
  const selected = signal<ReadonlyMap<string | number, R>>(new Map());

  // a page past the end came back as the last one: that is the one to show and to keep in the address
  const view = computed(() => { const v = asked.value, a = got.value; return a?.of === v && a.page.page !== v.page ? { ...v, page: a.page.page } : v; });
  const rows = computed(() => got.value?.page.rows ?? []), matched = computed(() => got.value?.page.matched ?? 0);
  const pages = computed(() => pageOf(matched.value, 1, view.value.size).pages);
  const filtered = computed(() => Object.keys(view.value.filter).length > 0);
  const columns = computed(() => all.filter((c) => shown.value.has(c.key)));
  const status = computed<TableStatus>(() => (error.value ? "error" : !got.value ? "loading" : busy.value ? "refreshing" : got.value.page.matched ? "ready" : "empty"));

  effect(() => {
    const v = asked.value, stop = new AbortController();
    void again.value;
    onCleanup(() => stop.abort());
    const done = (page: Page<R>) => {
      if (stop.signal.aborted) return;
      const first = page.rows[0];
      if (first) for (const c of all) if (!c.value && !c.cell && !(c.key in (first as object))) warn(`column "${c.key}" shows nothing: a row has no field of that name (${Object.keys(first as object).join(", ")}). Give the column value: (r) => ... or cell: (r) => ...`);
      // picked rows that came again are the new ones
      const had = selected.peek(), now = had.size ? page.rows.filter((r) => had.has(key(r))) : [];
      if (now.length) selected.value = new Map([...had, ...now.map((r) => [key(r), r] as const)]);
      got.value = { page, of: v };
      error.value = null;
      busy.value = false;
    };
    const failed = (e: unknown) => {
      if (stop.signal.aborted) return;
      error.value = e instanceof Error ? e : new Error(String(e));
      busy.value = false;
    };
    let answer: Page<R> | Promise<Page<R>>;
    try { answer = o.source(v, stop.signal); } catch (e) { untrack(() => failed(e)); return; }
    if (answer instanceof Promise) {
      untrack(() => { error.value = null; busy.value = true; });
      answer.then(done, failed);
    } else untrack(() => done(answer as Page<R>));
  });
  if (o.url) effect(() => {
    const v = view.value, now = appUrl().searchParams, was = now.toString();
    if (viewToUrl(v, now, defaults).toString() !== was) setQuery(now);
  });

  // ---------------------------------------------------------------- changes

  let typed: Record<string, Filter | null> = {}, timer: ReturnType<typeof setTimeout> | undefined;
  onCleanup(() => clearTimeout(timer));
  /** Another view. What was typed and still rests goes with it. */
  function change(part: Partial<View>) {
    clearTimeout(timer);
    const was = asked.peek(), filter = { ...was.filter };
    for (const [k, f] of Object.entries(typed)) if (isFilter(f)) filter[k] = f; else delete filter[k];
    typed = {};
    const next = { ...was, page: 1, filter, ...part };
    if (JSON.stringify(next) !== JSON.stringify(view.peek())) asked.value = next;
  }
  const setFilter = (k: string, f: Filter | null, wait?: boolean) => {
    if (!need(k, "setFilter").filter) throw oops(`setFilter: the column "${k}" has no filter. Give it one: filter: "text", "number", "date" or "choice".`);
    typed[k] = f;
    clearTimeout(timer);
    if (wait) timer = setTimeout(change, o.pause ?? 250, {}); else change({});
  };
  const sortBy = (k: string, dir?: "asc" | "desc") => {
    const c = need(k, "sortBy"), now = asked.peek().sort;
    // numbers and days start with the most and the newest
    const start = c.align === "end" || c.filter === "number" || c.filter === "date" ? "desc" : "asc";
    change({ sort: { key: k, dir: dir ?? (now?.key === k ? (now.dir === "asc" ? "desc" : "asc") : start) } });
  };
  const goTo = (page: number) => change({ page: pageOf(matched.peek(), page, view.peek().size).page });
  const pickAll = (some: readonly R[], on: boolean) => {
    const next = new Map(selected.peek());
    for (const r of some) if (on) next.set(key(r), r); else next.delete(key(r));
    selected.value = next;
  };
  const reload = () => { again.value++; };

  // ---------------------------------------------------------------- the sets

  const dirOf = (c: Column<R>) => (view.value.sort?.key === c.key ? view.value.sort.dir : null);
  const target = { first: () => 1, previous: () => view.value.page - 1, next: () => view.value.page + 1, last: () => pages.value };
  const KIND: Record<string, FilterKind> = { text: "text", min: "number", max: "number", from: "date", to: "date" };
  const pickedHere = () => rows.value.filter((r) => selected.value.has(key(r))).length;

  return {
    status, error, view, rows, matched, pages, filtered, columns, selected, all, options: o, words,
    choices: (k) => got.value?.page.choices?.[k] ?? [],
    sortBy, setFilter, goTo, reload, retry: reload,
    clearFilters: () => { typed = {}; change({ filter: {} }); },
    setSize: (size) => change({ size }),
    showColumn(k, on) {
      need(k, "showColumn");
      const next = new Set(shown.peek());
      if (on) next.add(k); else next.delete(k);
      if (next.size) shown.value = next; // a table without columns could not be brought back
    },
    clearSelected: () => { selected.value = new Map(); },

    head: (c) => ({
      scope: "col", "data-align": c.align, style: c.width ? { width: c.width, "min-width": `min(${c.width}, 45cqw)` } : undefined,
      "aria-sort": c.sort === false ? undefined : () => ({ asc: "ascending", desc: "descending", none: "none" })[dirOf(c) ?? "none"],
    }),
    sortButton: (c) => ({ type: "button", "data-state": () => dirOf(c) ?? "none", onClick: () => sortBy(c.key) }),
    cell: (c) => ({ "data-align": c.align }),
    row: (r) => { const k = key(r); return { "data-selected": () => selected.value.has(k) }; },
    pick: (r) => {
      const k = key(r);
      return { type: "checkbox", "aria-label": words.pick, checked: () => selected.value.has(k), onChange: (e) => pickAll([rows.peek().find((x) => key(x) === k) ?? r], e.currentTarget.checked) };
    },
    pickPage: {
      type: "checkbox", "aria-label": words.pickAll,
      checked: () => rows.value.length > 0 && pickedHere() === rows.value.length,
      indeterminate: () => { const k = pickedHere(); return k > 0 && k < rows.value.length; },
      onChange: (e) => pickAll(rows.peek(), e.currentTarget.checked),
    },
    field(c, part) {
      if (c.filter !== KIND[part]) throw oops(`field(column, "${part}") needs a column with filter: "${KIND[part]}", and "${c.key}" has ${c.filter ? `"${c.filter}"` : "none"}.`);
      const read = (s: string) => (part === "min" || part === "max" ? (s.trim() && Number.isFinite(Number(s)) ? Number(s) : undefined) : s || undefined);
      const label = words.filter(c.label || c.key);
      return {
        type: part === "text" ? "search" : KIND[part], autocomplete: "off", "aria-label": part === "text" ? label : `${label}, ${words[part]}`,
        placeholder: part === "text" ? undefined : words[part], step: KIND[part] === "number" ? "any" : undefined,
        ref: (el) => {
          // the filter was changed elsewhere (cleared, a link): the field follows. Half a number ("1.") is left alone.
          effect(() => { const v = view.value.filter[c.key]?.[part]; if (read(el.value) !== v) el.value = String(v ?? ""); });
        },
        onInput: (e) => setFilter(c.key, { ...(typed[c.key] ?? asked.peek().filter[c.key]), [part]: read(e.currentTarget.value) }, true),
      };
    },
    choiceField: (c) => ({
      "aria-label": words.filter(c.label || c.key),
      onChange: (e) => setFilter(c.key, e.currentTarget.value ? { in: [e.currentTarget.value] } : null),
    }),
    // aria-disabled, not disabled: a button that goes dead under the keyboard would drop the focus
    turn: (to) => {
      const off = () => (to === "first" || to === "previous" ? view.value.page <= 1 : view.value.page >= pages.value);
      return { type: "button", "aria-disabled": off, onClick: () => untrack(() => { if (!off()) goTo(target[to]()); }) };
    },
  };
}

/** What a cell shows: the column's cell(), or its value as text. */
export const cellOf = <R>(c: Column<R>, r: R): Child => { if (c.cell) return c.cell(r); const v = valueOf(c, r); return v === null || v === undefined ? "" : String(v); };
