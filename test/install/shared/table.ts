/** What each app in this folder draws with the installed dicranum: a table, a filter over it and a chart. */
import "dicranum/filters";
import { createTable, DataTable, LineChart, localSource, render, signal, TextFilter, type Column, type Filter } from "dicranum";

interface Order { id: number; customer: string; total: number; day: string }
const orders: Order[] = [
  { id: 1, customer: "Ada", total: 40, day: "2026-12-01" },
  { id: 2, customer: "Bo", total: 25.5, day: "2026-12-02" },
];
const columns: Column<Order>[] = [
  { key: "customer", label: "Customer", filter: "text" },
  { key: "total", label: "Total", align: "end", cell: (r) => `$${r.total.toFixed(2)}` },
];

/** Gives back what ends it. */
export function draw(el: HTMLElement) {
  const name = signal<Filter>({});
  return render(el, () => [
    TextFilter({ label: "Name", value: name }),
    LineChart({ label: "Sales a day", data: orders, x: "day", series: [{ key: "total", label: "Sales" }] }),
    DataTable({ table: createTable({ columns, key: (r) => r.id, source: localSource(orders, columns) }), label: "Orders" }),
  ]);
}
