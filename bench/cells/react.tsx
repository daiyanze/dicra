/** @jsxRuntime automatic */
/** @jsxImportSource react */
import { useState } from "react";
import { createRoot } from "react-dom/client";
import { DataTable } from "../../src/react";
import { columns, go, key, rows, type Order } from "./page";

function Tag({ text }: { text: string }) {
  const [open, setOpen] = useState(false);
  return <b onClick={() => setOpen(!open)}>{open ? text.toUpperCase() : text}</b>;
}
const CELLS = {
  text: undefined,
  tags: { status: (r: Order) => <b>{r.status}</b>, country: (r: Order) => <i>{r.country}</i> },
  parts: {
    status: (r: Order) => <Tag text={r.status} />,
    country: (r: Order) => <Tag text={r.country} />,
  },
};
go((el, kind, size) => {
  const root = createRoot(el);
  root.render(
    <DataTable
      label="Orders"
      rows={rows}
      columns={columns}
      rowKey={key}
      size={size}
      cells={CELLS[kind]}
    />,
  );
  return () => root.unmount();
});
