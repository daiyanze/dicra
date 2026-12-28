/** @jsxRuntime automatic */
/** @jsxImportSource preact */
import { useState } from "preact/hooks";
import { render } from "preact";
import { DataTable } from "../../src/preact";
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
  render(
    <DataTable
      label="Orders"
      rows={rows}
      columns={columns}
      rowKey={key}
      size={size}
      cells={CELLS[kind]}
    />,
    el,
  );
  return () => render(null, el);
});
