import "dicranum/shapes/data.css";
import "dicranum/shapes/extras.css";
import "dicranum/shapes/ai.css";
import "dicranum/themes/soft.css";
import { useState } from "react";
import { createRoot } from "react-dom/client";
import { DataTable, LineChart, TextFilter, type Filter, type TableColumn } from "dicranum/react";
import { Sales } from "./uses/charts";
import { LateOrders } from "./uses/agent";
import { Ask } from "./uses/chat";
import { FindOrders } from "./uses/filters";
import { Orders } from "./uses/table";
import { OrdersByState } from "./uses/extras";
import { late, months, orders as sampleOrders } from "../../shared/uses";

interface Order { id: number; customer: string; total: number; day: string; paid: boolean }
const orders: Order[] = [
  { id: 1, customer: "Ada", total: 40, day: "2026-12-01", paid: true },
  { id: 2, customer: "Bo", total: 25.5, day: "2026-12-02", paid: false },
];
const columns: TableColumn<Order>[] = [
  { key: "customer", label: "Customer" },
  { key: "total", label: "Total", align: "end", cell: (r) => `$${r.total.toFixed(2)}` },
  { key: "paid", label: "Paid" },
];

function App() {
  const [name, setName] = useState<Filter>({}), [picked, setPicked] = useState<Order[]>([]);
  const rows = orders.filter((r) => r.customer.toLowerCase().includes((name.text ?? "").toLowerCase()));
  return <>
    <TextFilter label="Name" value={name} onChange={setName} />
    <LineChart label="Sales a day" data={rows} x="day" series={[{ key: "total", label: "Sales" }]} />
    <DataTable label="Orders" rows={rows} columns={columns} rowKey={(r) => r.id} select selected={picked} onSelect={setPicked}
      cells={{ paid: (r) => <strong>{r.paid ? "paid in full" : "open"}</strong> }} tools={picked.length > 0 && <span>{picked.length} picked</span>} />
    <Orders orders={sampleOrders} /><OrdersByState orders={sampleOrders} /><FindOrders orders={sampleOrders} /><Sales months={months} loading={false} /><Ask /><LateOrders answer={late} onAgree={async () => {}} />
  </>;
}
createRoot(document.getElementById("app")!).render(<App />);
