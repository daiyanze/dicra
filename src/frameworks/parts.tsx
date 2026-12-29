/**
 * dicranum's data parts with props that any framework can give: plain values, onX functions, value with onChange, and places for what the
 * framework draws. N is what it draws: React's nodes, Vue's. The layers (react.ts, preact.ts, vue.ts) export them under the same names.
 *
 * Followed as they change: rows, data, items, values, handlers, what the framework draws. The other props say what the part is: a new word
 * or number in them draws it anew.
 */
/** @jsxRuntime automatic */
/** @jsxImportSource dicranum */
import * as charts from "../components/charts";
import type { ChartProps, Series } from "../components/charts";
import * as fields from "../components/filters";
import * as extras from "../components/extras";
import { DataTable as TableView } from "../components/table";
import { localSource, type Filter, type Page, type Sort, type Source } from "../data/view";
import {
  cellOf,
  createTable,
  type Column,
  type ExpandOptions,
  type GroupPart,
  type TableExtra,
  type TableWords,
  type TreeOptions,
} from "../headless/table";
import type { SelectItem } from "../headless/select";
import type { RowsPart } from "../headless/virtual";
import type { Child } from "../jsx-runtime";
import { computed, effect, signal, untrack, type Signal } from "../reactive";
import type { ChartWords, ExtraWords, FilterWords } from "../words";
import { alike, drawn, Slot } from "./core";

/** What the framework draws, or a function that gives it. */
export type Piece<N> = N | (() => N);
// given: Svelte hands a snippet more than its arguments
const call = (v: unknown, given: unknown[]) =>
  typeof v === "function" ? (v as (...given: unknown[]) => unknown)(...given) : v;
/** A place for it, and nothing while there is nothing to draw. */
export function piece(read: () => unknown, otherwise?: Child): () => Child {
  const some = computed(() => {
    const v = read();
    return v !== undefined && v !== null && v !== false && v !== "";
  });
  return () =>
    some.value ? (
      <Slot of={(...given: unknown[]) => untrack(() => call(read(), given))} args={undefined} />
    ) : (
      otherwise
    );
}

/**
 * value and onChange as the signal dicranum's own fields take. Without value the part keeps it by itself. to and from: what the signal holds, when that
 * is something else than the page's value.
 */
export function held<V, H = V>(p: {
  value: () => V | null | undefined;
  tell: (v: V) => void;
  none: V;
  to?: (v: V) => H;
  from?: (h: H) => V;
}): Signal<H> {
  const to = p.to ?? ((v: V) => v as unknown as H),
    from = p.from ?? ((h: H) => h as unknown as V);
  let told = untrack(p.value) ?? p.none;
  const s = signal<H>(to(told), (a, b) => alike(from(a), from(b)));
  // a form that is reset gives undefined or null for "nothing": one that never gave a value leaves it to the part
  let given = false;
  effect(() => {
    const v = p.value();
    if (v === undefined && !given) return;
    given = true;
    told = v ?? p.none;
    s.value = to(told);
  });
  effect(() => {
    const v = from(s.value);
    if (!alike(v, told)) {
      told = v;
      untrack(() => p.tell(v));
    }
  });
  return s;
}

// ---------------------------------------------------------------- the table

/** A column of a table. What a component of the page draws in its cells goes in cells; cell here gives text. */
export type TableColumn<R> = Omit<Column<R>, "cell" | "live"> & {
  cell?: (row: R) => string | number | null | undefined;
};
export interface TableSettings<R> {
  /** What the table lists, for screen readers: "Orders" */
  label: string;
  /** Better a constant outside the component. Other keys, labels or settings draw the table anew. */
  columns: readonly TableColumn<R>[];
  /** What makes a row the same row when the rows change: the name of the field with its id, "id", or a function that gives it. */
  rowKey: (keyof R & string) | ((row: R) => string | number);
  /** The order when nobody has chosen one. */
  sort?: Sort;
  /** Rows on a page (50). */
  size?: number;
  /** Sizes the reader can choose from. */
  sizes?: readonly number[];
  /** Keep order, page and filters in the address. A word instead of true goes before each name: for the second table on a page. */
  url?: boolean | string;
  /** Rows can be picked: true, or no more than max, with a name for each checkbox. */
  select?: boolean | { max?: number; label?: (row: R) => string };
  /** The picked rows, when the page holds them. Without it the table does. */
  selected?: readonly R[];
  onSelect?: (rows: R[]) => void;
  /** How rows open when the page draws a detail: one at a time, only those that can, with a name for each button. */
  expand?: Omit<ExpandOptions<R>, "value">;
  /** The keys of the open rows, when the page holds them. Without it the table does. */
  expanded?: readonly (string | number)[];
  onExpand?: (keys: (string | number)[]) => void;
  /** Rows under rows. children: the name of the field with them, or a function that gives them; or load, which asks for them when a row is opened. */
  tree?: Omit<TreeOptions<R>, "value" | "children"> & {
    children?: (keyof R & string) | ((row: R) => readonly R[] | undefined);
  };
  /** Of a tree: the keys of the rows whose rows are on show, when the page holds them. Without it the table does. */
  branches?: readonly (string | number)[];
  onBranch?: (keys: (string | number)[]) => void;
  /** groupRows("status", { sums: { total: "sum" } }) of dicranum: the rows in groups, each with its sums. */
  groupBy?: GroupPart<R>;
  /** What else it has: [columnWidths({ keep: "orders" }), csvButton({ name: "orders" })] of dicranum. */
  extras?: readonly TableExtra[];
  /** The row a link came for, by its key; index is its place in the whole list, from 0. */
  at?: { key: string | number; index?: number };
  /** How long typing in a filter rests before the rows are asked for, in ms (250). */
  pause?: number;
  /** A menu to choose the columns from. */
  chooser?: boolean;
  /** The filters that are on, over the table, each with a button that takes it off. */
  chips?: boolean;
  /** "none": no fields under the names of the columns. */
  filters?: "head" | "none";
  /** The first column goes along when the box is scrolled sideways (true). */
  pinFirst?: boolean;
  /** "cards": in a narrow place each row becomes a card. */
  narrow?: "cards";
  /** virtualRows({ rowHeight: 36 }) of dicranum: all rows on one page, and only those on screen are drawn. */
  virtual?: RowsPart;
  /** Words in another language, or of your own. */
  words?: Partial<TableWords>;
}
interface TableDrawn<R, N> {
  /** What the page draws in the cells of a column, by the column's key. */
  cells?: { [column: string]: (row: R) => N };
  /** What is under a row once it is opened: each row gets a button. Not with virtual. */
  detail?: (row: R) => N;
  /** Beside the Columns menu, over the table: buttons for the picked rows. */
  tools?: Piece<N>;
  /** A row over the others that is none of them: a notice, the sums. */
  banner?: Piece<N>;
  /** What to say when there are no rows at all. */
  empty?: Piece<N>;
}
export type TableRows<R> =
  /** All of them; undefined while they are on their way. */
  | { rows: readonly R[] | undefined; source?: undefined; version?: undefined }
  /** Rows on a server: remoteSource("/api/orders", load) of dicranum, or a function of your own. Another version asks it again. */
  | { source: Source<R>; version?: string | number; rows?: undefined };
export type DataTableProps<R, N = never> = TableSettings<R> & TableDrawn<R, N> & TableRows<R>;

export function DataTable<R>(p: DataTableProps<R, unknown>): Child {
  const keyBy =
    (k: DataTableProps<R>["rowKey"]) =>
    (r: R): string | number =>
      typeof k === "function" ? k(r) : (r[k] as string | number);
  const rowsBy = (rows: readonly R[]): ReadonlyMap<string | number, R> => {
    const key = keyBy(untrack(() => p.rowKey));
    return new Map(rows.map((r) => [key(r), r]));
  };
  const picked = held<readonly R[], ReadonlyMap<string | number, R>>({
    value: () => p.selected,
    tell: (rows) => p.onSelect?.([...rows]),
    none: [],
    to: rowsBy,
    from: (m) => [...m.values()],
  });
  const keys = (
    value: () => readonly (string | number)[] | undefined,
    tell: (keys: readonly (string | number)[]) => void,
  ) =>
    held<readonly (string | number)[], ReadonlySet<string | number>>({
      value,
      tell,
      none: [],
      to: (keys) => new Set(keys),
      from: (keys) => [...keys],
    });
  const open = keys(
      () => p.expanded,
      (keys) => p.onExpand?.([...keys]),
    ),
    branches = keys(
      () => p.branches,
      (keys) => p.onBranch?.([...keys]),
    );
  return drawn(
    p,
    [
      "label",
      "columns",
      "rowKey",
      "cells",
      "detail",
      "expand",
      "tree",
      "groupBy",
      "extras",
      "sort",
      "size",
      "sizes",
      "url",
      "select",
      "at",
      "pause",
      "chooser",
      "chips",
      "filters",
      "pinFirst",
      "narrow",
      "virtual",
      "words",
      "source",
    ],
    (now) => {
      const key = keyBy(now.rowKey);
      // the rest: Svelte hands a snippet more than the row
      const columns = now.columns.map(
        (c): Column<R> =>
          now.cells?.[c.key]
            ? {
                ...c,
                live: (row) => (
                  <Slot
                    of={(...given: [R]) => now.cells![c.key](...given)}
                    args={() => row.value}
                    who={() => key(row.value)}
                    text={cellOf(c, row.peek())}
                  />
                ),
              }
            : c,
      );
      const local = localSource<R>(() => p.rows ?? [], columns),
        { source } = now;
      const rows: Source<R> = (view, stop) =>
        p.rows ? local(view, stop) : new Promise<Page<R>>(() => {});
      rows.atHand = true;
      const under = now.tree?.children;
      rows.under = (children) => {
        const inner = local.under!(children),
          all: Source<R> = (view, stop) =>
            p.rows ? inner(view, stop) : new Promise<Page<R>>(() => {});
        all.atHand = true;
        return all;
      };
      const table = createTable<R>({
        columns,
        key,
        sort: now.sort,
        size: now.size ?? (now.virtual ? Infinity : undefined),
        sizes: now.sizes,
        url: now.url,
        at: now.at,
        pause: now.pause,
        words: now.words,
        select: now.select && { ...(now.select === true ? {} : now.select), value: picked },
        expand: { ...now.expand, value: open },
        tree: now.tree && {
          ...now.tree,
          children: typeof under === "string" ? (r) => r[under] as readonly R[] : under,
          value: branches,
        },
        groupBy: now.groupBy,
        source: source
          ? (view, stop) => {
              void p.version;
              return source(view, stop);
            }
          : rows,
      });
      return (
        <TableView<R>
          table={table}
          label={now.label}
          chooser={now.chooser}
          chips={now.chips}
          filters={now.filters}
          pinFirst={now.pinFirst}
          narrow={now.narrow}
          rows={now.virtual}
          extras={now.extras}
          anew
          detail={
            now.detail &&
            ((row) => <Slot of={(...given: [R]) => now.detail!(...given)} args={() => row.value} />)
          }
          tools={piece(() => p.tools)}
          banner={piece(() => p.banner)}
          empty={piece(() => p.empty, table.words.empty)}
        />
      );
    },
  );
}

export interface PickedBarProps<N = never> {
  /** How many rows are picked: picked.length. Nothing is shown for 0. */
  count: number;
  /** Lets go of them: () => setPicked([]) */
  onClear: () => void;
  words?: Partial<ExtraWords>;
  /** The buttons. */
  children?: N;
}
export const PickedBar = (p: PickedBarProps<unknown>): Child => (
  <extras.PickedBar count={() => p.count} clear={() => p.onClear()} words={p.words}>
    {piece(() => p.children)}
  </extras.PickedBar>
);

// ---------------------------------------------------------------- the fields of a list's filters

export interface FieldProps<V> {
  label: string;
  disabled?: boolean;
  /** It holds something wrong: the red edge. The three aria-* are what form libraries hand to a field. */
  "aria-invalid"?: boolean | "true" | "false";
  "aria-required"?: boolean | "true" | "false";
  /** The id of the message about it. */
  "aria-describedby"?: string;
  /** The focus went elsewhere, and not into the field's own list or calendar. */
  onBlur?: () => void;
  /** The label is only for screen readers. */
  hideLabel?: boolean;
  id?: string;
  /** Without it the field keeps its value by itself. null is none. */
  value?: V | null;
  onChange?: (value: V) => void;
  /** Words in another language. */
  words?: Partial<FilterWords>;
}
export type FilterProps = FieldProps<Filter>;
const NAME = ["label", "hideLabel", "id", "words"] as const;
/** What a form says of it is followed: the field stays the same one. */
const state = (p: Omit<FieldProps<unknown>, "value" | "onChange">): fields.FieldState => ({
  disabled: () => p.disabled,
  "aria-invalid": () => p["aria-invalid"],
  "aria-required": () => p["aria-required"],
  "aria-describedby": () => p["aria-describedby"],
  onBlur: () => p.onBlur?.(),
});
const filterOf = (p: FilterProps) =>
  held<Filter>({ value: () => p.value, tell: (v) => p.onChange?.(v), none: {} });

export type TextFilterProps = FilterProps & { placeholder?: string };
export function TextFilter(p: TextFilterProps): Child {
  const value = filterOf(p);
  return drawn(p, [...NAME, "placeholder"], (now) => (
    <fields.TextFilter {...now} {...state(p)} value={value} />
  ));
}
export type NumberRangeProps = FilterProps;
export function NumberRange(p: NumberRangeProps): Child {
  const value = filterOf(p);
  return drawn(p, NAME, (now) => <fields.NumberRange {...now} {...state(p)} value={value} />);
}
/** min, max: the first and the last day that can be picked, "2026-12-05". */
export type DateRangeProps = FilterProps & { min?: string; max?: string };
export function DateRange(p: DateRangeProps): Child {
  const value = filterOf(p);
  return drawn(p, [...NAME, "min", "max"], (now) => (
    <fields.DateRange {...now} {...state(p)} value={value} />
  ));
}

export interface ChoiceSettings {
  placeholder?: string;
  /** The most options drawn at once (100): typing finds the others. */
  limit?: number;
  /** How long typing rests before search is asked, in ms (200). */
  pause?: number;
}
export type ChoiceItems<T extends SelectItem> =
  | { items: readonly T[]; search?: undefined }
  /** Options on a server. signal aborts when more is typed. */
  | { search: (text: string, signal: AbortSignal) => Promise<readonly T[]>; items?: undefined };
type ChoiceProps<T extends SelectItem, N> = ChoiceSettings &
  ChoiceItems<T> & {
    /** What an option shows: its label. */ option?: (item: T) => N;
  };
const CHOICE = [...NAME, "placeholder", "option", "limit", "pause", "search"] as const;
const choices = <T extends SelectItem>(
  p: ChoiceProps<T, unknown>,
  now: Pick<ChoiceProps<T, unknown>, "option" | "search">,
) => ({
  items: now.search ? undefined : () => p.items ?? [],
  option:
    now.option && ((item: T) => <Slot of={(...given: [T]) => now.option!(...given)} args={item} />),
});

export type MultiSelectProps<T extends SelectItem = SelectItem, N = never> = FilterProps &
  ChoiceProps<T, N> & {
    /** One at a time. */ one?: boolean;
  };
export function MultiSelect<T extends SelectItem>(p: MultiSelectProps<T, unknown>): Child {
  const value = filterOf(p);
  return drawn(p, [...CHOICE, "one"], (now) => (
    <fields.MultiSelect<T> {...now} {...state(p)} {...choices(p, now)} value={value} />
  ));
}
/** free: any text will do, the options are suggestions. */
export type AutocompleteProps<T extends SelectItem = SelectItem, N = never> = FieldProps<string> &
  ChoiceProps<T, N> & { free?: boolean };
export function Autocomplete<T extends SelectItem>(p: AutocompleteProps<T, unknown>): Child {
  const value = held<string>({ value: () => p.value, tell: (v) => p.onChange?.(v), none: "" });
  return drawn(p, [...CHOICE, "free"], (now) => (
    <fields.Autocomplete<T> {...now} {...state(p)} {...choices(p, now)} value={value} />
  ));
}

export interface ChipsProps {
  /** What they are, for screen readers: "Extensions to compare" */
  label?: string;
  items: readonly { value: string | number; label: string }[];
  onRemove: (value: string | number) => void;
  /** Takes all of them out: a button, once there are two. */
  onClear?: () => void;
  words?: Partial<FilterWords>;
}
export function Chips(p: ChipsProps): Child {
  return drawn(p, ["label", "onRemove", "onClear", "words"], (now) => (
    <fields.Chips
      label={now.label}
      words={now.words}
      items={() => p.items}
      remove={now.onRemove}
      clear={now.onClear}
    />
  ));
}

// ---------------------------------------------------------------- charts

type Plain<R> = Omit<ChartProps<R>, "data" | "busy"> & {
  /** undefined while they are on their way. */
  data: readonly R[] | undefined;
  /** True while newer rows are on their way: the old ones stay, paler. */
  busy?: boolean;
};
const CHART = [
  "label",
  "hideLabel",
  "x",
  "xName",
  "series",
  "height",
  "format",
  "xLabel",
  "words",
] as const;
const rowsOf = <R,>(p: Plain<R>) => ({ data: () => p.data ?? [], busy: () => !!p.busy });

export type LineChartProps<R> = Plain<R> & { smooth?: boolean; fit?: boolean };
export const LineChart = <R,>(p: LineChartProps<R>): Child =>
  drawn(
    p,
    [...CHART, "smooth", "fit"],
    (now) => <charts.LineChart<R> {...now} {...rowsOf(p)} />,
    true,
  );
export type AreaChartProps<R> = Plain<R> & { smooth?: boolean; stacked?: boolean };
export const AreaChart = <R,>(p: AreaChartProps<R>): Child =>
  drawn(
    p,
    [...CHART, "smooth", "stacked"],
    (now) => <charts.AreaChart<R> {...now} {...rowsOf(p)} />,
    true,
  );
export type BarChartProps<R> = Plain<R> & { stacked?: boolean; across?: boolean };
export const BarChart = <R,>(p: BarChartProps<R>): Child =>
  drawn(
    p,
    [...CHART, "stacked", "across"],
    (now) => <charts.BarChart<R> {...now} {...rowsOf(p)} />,
    true,
  );

export interface SparklineProps {
  /** What it shows, for screen readers. */
  label: string;
  values: readonly (number | null)[];
  area?: boolean;
  smooth?: boolean;
  color?: 1 | 2 | 3 | 4 | 5 | 6;
  format?: (n: number) => string;
  words?: Partial<ChartWords>;
}
export const Sparkline = (p: SparklineProps): Child =>
  drawn(
    p,
    ["label", "area", "smooth", "color", "format", "words"],
    (now) => <charts.Sparkline {...now} values={() => p.values} />,
    true,
  );
export type { Series };
