/** @jsxImportSource react */
import "dicranum/filters";
import { Component, createContext, StrictMode, useContext, useState, type ReactNode } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import type { Filter } from "dicranum";
import {
  DataTable,
  LineChart,
  MultiSelect,
  NumberRange,
  TextFilter,
  toReact,
} from "dicranum/react";
import {
  byId,
  columns,
  filtered,
  Fragile,
  months,
  oldest,
  open,
  series,
  start,
  statuses,
  type Order,
} from "../sample";

const Mood = createContext("no context");
const Broken = toReact(Fragile);
class Boundary extends Component<{ children: ReactNode }, { said?: string }> {
  override state: { said?: string } = {};
  static getDerivedStateFromError(e: Error) {
    return { said: e.message };
  }
  override render() {
    return this.state.said ?? this.props.children;
  }
}
function Status({ order, onShip }: { order: Order; onShip: () => void }) {
  const mood = useContext(Mood),
    [n, setN] = useState(0);
  return (
    <button
      type="button"
      data-mood={mood}
      onClick={() => {
        setN(n + 1);
        onShip();
      }}
    >
      {order.status}
      {n ? ` ×${n}` : ""}
    </button>
  );
}

export function App() {
  const [rows, setRows] = useState(start),
    [name, setName] = useState<Filter>({}),
    [total, setTotal] = useState<Filter>({}),
    [status, setStatus] = useState<Filter>({});
  const [picked, setPicked] = useState<Order[]>([]),
    [mood, setMood] = useState("calm"),
    [shipped, setShipped] = useState(0),
    [shown, setShown] = useState(true),
    [broken, setBroken] = useState(false);
  const visible = filtered(rows, name, total, status);
  return (
    <Mood.Provider value={mood}>
      <h1>React</h1>
      <div className="bar">
        <button
          type="button"
          onClick={() =>
            setRows([{ ...rows[0], id: 0, customer: "New customer", status: "open" }, ...rows])
          }
        >
          Add
        </button>
        <button
          type="button"
          onClick={() => setRows(rows.map((r) => (r.id === 1 ? { ...r, customer: "Changed" } : r)))}
        >
          Change
        </button>
        <button
          type="button"
          onClick={() => {
            setName({});
            setTotal({});
            setStatus({});
          }}
        >
          Clear
        </button>
        <button type="button" onClick={() => setMood("glad")}>
          Mood
        </button>
        <button type="button" onClick={() => setShown(!shown)}>
          Toggle
        </button>
        <button type="button" onClick={() => setBroken(true)}>
          Break
        </button>
        <output id="said">
          {visible.length} orders, {picked.length} picked, {shipped} pressed
        </output>{" "}
        <output id="broken">
          <Boundary>
            <Broken broken={broken} />
          </Boundary>
        </output>
      </div>
      {shown && (
        <>
          <div className="bar">
            <TextFilter label="Customer" value={name} onChange={setName} />
            <NumberRange label="Total" value={total} onChange={setTotal} />
            <MultiSelect label="Status" items={statuses} value={status} onChange={setStatus} />
          </div>
          <LineChart
            label="Sales a month"
            data={months(visible)}
            x="month"
            series={series}
            height={160}
          />
          <DataTable
            label="Orders"
            rows={visible}
            columns={columns}
            rowKey={byId}
            sort={oldest}
            size={8}
            select
            onSelect={setPicked}
            cells={{ status: (r) => <Status order={r} onShip={() => setShipped(shipped + 1)} /> }}
            expand={open}
            detail={(r) => (
              <p className="note">
                {r.customer}: {r.note || "no note"}, {mood} <input aria-label="Reply" />
              </p>
            )}
          />
        </>
      )}
    </Mood.Provider>
  );
}
if (typeof document !== "undefined") {
  const el = document.getElementById("app")!,
    app = (
      <StrictMode>
        <App />
      </StrictMode>
    );
  // the HTML a server wrote is taken over (test/pages.ts writes it for the tests)
  if (el.firstChild) hydrateRoot(el, <App />, { onRecoverableError: (e) => console.error(e) });
  else createRoot(el).render(app);
}
