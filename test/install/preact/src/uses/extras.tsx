import { useState } from "preact/hooks";
import { columnWidths, csvButton, groupRows } from "dicranum";
import { DataTable, PickedBar, type TableColumn } from "dicranum/preact";

interface Order { id: number; customer: string; status: string; total: number }

const columns: TableColumn<Order>[] = [
  { key: "customer", label: "Customer" },
  { key: "status", label: "State" },
  { key: "total", label: "Total", align: "end", cell: (r) => `$${r.total}` },
];
const byState = groupRows<Order>("status", {
  sums: { total: { of: "sum", show: (v) => `$${v}` } },
  whole: true,
});
const extras = [columnWidths({ keep: "orders" }), csvButton({ name: "orders" })];

export function OrdersByState({ orders }: { orders: Order[] }) {
  const [picked, setPicked] = useState<Order[]>([]);
  return (
    <>
      <DataTable
        label="Orders by state"
        rows={orders}
        columns={columns}
        rowKey="id"
        groupBy={byState}
        extras={extras}
        select
        selected={picked}
        onSelect={setPicked}
      />
      <PickedBar count={picked.length} onClear={() => setPicked([])}>
        <button type="button">Ship</button>
      </PickedBar>
    </>
  );
}
