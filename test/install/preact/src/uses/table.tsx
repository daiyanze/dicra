import "dicranum/filters";
import { useState } from "preact/hooks";
import { DataTable, type TableColumn } from "dicranum/preact";

interface Order {
  id: number; customer: string; status: string; total: number;
  lines: string[];
}

const columns: TableColumn<Order>[] = [
  { key: "customer", label: "Customer", filter: "text" },
  { key: "status", label: "State", filter: "choice" },
  { key: "total", label: "Total", align: "end", cell: (r) => `$${r.total}` },
];

export function Orders({ orders }: { orders: Order[] }) {
  const [picked, setPicked] = useState<Order[]>([]);
  return (
    <DataTable
      label="Orders"
      rows={orders}
      columns={columns}
      rowKey="id"
      select
      selected={picked}
      onSelect={setPicked}
      cells={{ status: (r) => <strong>{r.status}</strong> }}
      detail={(r) => <ul>{r.lines.map((l) => <li key={l}>{l}</li>)}</ul>}
      tools={picked.length > 0 && <button type="button">Ship {picked.length}</button>}
    />
  );
}
