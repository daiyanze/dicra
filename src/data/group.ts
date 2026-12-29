/**
 * Rows in groups with their sums, with no DOM: the page's groupRows() (components/extras.tsx) works them out with it, and so does a server.
 *
 *   answerGroups(orders, columns, url.searchParams, "status", { sums: { total: "sum" } })      the answer to remoteSource() of a table with groupBy
 */
import { oops } from "../dev";
import {
  localSource,
  pageOf,
  valueOf,
  viewFromUrl,
  type DataColumn,
  type Page,
  type Source,
  type ViewDefaults,
} from "./view";

export type SumValue = number | string | null;
/** How the values of a column become one: rows without a value do not count. Or a function of your own, of all rows of the group. */
export type SumKind<R> = "sum" | "mean" | "min" | "max" | ((rows: readonly R[]) => SumValue);

export interface RowGroup {
  /** What its rows have in common, as text; "" for those without a value. */
  value: string;
  /** How many rows it has, on all pages. */
  count: number;
  /** The sums by the key of their column. */
  sums: Record<string, SumValue>;
}
/** An answer whose rows stand group by group. */
export interface GroupedPage<R> extends Page<R> {
  groups: readonly RowGroup[];
  /** All of them together. */
  whole: RowGroup;
}
/** A column by its key, or a function: (r) => r.day.slice(0, 7) groups by the month. */
export type GroupKey<R> = string | ((row: R) => string | number | null | undefined);
export interface GroupRules<R> {
  /** By the key of a column: { total: "sum", price: "mean" } */
  sums?: Record<string, SumKind<R> | { of: SumKind<R> }>;
  /** Which group goes first. Left out: they stand where their first row would, so the order of the rows is theirs too. */
  order?: (a: RowGroup, b: RowGroup) => number;
}

/** The group of a row. */
export function groupNamer<R>(by: GroupKey<R>, columns: readonly DataColumn<R>[]) {
  const c = typeof by === "string" ? columns.find((x) => x.key === by) : null;
  if (c === undefined)
    throw oops(
      `groupRows("${by}"): there is no column "${by}". Name a column by its key, or give a function: (r) => r.day.slice(0, 7).`,
    );
  return (r: R) => String((c ? valueOf(c, r) : (by as (row: R) => unknown)(r)) ?? "");
}

function sumOf<R>(rows: readonly R[], c: DataColumn<R>, kind: SumKind<R>): SumValue {
  if (typeof kind === "function") return kind(rows);
  let n = 0,
    all = 0,
    best: SumValue = null;
  for (const r of rows) {
    const v = valueOf(c, r);
    if (v === null || v === undefined || v === "" || v !== v || typeof v === "boolean") continue;
    n++;
    all += Number(v);
    if (best === null || (kind === "min" ? v < best : v > best)) best = v;
  }
  if (!n) return null;
  return kind === "sum" ? all : kind === "mean" ? all / n : best;
}

/** A source whose rows are all at hand, group by group and with the sums. One that asks a server gets its answer as it is: the server groups them (answerGroups). */
export function groupedSource<R>(
  source: Source<R>,
  columns: readonly DataColumn<R>[],
  by: GroupKey<R>,
  { sums = {}, order }: GroupRules<R> = {},
): Source<R, GroupedPage<R>> {
  const name = groupNamer(by, columns);
  const kinds = Object.entries(sums).map(([key, k]) => {
    const c = columns.find((x) => x.key === key);
    if (!c)
      throw oops(
        `groupRows({ sums }): there is no column "${key}". The keys are ${columns.map((x) => x.key).join(", ")}.`,
      );
    return { c, kind: typeof k === "object" ? k.of : k };
  });
  const about = (value: string, rows: readonly R[]): RowGroup => ({
    value,
    count: rows.length,
    sums: Object.fromEntries(kinds.map(({ c, kind }) => [c.key, sumOf(rows, c, kind)])),
  });
  const wrapped: Source<R, GroupedPage<R>> = (v, stop) => {
    const all = source.atHand ? { ...v, page: 1, size: Infinity } : v;
    const group = (a: Page<R>): GroupedPage<R> => {
      if (!source.atHand) {
        if (!Array.isArray((a as GroupedPage<R>).groups))
          throw oops(
            "a table with groupBy needs { rows, matched, page, groups, whole } from its server: only the server knows the sums of all pages. answerGroups(rows, columns, params, by, { sums }) makes that answer.",
          );
        return a as GroupedPage<R>;
      }
      const parts = new Map<string, R[]>();
      for (const r of a.rows) {
        const k = name(r),
          had = parts.get(k);
        if (had) had.push(r);
        else parts.set(k, [r]);
      }
      const groups = [...parts].map(([k, rows]) => about(k, rows));
      if (order) groups.sort(order);
      const rows = groups.flatMap((g) => parts.get(g.value)!),
        p = pageOf(rows.length, v.page, v.size);
      return {
        ...a,
        rows: rows.slice(p.from, p.to),
        page: p.page,
        groups,
        whole: about("", a.rows),
      };
    };
    const a = source(all, stop);
    return a instanceof Promise ? a.then(group) : group(a);
  };
  wrapped.atHand = source.atHand;
  return wrapped;
}

/** answerPage() for a table with groupBy: by and rules are those of its groupRows(). */
export function answerGroups<R>(
  rows: readonly R[],
  columns: readonly DataColumn<R>[],
  p: URLSearchParams,
  by: GroupKey<R>,
  rules: GroupRules<R> = {},
  d: Omit<ViewDefaults, "prefix"> = {},
): GroupedPage<R> {
  return groupedSource(
    localSource(rows, columns),
    columns,
    by,
    rules,
  )(viewFromUrl(p, columns, d), new AbortController().signal) as GroupedPage<R>;
}
