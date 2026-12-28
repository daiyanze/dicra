/**
 * What a data table asks for and what it gets, with no DOM: the same file runs in the page and in a Worker.
 *
 *   localSource(rows, columns)                       rows that are all at hand
 *   remoteSource("/api/orders", load)                a server that answers a page at a time
 *   answerPage(rows, columns, url.searchParams)      that server's answer, when it holds the rows
 *
 * A source is a function: the view (order, page, filters) in, one page of rows out. One of your own (SQL, another
 * shape of answer) is just as good.
 *
 * The view in an address: ?order=users&dir=asc&page=2&f.name=pdf&f.users=100..5000&f.kind=a&f.kind=b. Pages count
 * from 1; a range leaves either end empty; a day can be given in part (2026, 2026-12).
 */
import { DEV, oops, peekAt, warn } from "../dev";

/** text: words the value holds. number, date: a smallest and a largest value. choice: one of the values there are. */
export type FilterKind = "text" | "number" | "date" | "choice";
export interface Filter {
  text?: string;
  min?: number;
  max?: number;
  /** 2026-12-05, or a part of it: 2026-12, 2026 */
  from?: string;
  to?: string;
  in?: readonly string[];
}
export interface Sort {
  key: string;
  dir: "asc" | "desc";
}
export interface View {
  sort: Sort | null;
  /** from 1 */
  page: number;
  /** rows on a page */
  size: number;
  filter: Readonly<Record<string, Filter>>;
}
export interface Page<R> {
  rows: readonly R[];
  /** rows that pass the filters, on every page */
  matched: number;
  /** the page these rows are: a page past the end comes back as the last one */
  page: number;
  /** the values of each choice column with how many rows have them */
  choices?: Record<string, [value: string, count: number][]>;
  /** Of a tree: the rows under a row, in order and filtered as these are. */
  under?: (row: R) => readonly R[];
  /** Of a tree: the rows to open, because the filters found something under them. */
  found?: readonly R[];
}
/** The answer at once, or a promise of it. signal aborts when another view is asked for first. */
export type Source<R, A extends Page<R> = Page<R>> = ((
  view: View,
  signal: AbortSignal,
) => A | Promise<A>) & {
  /** The answer comes at once and asks nobody: a server that writes the page as HTML writes the rows too. */
  atHand?: boolean;
  /** The same source for rows with others under them, when it can sort and filter those too. The table asks for it when it has tree.children. */
  under?: (children: (row: R) => readonly R[] | undefined) => Source<R, A>;
};

export type Value = string | number | boolean | null | undefined;
/** What the rules need to know of a column (the table's own Column adds how it looks). */
export interface DataColumn<R> {
  key: string;
  /** What is sorted and filtered on. Left out: the row's own field of that name. */
  value?: (row: R) => Value;
  filter?: FilterKind;
  /** false: cannot be sorted */
  sort?: false;
  /** filter "choice": one value at a time, for a server that takes no more. */
  one?: true;
}

export const valueOf = <R>(c: DataColumn<R>, r: R): Value =>
  c.value ? c.value(r) : (r as Record<string, Value>)[c.key];
const blank = (v: Value) => v === null || v === undefined || v === "" || v !== v;

/** A filter that asks for nothing is none. */
export const isFilter = (f: Filter | null | undefined): f is Filter =>
  !!f &&
  !!(
    f.text?.trim() ||
    f.min !== undefined ||
    f.max !== undefined ||
    f.from ||
    f.to ||
    f.in?.length
  );

/** Which rows page `page` holds: [from, to). A page past the end becomes the last. */
export function pageOf(total: number, page: number, size: number) {
  const pages = Math.max(1, Math.ceil(total / size)),
    p = Math.max(1, Math.min(Math.floor(page) || 1, pages));
  const from = p === 1 ? 0 : (p - 1) * size;
  return { page: p, pages, from, to: Math.min(from + size, total) };
}

// ---------------------------------------------------------------- the view in an address

const DAY = /^\d{4}(-\d{2}(-\d{2})?)?$/;
const number = (s: string) =>
  s.trim() !== "" && Number.isFinite(Number(s)) ? Number(s) : undefined;
const day = (s: string) => (DAY.test(s) ? s : undefined);

function readFilter(kind: FilterKind, all: string[]): Filter {
  if (kind === "text") return { text: all[0] };
  if (kind === "choice") return { in: all.filter(Boolean) };
  const [a = "", b = ""] = all[0].split("..");
  const f: Filter =
    kind === "number" ? { min: number(a), max: number(b) } : { from: day(a), to: day(b) };
  for (const k of Object.keys(f) as (keyof Filter)[]) if (f[k] === undefined) delete f[k];
  return f;
}
const writeFilter = (f: Filter): string[] =>
  f.in
    ? [...f.in]
    : f.text !== undefined
      ? [f.text.trim()]
      : f.from || f.to
        ? [`${f.from ?? ""}..${f.to ?? ""}`]
        : [`${f.min ?? ""}..${f.max ?? ""}`];

export interface ViewDefaults {
  sort?: Sort | null;
  size?: number;
  /** the most rows an address may ask for (200) */ maxSize?: number;
  /** goes before each name, for a second table on a page: "b" gives b.page */ prefix?: string;
}

/** The view an address asks for. What it does not say, or says of a column that is not there, is the default. */
export function viewFromUrl<R>(
  p: URLSearchParams,
  columns: readonly DataColumn<R>[],
  d: ViewDefaults = {},
): View {
  const at = d.prefix ? `${d.prefix}.` : "",
    size = d.size ?? 50,
    asked = number(p.get(`${at}size`) ?? "");
  const key = p.get(`${at}order`),
    sorts = columns.some((c) => c.key === key && c.sort !== false),
    filter: Record<string, Filter> = {};
  for (const c of columns) {
    const all = p.getAll(`${at}f.${c.key}`);
    if (!c.filter || !all.length) continue;
    const f = readFilter(c.filter, c.one ? all.slice(0, 1) : all);
    if (isFilter(f)) filter[c.key] = f;
  }
  return {
    sort: sorts
      ? { key: key!, dir: p.get(`${at}dir`) === "asc" ? "asc" : "desc" }
      : (d.sort ?? null),
    page: Math.max(1, Math.floor(Number(p.get(`${at}page`))) || 1),
    size:
      asked && asked >= 1 ? Math.min(Math.floor(asked), Math.max(size, d.maxSize ?? 200)) : size,
    filter,
  };
}

/** Writes the view into p and leaves out what is the default; the rest of p stays. */
export function viewToUrl(v: View, p: URLSearchParams, d: ViewDefaults = {}): URLSearchParams {
  const at = d.prefix ? `${d.prefix}.` : "";
  for (const k of [...p.keys()])
    if (k.startsWith(`${at}f.`) || ["order", "dir", "page", "size"].some((x) => k === at + x))
      p.delete(k);
  if (v.sort && (v.sort.key !== d.sort?.key || v.sort.dir !== d.sort.dir)) {
    p.set(`${at}order`, v.sort.key);
    p.set(`${at}dir`, v.sort.dir);
  }
  if (v.page > 1) p.set(`${at}page`, String(v.page));
  if (v.size !== (d.size ?? 50)) p.set(`${at}size`, String(v.size));
  for (const [k, f] of Object.entries(v.filter))
    if (isFilter(f)) for (const x of writeFilter(f)) p.append(`${at}f.${k}`, x);
  return p;
}

// ---------------------------------------------------------------- filtering and sorting

/** The test a filter puts to a value. A row without a value passes no filter. */
export function passes(kind: FilterKind, f: Filter): (v: Value) => boolean {
  if (!isFilter(f)) return () => true;
  if (kind === "text") {
    const w = (f.text ?? "").trim().toLowerCase();
    return (v) => !blank(v) && String(v).toLowerCase().includes(w);
  }
  if (kind === "choice") {
    const set = new Set(f.in);
    return (v) => !blank(v) && set.has(String(v));
  }
  if (kind === "number") {
    const { min = -Infinity, max = Infinity } = f;
    return (v) => !blank(v) && Number(v) >= min && Number(v) <= max;
  }
  const { from = "", to = "" } = f;
  // 2026-11 as an end takes in all of November
  return (v) => {
    if (blank(v)) return false;
    const s = String(v);
    return s >= from && (!to || s.slice(0, to.length) <= to);
  };
}

/** The values of a column and how many rows have each, the commonest first. */
function count<R>(c: DataColumn<R>, rows: readonly R[]) {
  const n = new Map<string, [string, number]>();
  for (const r of rows) {
    const x = valueOf(c, r);
    if (blank(x)) continue;
    const s = String(x),
      had = n.get(s);
    if (had) had[1]++;
    else n.set(s, [s, 1]);
  }
  return [...n.values()].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1));
}

/** How two values stand. Sorting is by it: a row with no value goes last, whichever way the column is sorted. */
const compare = (a: Value, b: Value, s: number) =>
  blank(a) || blank(b) ? Number(blank(a)) - Number(blank(b)) : a! < b! ? -s : a! > b! ? s : 0;
const lower = (v: Value) => (typeof v === "string" ? v.toLowerCase() : v);

/**
 * localSource for rows with others under them. Each row's own are sorted among themselves. A row stays when a filter takes it, with all that is under it, or
 * when the filter takes one of those: then only the way to it stays.
 */
function treeSource<R>(
  rows: readonly R[] | (() => readonly R[]),
  columns: readonly DataColumn<R>[],
  children: (row: R) => readonly R[] | undefined,
): Source<R> {
  let of: readonly R[] | null = null,
    key = "",
    choices: Page<R>["choices"],
    last: { top: readonly R[]; found: R[]; under: (r: R) => readonly R[] };
  const every = (list: readonly R[]): R[] => list.flatMap((r) => [r, ...every(children(r) ?? [])]);
  const source: Source<R> = (v) => {
    const now = typeof rows === "function" ? rows() : rows,
      ask = JSON.stringify([v.sort, v.filter]);
    if (now !== of) {
      of = now;
      key = "";
      const some = columns.filter((c) => c.filter === "choice"),
        all = some.length ? every(now) : [];
      choices = Object.fromEntries(some.map((c) => [c.key, count(c, all)]));
    }
    if (ask !== key) {
      key = ask;
      const c = columns.find((x) => x.key === v.sort?.key),
        s = v.sort?.dir === "asc" ? 1 : -1,
        done = new Map<R, readonly R[]>(),
        kept = new Map<R, readonly R[]>(),
        found: R[] = [];
      const order = (list: readonly R[]) =>
        c
          ? list
              .map((r) => [lower(valueOf(c, r)), r] as const)
              .sort((a, b) => compare(a[0], b[0], s))
              .map((x) => x[1])
          : list;
      const tests = Object.entries(v.filter).flatMap(([k, f]) => {
        const by = columns.find((x) => x.key === k);
        if (!by?.filter || !isFilter(f)) return [];
        const test = passes(by.filter, f);
        return [(r: R) => test(valueOf(by, r))];
      });
      const keep = (list: readonly R[]): readonly R[] =>
        list.filter((r) => {
          if (tests.every((t) => t(r))) return true;
          const some = keep(children(r) ?? []);
          if (!some.length) return false;
          kept.set(r, some);
          found.push(r);
          return true;
        });
      const top = order(tests.length ? keep(now) : now);
      last = {
        top,
        found,
        // sorted when somebody opens it
        under(r) {
          let list = done.get(r);
          if (!list) done.set(r, (list = order(kept.get(r) ?? children(r) ?? [])));
          return list;
        },
      };
    }
    const p = pageOf(last.top.length, v.page, v.size);
    return {
      rows: last.top.slice(p.from, p.to),
      matched: last.top.length,
      page: p.page,
      choices,
      under: last.under,
      found: last.found,
    };
  };
  source.atHand = true;
  return source;
}

/**
 * Rows that are all at hand: an array, or a function (a signal read in it) when they change. What was sorted is
 * remembered, so another page is only cut out and another filter does not sort again. Write a new array instead of changing the old one.
 */
export function localSource<R>(
  rows: readonly R[] | (() => readonly R[]),
  columns: readonly DataColumn<R>[],
): Source<R> {
  if (typeof rows !== "function" && !Array.isArray(rows))
    throw oops(
      `localSource(rows, columns) takes an array of rows, or a function that gives one, not ${peekAt(rows)}. For rows on a server use remoteSource(address, load).`,
    );
  const byKey = new Map(columns.map((c) => [c.key, c]));
  let of: readonly R[] | null = null;
  let values = new Map<string, Value[]>(),
    orders = new Map<string, Uint32Array<ArrayBuffer>>(),
    choices: Page<R>["choices"];
  let last = { key: "", at: new Uint32Array(0) };

  /** The column's value for every row; words in lower case, so that a and A stand together. */
  const column = (c: DataColumn<R>) => {
    let all = values.get(c.key);
    if (DEV && !all && !c.value && of!.length && !(c.key in (of![0] as object)))
      warn(
        `column "${c.key}" cannot be sorted or filtered: a row has no field of that name. Give it value: (r) => ..., or sort: false.`,
      );
    if (!all) values.set(c.key, (all = of!.map((r) => lower(valueOf(c, r)))));
    return all;
  };
  function order(sort: Sort | null) {
    const c = sort && byKey.get(sort.key),
      key = c ? `${sort.dir} ${sort.key}` : "";
    const had = orders.get(key);
    if (had) return had;
    const at = new Uint32Array(of!.length);
    for (let i = 0; i < at.length; i++) at[i] = i;
    if (c) {
      const v = column(c),
        s = sort.dir === "asc" ? 1 : -1;
      // rows alike keep their order
      at.sort((i, j) => compare(v[i], v[j], s) || i - j);
    }
    orders.set(key, at);
    return at;
  }

  const source: Source<R> = (v) => {
    const now = typeof rows === "function" ? rows() : rows;
    if (now !== of) {
      of = now;
      values = new Map();
      orders = new Map();
      choices = undefined;
      last = { key: "", at: new Uint32Array(0) };
    }
    if (!choices) {
      // counted when somebody looks: that is when the list of a filter opens
      choices = {};
      for (const c of columns)
        if (c.filter === "choice") {
          let counted: [string, number][] | undefined;
          Object.defineProperty(choices, c.key, {
            enumerable: true,
            get: () => (counted ??= count(c, now)),
          });
        }
    }
    const key = JSON.stringify([v.sort, v.filter]);
    if (last.key !== key) {
      let at = order(v.sort);
      const tests = Object.entries(v.filter).flatMap(([k, f]) => {
        const c = byKey.get(k);
        if (!c?.filter || !isFilter(f)) return [];
        const test = passes(c.filter, f);
        if (c.filter !== "choice") {
          const all = column(c);
          return [(i: number) => test(all[i])];
        }
        return [(i: number) => test(valueOf(c, of![i]))];
      });
      if (tests.length) at = at.filter((i) => tests.every((t) => t(i)));
      last = { key, at };
    }
    const p = pageOf(last.at.length, v.page, v.size);
    return {
      rows: Array.from(last.at.subarray(p.from, p.to), (i) => of![i]),
      matched: last.at.length,
      page: p.page,
      choices,
    };
  };
  source.atHand = true;
  source.under = (children) => treeSource(rows, columns, children);
  return source;
}

/**
 * Rows that a server gives a page at a time. load is the app's (createLoader), or anything that reads JSON. The answer
 * is a Page: { rows, matched, page, choices }; answerPage makes one. What else it says (a total, a date) is in table.answer:
 * remoteSource<Order, RowsPage<Order> & { total: number }>(...).
 */
export function remoteSource<R, A extends Page<R> = Page<R>>(
  url: string,
  load: <T>(url: string, o: { signal: AbortSignal }) => Promise<T>,
): Source<R, A> {
  return async (v, signal) => {
    const p = new URLSearchParams();
    // all of it is said, so the server's own defaults do not have to be the same
    if (v.sort) {
      p.set("order", v.sort.key);
      p.set("dir", v.sort.dir);
    }
    p.set("page", String(v.page));
    p.set("size", String(v.size));
    viewToUrl({ ...v, sort: null, page: 1, size: 50 }, new URLSearchParams()).forEach((x, k) =>
      p.append(k, x),
    );
    const a = await load<A>(`${url}${url.includes("?") ? "&" : "?"}${p}`, { signal });
    if (!Array.isArray(a?.rows) || typeof a.matched !== "number")
      throw oops(
        `remoteSource("${url}") needs { rows: [...], matched: 123, page: 1 } from the server and got ${peekAt(a)}. answerPage(rows, columns, params) makes that answer.`,
      );
    return { ...a, page: a.page ?? v.page };
  };
}

const answers = new WeakMap<object, { columns: unknown; source: Source<never> }>();
/** One page of rows for the address asked for: the server's side of remoteSource. The same rows and columns again are not sorted again. */
export function answerPage<R>(
  rows: readonly R[],
  columns: readonly DataColumn<R>[],
  p: URLSearchParams,
  d: Omit<ViewDefaults, "prefix"> = {},
): Page<R> {
  let had = answers.get(rows);
  if (had?.columns !== columns)
    answers.set(
      rows,
      (had = { columns, source: localSource(rows, columns) as unknown as Source<never> }),
    );
  return (had!.source as unknown as Source<R>)(
    viewFromUrl(p, columns, d),
    new AbortController().signal,
  ) as Page<R>;
}
