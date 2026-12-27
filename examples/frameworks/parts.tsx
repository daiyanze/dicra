/**
 * Five dicra components with props that every framework can give: plain values, onX functions, value with onChange, and places for what the
 * framework draws. N is what a framework draws: ReactNode, Vue's nodes, a Svelte snippet.
 */
import { createTable, DataTable, effect, LineChart, localSource, MultiSelect, NumberRange, signal, TextFilter, untrack, type ChartProps, type Column, type Filter, type SelectItem, type Signal, type Sort } from "dicra";
import { Slot } from "./core";

export interface TableProps<R, N = never> {
  label: string;
  rows: readonly R[];
  /** Read once, with rowKey, sort, size and select: a constant outside the component. */
  columns: readonly Column<R>[];
  rowKey: (row: R) => string | number;
  sort?: Sort;
  size?: number;
  select?: boolean;
  onSelect?: (rows: R[]) => void;
  /** What the framework draws in the cells of a column, by the column's key. */
  cells?: { [key: string]: (row: R) => N };
}
/** given: Svelte hands a snippet more than the row. */
export function Table<R>(p: TableProps<R, unknown>) {
  const drawn = untrack(() => Object.keys(p.cells ?? {}));
  const columns = p.columns.map((c) => (drawn.includes(c.key) ? { ...c, cell: (row: R) => <Slot of={(...given: [R]) => untrack(() => p.cells?.[c.key]?.(...given))} args={row} /> } : c));
  const table = createTable({ columns, key: p.rowKey, source: localSource(() => p.rows, columns), sort: p.sort, size: p.size, select: p.select });
  let first = true;
  table.selected.subscribe((rows) => { if (!first) untrack(() => p.onSelect?.([...rows.values()])); first = false; });
  return <DataTable table={table} label={p.label} />;
}

export interface Held { label: string; value?: Filter; onChange?: (value: Filter) => void }
const alike = (a: Filter, b: Filter) => JSON.stringify(a) === JSON.stringify(b);
/** value and onChange as the signal dicra's fields take. */
function held(p: Held): Signal<Filter> {
  const s = signal<Filter>(untrack(() => p.value) ?? {}, alike);
  effect(() => { s.value = p.value ?? {}; });
  effect(() => { const v = s.value; untrack(() => { if (!alike(v, p.value ?? {})) p.onChange?.(v); }); });
  return s;
}
export type TextProps = Held & { placeholder?: string };
export const Text = (p: TextProps) => <TextFilter label={p.label} placeholder={p.placeholder} value={held(p)} />;
export type RangeProps = Held;
export const Range = (p: RangeProps) => <NumberRange label={p.label} value={held(p)} />;
export type ChoiceProps = Held & { items: readonly SelectItem[] };
export const Choice = (p: ChoiceProps) => <MultiSelect label={p.label} items={() => p.items} value={held(p)} />;

export type LineProps<R> = Omit<ChartProps<R>, "data" | "busy" | "series"> & { data: readonly R[]; series: ChartProps<R>["series"] };
/** The rows are followed; the rest is read once. */
export const Line = <R,>(p: LineProps<R>) => <LineChart {...p} data={() => p.data} />;
