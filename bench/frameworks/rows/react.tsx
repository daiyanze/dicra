/** @jsxImportSource react */
import { memo, useCallback, useState } from "react";
import { createRoot } from "react-dom/client";
import { build, type Row, swapped } from "../shared";

const Line = memo(function Line(p: {
  row: Row;
  on: boolean;
  pick: (id: number) => void;
  remove: (id: number) => void;
}) {
  const { id, label } = p.row;
  return (
    <tr className={p.on ? "danger" : ""}>
      <td className="n">{id}</td>
      <td>
        <a onClick={() => p.pick(id)}>{label}</a>
      </td>
      <td>
        <a onClick={() => p.remove(id)}>
          <span className="x" aria-hidden="true" />
        </a>
      </td>
      <td className="rest" />
    </tr>
  );
});

function App() {
  const [rows, setRows] = useState<Row[]>([]),
    [picked, pick] = useState(0),
    remove = useCallback((id: number) => setRows((d) => d.filter((r) => r.id !== id)), []);
  const update = () =>
    setRows((d) => {
      const next = d.slice();
      for (let i = 0; i < next.length; i += 10)
        next[i] = { id: next[i].id, label: `${next[i].label} !!!` };
      return next;
    });
  return (
    <div>
      <button id="run" onClick={() => setRows(build(1000))}>
        Create 1,000
      </button>
      <button id="runlots" onClick={() => setRows(build(10_000))}>
        Create 10,000
      </button>
      <button id="add" onClick={() => setRows([...rows, ...build(1000)])}>
        Append 1,000
      </button>
      <button id="update" onClick={update}>
        Update every 10th
      </button>
      <button id="swap" onClick={() => setRows(swapped)}>
        Swap
      </button>
      <button id="clear" onClick={() => setRows([])}>
        Clear
      </button>
      <table>
        <tbody>
          {rows.map((r) => (
            <Line key={r.id} row={r} on={r.id === picked} pick={pick} remove={remove} />
          ))}
        </tbody>
      </table>
    </div>
  );
}
createRoot(document.getElementById("main")!).render(<App />);
