/** @jsxImportSource react */
/** A React page: its state holds the orders, and the table that lists them is dicranum's. */
import { StrictMode, useState } from "react";
import { createRoot } from "react-dom/client";
import { orders, type Order } from "../../table/rows";
import { Orders } from "./orders";

function App() {
  const [rows, setRows] = useState(() => orders(1000)),
    [open, setOpen] = useState<number | null>(null),
    [picked, setPicked] = useState(0),
    [shown, setShown] = useState(true);
  const order = rows.find((r) => r.id === open);
  const refund = (o: Order) =>
    setRows(rows.map((r) => (r.id === o.id ? { ...r, status: "refunded" } : r)));
  return (
    <>
      <h1>Orders</h1>
      <div className="bar">
        <button
          type="button"
          onClick={() =>
            setRows([
              { ...rows[0], id: 0, customer: "New customer", status: "open" },
              ...rows.filter((r) => r.id),
            ])
          }
        >
          Add an order
        </button>
        <button type="button" onClick={() => setShown(!shown)}>
          {shown ? "Remove the table" : "Bring the table back"}
        </button>
        <span id="picked">{picked} picked</span>
        {order && (
          <span id="open">
            Order {order.id}, {order.customer}, {order.status}{" "}
            <button type="button" onClick={() => refund(order)}>
              Refund
            </button>
          </span>
        )}
      </div>
      {shown && <Orders rows={rows} onOpen={(o) => setOpen(o.id)} onPick={setPicked} />}
    </>
  );
}

createRoot(document.getElementById("app")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
