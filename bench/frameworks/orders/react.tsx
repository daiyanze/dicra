/** @jsxImportSource react */
import { memo, useCallback, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  COLUMNS,
  cut,
  first,
  look,
  money,
  type Order,
  refetched,
  type Sort,
  ticked,
  toggled,
} from "../shared";

const Line = memo(function Line({
  row,
  on,
  pick,
}: {
  row: Order;
  on: boolean;
  pick: (id: number) => void;
}) {
  return (
    <tr className={on ? "danger" : ""}>
      <td>
        <input type="checkbox" aria-label="Pick" checked={on} onChange={() => pick(row.id)} />
      </td>
      <td className="n">{row.id}</td>
      <td>{row.customer}</td>
      <td>{row.country}</td>
      <td>
        <span className={`tag ${row.status}`}>{row.status}</span>
      </td>
      <td className="n">{money(row.total)}</td>
      <td className="n">{row.items}</td>
      <td>{row.day}</td>
    </tr>
  );
});

function App() {
  const [rows, setRows] = useState<readonly Order[]>(first),
    [word, setWord] = useState(""),
    [sort, setSort] = useState<Sort>(""),
    [page, setPage] = useState(1),
    [picked, setPicked] = useState<ReadonlySet<number>>(new Set());
  const found = useMemo(() => look(rows, word, sort), [rows, word, sort]),
    shown = useMemo(() => cut(found, page), [found, page]),
    pick = useCallback((id: number) => setPicked((s) => toggled(s, id)), []);
  return (
    <div>
      <input
        id="word"
        aria-label="Customer"
        onInput={(e) => {
          setPage(1);
          setWord(e.currentTarget.value);
        }}
      />
      <button id="next" onClick={() => setPage(page + 1)}>
        Next
      </button>
      <button id="tick" onClick={() => setRows(ticked)}>
        Tick
      </button>
      <button id="refetch" onClick={() => setRows(refetched())}>
        Refetch
      </button>
      <p id="count">
        {found.length} orders, {picked.size} picked
      </p>
      <table>
        <thead>
          <tr>
            <th />
            {COLUMNS.map((c) => (
              <th key={c.key}>
                <button
                  id={`by-${c.key}`}
                  onClick={() => {
                    setPage(1);
                    setSort(c.key);
                  }}
                >
                  {c.label}
                </button>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {shown.map((r) => (
            <Line key={r.id} row={r} on={picked.has(r.id)} pick={pick} />
          ))}
        </tbody>
      </table>
    </div>
  );
}
createRoot(document.getElementById("main")!).render(<App />);
