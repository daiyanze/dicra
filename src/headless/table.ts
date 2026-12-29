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
  type Value,
  type View,
} from "../data/view";
import { DEV, oops, peekAt, warn } from "../dev";
import type { Child, JSX } from "../jsx-runtime";
import { appUrl } from "../platform";
import {
  batch,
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
  /** A name over this column and those beside it that have the same: "2026". Several names, from the top down, give several rows of them: ["2026", "Spring"]. */
  group?: string | readonly string[];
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
  /** What the column gives a CSV file (csvButton, saveCsv), where that is not its value. false: it is left out. */
  csv?: false | ((row: R) => Value);
}
/** Something more on a <DataTable>, for its extras: columnWidths(), csvButton(). It is called once with the table. */
export type TableExtra = <R>(table: Table<R>) => {
  /** First in the <table>. */
  start?: Child;
  /** In the header of each column, after its name. */
  head?: (c: Column<R>) => Child;
  /** Over the table, beside the Columns menu. */
  tools?: Child;
};
/** What groupRows() gives: how the rows are put in groups, and how those are drawn. */
export interface GroupPart<R> {
  source: (source: Source<R>, columns: readonly Column<R>[]) => Source<R>;
  /** lead: how many cells a row has before those of its columns. */
  draw: (table: Table<R>, row: (r: ReadSignal<R>) => Child, lead: number) => Child;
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
  /** The button of a row with others under it, by what its first column says. */
  under: (name: string) => string;
  /** Before what a row under another says, for a screen reader: 2 is right under a first one. */
  level: (n: number) => string;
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
  under: (name) => `Rows under ${name}`,
  level: (x) => `Level ${x}`,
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
export interface TreeOptions<R> {
  /** The rows under a row, when they are at hand: (r) => r.items. localSource sorts and filters them too. */
  children?: (row: R) => readonly R[] | undefined;
  /** Or: asks for them when the row is opened, and again after another order or filter. */
  load?: (row: R, view: View, signal: AbortSignal) => Promise<readonly R[]>;
  /** With load: which rows have others under them, (r) => r.count > 0. Left out: all, until one turns out to have none. */
  has?: (row: R) => boolean;
  /** The keys of the open rows in a signal of yours: to open some at first, or from elsewhere. */
  value?: Signal<ReadonlySet<string | number>>;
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
  /** Rows under rows: folders, an account with its accounts. Pages and matched count the first ones; a key is one of a kind among all. */
  tree?: TreeOptions<R>;
  /** groupRows("status", { sums: { total: "sum" } }): the rows in groups, each with its sums. */
  groupBy?: GroupPart<R>;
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
/** A name over several columns; "" over those that have none. */
export interface ColumnGroup {
  label: string;
  span: number;
}

export interface Table<R, A extends Page<R> = Page<R>> {
  status: ReadSignal<TableStatus>;
  /** Why the last try failed. The rows from before it stay. */
  error: ReadSignal<Error | null>;
  view: ReadSignal<View>;
  /** The rows on screen; of a tree those under an open row too, each after the one it belongs to. */
  rows: ReadSignal<readonly R[]>;
  /** The source's last answer as it came, with what else it says: a total, a date. null before the first. */
  answer: ReadSignal<A | null>;
  /** Rows that pass the filters, on all pages. */
  matched: ReadSignal<number>;
  pages: ReadSignal<number>;
  filtered: ReadSignal<boolean>;
  /** The columns on screen. */
  columns: ReadSignal<readonly Column<R>[]>;
  /** The names over them, a list for each row of the header above the columns' own. */
  groups: ReadSignal<readonly (readonly ColumnGroup[])[]>;
  /** The picked rows by their key, also those on other pages. */
  selected: ReadSignal<ReadonlyMap<string | number, R>>;
  /** The keys of the open rows, also those on other pages. */
  expanded: ReadSignal<ReadonlySet<string | number>>;
  /** Of a tree: the keys of the rows whose rows are on show. */
  branches: ReadSignal<ReadonlySet<string | number>>;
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
  /** Of a tree: show the rows under a row, or put them away. */
  openBranch(key: string | number, on: boolean): void;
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
  /** Of a tree: how deep a row lies, from 0, and the button for the rows under it; null when there are none. */
  levelOf(r: R): number;
  brancher(r: R): Tag<"button"> | null;
  turn(to: "first" | "previous" | "next" | "last"): Tag<"button">;

  readonly all: readonly Column<R>[];
  readonly options: TableOptions<R, A>;
  readonly words: WordsOfTable;
}

let made = 0;
/** The row, of a row or its signal. */
const now = <R>(r: R | ReadSignal<R>) =>
  r instanceof Changing ? (r as unknown as ReadSignal<R>).value : (r as R);

/** A column by its whole name: "2026, Spring, Orders". */
export const nameOf = <R>(c: Column<R>) => [...groupOf(c), c.label || c.key].join(", ");
const groupOf = <R>(c: Column<R>): readonly string[] =>
  c.group === undefined ? [] : typeof c.group === "string" ? [c.group] : c.group;
/** Columns side by side with the same names above them share those. The names stand right over the columns: one with fewer levels has none at the top. */
export function columnGroups<R>(columns: readonly Column<R>[]): ColumnGroup[][] {
  const deep = Math.max(0, ...columns.map((c) => groupOf(c).length)),
    all = columns.map((c) => [...Array(deep - groupOf(c).length).fill(""), ...groupOf(c)]);
  return Array.from({ length: deep }, (_, k) => {
    const out: ColumnGroup[] = [];
    all.forEach((g, i) => {
      // the same name under another one is another group
      if (i && g.slice(0, k + 1).every((x, j) => x === all[i - 1][j])) out.at(-1)!.span++;
      else out.push({ label: g[k], span: 1 });
    });
    return out;
  });
}

export function createTable<R, A extends Page<R> = Page<R>>(o: TableOptions<R, A>): Table<R, A> {
  const { columns: all, key, tree, groupBy } = o,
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
  if (tree && !tree.children === !tree.load)
    throw oops(
      "createTable({ tree }) needs the rows under a row one way: children: (r) => r.items when they are at hand, or load: (r, view, signal) => a promise of them.",
    );
  const source = groupBy
    ? (groupBy.source(o.source as Source<R>, all) as Source<R, A>)
    : tree?.children && o.source.under
      ? o.source.under(tree.children)
      : o.source;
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
    // groups are read whole
    size: o.size ?? (groupBy && source.atHand ? Infinity : 50),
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
  const top = computed(() => got.value?.page.rows ?? []),
    matched = computed(() => got.value?.page.matched ?? 0);
  const pages = computed(() => pageOf(matched.value, 1, view.value.size).pages);
  const filtered = computed(() => Object.keys(view.value.filter).length > 0);
  const columns = computed(() => all.filter((c) => shown.value.has(c.key))),
    groups = computed(() => columnGroups(columns.value));

  // ---------------------------------------------------------------- rows under rows

  const { value: branches = signal<ReadonlySet<string | number>>(new Set()) }: TreeOptions<R> =
    tree ?? {};
  interface Twig {
    rows: readonly R[];
    /** the order and the filters they were asked for with */ of: string;
  }
  const twigs = signal<ReadonlyMap<string | number, Twig>>(new Map()),
    waiting = signal<ReadonlyMap<string | number, AbortController>>(new Map()),
    asks = computed(() => JSON.stringify([view.value.sort, view.value.filter, again.value]));
  /** The rows under one; undefined while nobody has asked for them. */
  const under = (r: R): readonly R[] | undefined =>
    tree!.load ? twigs.value.get(key(r))?.rows : (got.value?.page.under ?? tree!.children!)(r);
  const laid = computed(() => {
    const deep = new Map<string | number, number>(),
      out: R[] = [];
    const lay = (list: readonly R[], level: number) => {
      for (const r of list) {
        const k = key(r);
        deep.set(k, level);
        out.push(r);
        if (branches.value.has(k)) lay(under(r) ?? [], level + 1);
      }
    };
    lay(top.value, 0);
    return { deep, out };
  });
  const rows = tree ? computed(() => laid.value.out) : top;
  const openBranch = (k: string | number, on: boolean) => {
    const next = new Set(branches.peek());
    if (on) next.add(k);
    else next.delete(k);
    branches.value = next;
  };
  if (tree?.load) {
    // it stays open when that fails: trying again asks for what is open
    let lost: Error | null = null;
    const put = <V>(to: Signal<ReadonlyMap<string | number, V>>, k: string | number, v?: V) => {
      const next = new Map(to.peek());
      if (v) next.set(k, v);
      else next.delete(k);
      to.value = next;
    };
    effect(() => {
      void asks.value;
      onCleanup(() => {
        for (const stop of waiting.peek().values()) stop.abort();
        waiting.value = new Map();
      });
    });
    effect(() => {
      const of = asks.value,
        open = rows.value.filter(
          (r) => branches.value.has(key(r)) && twigs.value.get(key(r))?.of !== of,
        );
      untrack(() => {
        for (const r of open) {
          const k = key(r);
          if (waiting.peek().has(k)) continue;
          const stop = new AbortController();
          put(waiting, k, stop);
          tree.load!(r, view.peek(), stop.signal).then(
            (list) => {
              if (stop.signal.aborted) return;
              batch(() => {
                put(waiting, k);
                put(twigs, k, { rows: list, of });
                if (error.peek() === lost) error.value = null;
              });
            },
            (e) => {
              if (stop.signal.aborted) return;
              batch(() => {
                put(waiting, k);
                error.value = lost = e instanceof Error ? e : new Error(String(e));
              });
            },
          );
        }
      });
    });
  }
  /** What a filter found under a row is on show, once: the reader may put it away again. */
  let shows: Page<R>["found"];
  const found = (page: A) => {
    if (page.found === shows) return;
    shows = page.found;
    if (page.found?.length) branches.value = new Set([...branches.peek(), ...page.found.map(key)]);
  };
  const status = computed<TableStatus>(() => {
    if (error.value) return "error";
    if (!got.value) return "loading";
    if (busy.value) return "refreshing";
    return got.value.page.matched ? "ready" : "empty";
  });

  // effects wait there: the rows at hand are in the first drawing
  if (source.atHand && drawnFirst())
    try {
      const page = untrack(() => source(start, new AbortController().signal));
      if (!(page instanceof Promise)) {
        got.value = { page, of: start };
        found(page);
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
      const was = source.atHand && got.peek();
      if (
        !was ||
        was.of !== v ||
        was.page.matched !== page.matched ||
        was.page.choices !== page.choices ||
        was.page.under !== page.under ||
        was.page.rows.length !== page.rows.length ||
        was.page.rows.some((r, i) => r !== page.rows[i])
      )
        batch(() => {
          got.value = { page, of: v };
          found(page);
        });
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
      answer = source(v, stop.signal);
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
    isOpen = members(expanded),
    isBranch = members(branches);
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
    groups,
    selected,
    expanded,
    branches,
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
    openBranch,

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
    levelOf: (r) => (tree ? (laid.value.deep.get(key(r)) ?? 0) : 0),
    brancher: (r) => {
      if (!tree) return null;
      const k = key(r),
        has = tree.load
          ? (twigs.value.get(k)?.rows.length ?? tree.has?.(r) ?? 1)
          : under(r)?.length;
      if (!has) return null;
      const open = () => isBranch(k),
        name = valueOf(all[0], r);
      return {
        type: "button",
        "aria-label": words.under(String(name ?? k)),
        "aria-expanded": () => String(open()) as "true",
        "aria-busy": () => (waiting.value.has(k) ? "true" : undefined),
        onClick: () => untrack(() => openBranch(k, !open())),
        onKeyDown: (e) => {
          if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
          e.preventDefault();
          openBranch(k, e.key === "ArrowRight");
        },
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
