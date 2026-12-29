/** What the four sample pages share: the orders, the columns and the sums for the chart. */
import { passes, type Filter } from "dicranum";
import type { TableColumn } from "dicranum/react";
import { orders, type Order } from "../table/rows";

export type { Order };
export const start = () => orders(300);
export const columns: TableColumn<Order>[] = [
  { key: "id", label: "Number", align: "end" },
  { key: "customer", label: "Customer" },
  { key: "status", label: "Status" },
  { key: "total", label: "Total", align: "end", cell: (r) => `$${r.total.toFixed(2)}` },
  { key: "day", label: "Day" },
];
export const statuses = ["open", "paid", "shipped", "refunded"].map((value) => ({
  value,
  label: value[0].toUpperCase() + value.slice(1),
}));
export const byId = (r: Order) => r.id;
export const oldest = { key: "id", dir: "asc" } as const;
/** One row open at a time, with a name for its button. */
export const open = { one: true, label: (r: Order) => `Note of order ${r.id}` };
export interface Month {
  month: string;
  sales: number;
}
export const series = [{ key: "sales", label: "Sales" }] as const;

export const filtered = (rows: readonly Order[], name: Filter, total: Filter, status: Filter) =>
  rows.filter(
    (r) =>
      passes("text", name)(r.customer) &&
      passes("number", total)(r.total) &&
      passes("choice", status)(r.status),
  );
export function months(rows: readonly Order[]): Month[] {
  const sums = new Map<string, number>();
  for (const r of rows) {
    const m = r.day.slice(0, 7);
    sums.set(m, (sums.get(m) ?? 0) + r.total);
  }
  return [...sums]
    .map(([month, sales]) => ({ month, sales }))
    .sort((a, b) => (a.month < b.month ? -1 : 1));
}
/** A part that breaks when it is told to: the error is the framework's to show. */
export const Fragile = (p: { broken: boolean }) => [
  () => {
    if (p.broken) throw new Error("It broke.");
    return "whole";
  },
];
