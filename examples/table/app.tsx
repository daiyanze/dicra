/**
 * The data table over 100,000 made-up orders. ?n=1000 makes fewer; ?kind= picks how they come:
 * local (default), virtual (all on one page), server (a pretend one that takes 400 ms), failing, empty, cards.
 */
import "dicranum/filters";
import {
  answerPage,
  appUrl,
  createTable,
  DataTable,
  localSource,
  remoteSource,
  render,
  themeButton,
  virtualRows,
  type Column,
} from "dicranum";
import { orders, type Order } from "./rows";

const q = appUrl().searchParams,
  kind = q.get("kind") ?? "local",
  all = orders(kind === "empty" ? 0 : Number(q.get("n") ?? 100_000));

const columns: Column<Order>[] = [
  { key: "customer", label: "Customer", filter: "text", width: "12rem" },
  { key: "status", label: "Status", filter: "choice" },
  { key: "country", label: "Country", filter: "choice" },
  {
    key: "total",
    label: "Total",
    filter: "number",
    align: "end",
    cell: (r) => `$${r.total.toFixed(2)}`,
  },
  { key: "items", label: "Items", align: "end" },
  { key: "day", label: "Day", filter: "date" },
  { key: "id", label: "Number", align: "end", cell: (r) => <a href={`#${r.id}`}>{r.id}</a> },
  { key: "note", label: "Note", sort: false, hidden: true },
];

let tries = 0;
/** What load() of an app would do, without a server: it answers the address as answerPage() would in a Worker. */
const load = async <T,>(url: string, o: { signal: AbortSignal }) => {
  await new Promise((ok) => setTimeout(ok, 400));
  o.signal.throwIfAborted();
  if (kind === "failing" && tries++ % 2 === 0) throw new Error("The server is away.");
  return answerPage(all, columns, new URL(url, "http://x").searchParams) as T;
};

function Orders() {
  const table = createTable({
    columns,
    key: (r) => r.id,
    source:
      kind === "server" || kind === "failing"
        ? remoteSource<Order>("/api/orders", load)
        : localSource(all, columns),
    sort: { key: "day", dir: "desc" },
    url: true,
    select: true,
    ...(kind === "virtual" ? { size: Infinity } : { sizes: [25, 50, 100] }),
  });
  return (
    <DataTable
      table={table}
      label="Orders"
      chooser
      narrow={kind === "cards" ? "cards" : undefined}
      rows={kind === "virtual" ? virtualRows({ rowHeight: 36 }) : undefined}
      tools={
        <button
          type="button"
          onClick={table.clearSelected}
          hidden={() => !table.selected.value.size}
        >
          Clear selection
        </button>
      }
    />
  );
}

render(document.getElementById("app")!, () => (
  <>
    <p>
      {["local", "virtual", "server", "failing", "empty", "cards"].map((k) => (
        <a href={`?kind=${k}`}>{k}</a>
      ))}
      <button type="button" id="theme">
        Theme
      </button>{" "}
      <button
        type="button"
        onClick={() => {
          const d = document.documentElement.dataset;
          d.ui = d.ui === "ticket" ? "quiet" : "ticket";
        }}
      >
        Look
      </button>
    </p>
    <Orders />
  </>
));
themeButton(document.getElementById("theme"));
