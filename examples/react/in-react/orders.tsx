/** dicranum's side: its table as a component a React page can use. */
import "dicranum/filters";
import { createTable, DataTable, localSource, type Column } from "dicranum";
import type { Order } from "../../table/rows";
import { toReact } from "../bridge";

export interface OrdersProps {
  rows: Order[];
  onOpen: (order: Order) => void;
  /** How many rows are picked. */
  onPick: (count: number) => void;
}

export const Orders = toReact<OrdersProps>((props) => {
  const columns: Column<Order>[] = [
    {
      key: "id",
      label: "Number",
      align: "end",
      cell: (r) => (
        <button type="button" onClick={() => props.onOpen(r)}>
          {r.id}
        </button>
      ),
    },
    { key: "customer", label: "Customer", filter: "text" },
    { key: "status", label: "Status", filter: "choice" },
    {
      key: "total",
      label: "Total",
      filter: "number",
      align: "end",
      cell: (r) => `$${r.total.toFixed(2)}`,
    },
    { key: "day", label: "Day", filter: "date" },
  ];
  const table = createTable({
    columns,
    key: (r) => r.id,
    source: localSource(() => props.rows, columns),
    sort: { key: "id", dir: "asc" },
    size: 10,
    select: true,
  });
  table.selected.subscribe((picked) => props.onPick(picked.size));
  return <DataTable table={table} label="Orders" />;
});
