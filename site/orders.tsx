/** The orders that the examples of the site are about. */
import { Badge, type Column } from "dicra";
import { orders, type Order } from "../examples/table/rows";

const TONE = { paid: "good", open: "warn", refunded: "bad" } as Record<
  string,
  "good" | "warn" | "bad" | undefined
>;
export const money = (n: number, short = false) =>
  n.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    ...(short ? { notation: "compact", maximumFractionDigits: 1 } : { minimumFractionDigits: 2 }),
  });
export const ROWS = orders(500);
export const COLUMNS: Column<Order>[] = [
  { key: "customer", label: "Customer", filter: "text" },
  {
    key: "status",
    label: "State",
    filter: "choice",
    cell: (r) => <Badge tone={TONE[r.status]}>{r.status}</Badge>,
  },
  { key: "total", label: "Total", filter: "number", align: "end", cell: (r) => money(r.total) },
  { key: "day", label: "Day", filter: "date" },
];
