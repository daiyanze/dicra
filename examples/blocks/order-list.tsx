/** A list to work through: search and filters over it, rows to pick, what to do with them, a menu in each row. The view is kept in the address. */
import {
  action,
  ask,
  Badge,
  Button,
  createTable,
  DataTable,
  localSource,
  Menu,
  PageHead,
  signal,
  TableFilter,
  toast,
  type Column,
  type Tone,
} from "dicranum";

interface Order {
  id: number;
  customer: string;
  state: string;
  total: number;
  day: string;
}
const STATES: Record<string, { label: string; tone?: Tone }> = {
  open: { label: "Open", tone: "warn" },
  paid: { label: "Paid", tone: "good" },
  shipped: { label: "Shipped" },
  refunded: { label: "Refunded", tone: "bad" },
};
const NAMES = [
  "Mio Jansen",
  "Omar Diaz",
  "Lena Frey",
  "Kai Endo",
  "Ines Costa",
  "Nils Berg",
  "Hana Ito",
  "Pia Lopez",
];
const TOTALS = [86, 142.5, 38, 210, 64.9, 119, 27.5, 73.2, 158, 45.6, 92];
const FIRST: Order[] = Array.from({ length: 64 }, (_, i) => ({
  id: 1048 - i,
  customer: NAMES[(i + (i >> 3) * 3) % NAMES.length],
  state: ["open", "paid", "paid", "shipped", "refunded", "paid", "shipped"][i % 7],
  total: TOTALS[i % TOTALS.length],
  day: new Date(Date.UTC(2026, 11, 24 - (i >> 1))).toISOString().slice(0, 10),
}));
/** Your server's answer goes here: action((ids, state) => send("/api/orders", { ids, state }), ...) */
const wait = () => new Promise((ok) => setTimeout(ok, 500));

export default function OrderList() {
  const rows = signal(FIRST);
  const change = action(
    async (ids: readonly number[], state: string) => {
      await wait();
      rows.value = rows.value.map((r) => (ids.includes(r.id) ? { ...r, state } : r));
    },
    {
      done: (_, ids, state) => {
        table.clearSelected();
        toast(
          `${ids.length === 1 ? `Order ${ids[0]}` : `${ids.length} orders`}: ${STATES[state].label.toLowerCase()}`,
        );
      },
      failed: (e) => {
        toast(e instanceof Error ? e.message : String(e), { tone: "bad" });
      },
    },
  );
  const refund = async (ids: readonly number[]) => {
    const what = ids.length === 1 ? `order ${ids[0]}` : `${ids.length} orders`;
    if (
      await ask({
        title: `Refund ${what}?`,
        text: "The money goes back at once. This cannot be undone.",
        yes: "Refund",
        danger: true,
      })
    )
      await change.run(ids, "refunded");
  };
  const columns: Column<Order>[] = [
    {
      key: "id",
      label: "Order",
      cell: (r) => <a href={`/orders/${r.id}`}>{r.id}</a>,
    },
    { key: "customer", label: "Customer", filter: "text" },
    {
      key: "state",
      label: "State",
      filter: "choice",
      choice: (v) => STATES[v].label,
      cell: (r) => <Badge tone={STATES[r.state].tone}>{STATES[r.state].label}</Badge>,
    },
    { key: "day", label: "Day", filter: "date" },
    { key: "total", label: "Total", align: "end", cell: (r) => `$${r.total.toFixed(2)}` },
    {
      key: "menu",
      label: "",
      sort: false,
      cell: (r) => (
        <Menu
          label={`Order ${r.id}`}
          button={
            <Button
              kind="quiet"
              size="small"
              label={`More for order ${r.id}`}
              icon={<span>⋯</span>}
            />
          }
          items={[
            { label: "Open", href: `/orders/${r.id}` },
            {
              label: "Mark as shipped",
              disabled: r.state === "shipped" || r.state === "refunded",
              run: () => void change.run([r.id], "shipped"),
            },
            "-",
            {
              label: "Refund",
              danger: true,
              disabled: r.state === "refunded",
              run: () => void refund([r.id]),
            },
          ]}
        />
      ),
    },
  ];
  // a server that holds the rows: source: remoteSource<Order>("/api/orders", load)
  const table = createTable({
    columns,
    key: (r) => r.id,
    source: localSource(() => rows.value, columns),
    sort: { key: "day", dir: "desc" },
    size: 12,
    select: { label: (r) => `Pick order ${r.id}` },
    url: true,
  });
  const picked = () => [...table.selected.value.keys()] as number[],
    none = () => !table.selected.value.size;
  return (
    <>
      <PageHead
        title="Orders"
        actions={
          <Button kind="main" href="/orders/new">
            New order
          </Button>
        }
      />
      <div class="row" style="margin-bottom:var(--ui-space-4)">
        <TableFilter table={table} column="customer" />
        <TableFilter table={table} column="state" />
        <TableFilter table={table} column="day" />
      </div>
      <DataTable
        table={table}
        label="Orders"
        filters="none"
        chips
        narrow="cards"
        tools={
          <>
            <Button
              disabled={none}
              busy={() => change.busy.value}
              onClick={() => change.run(picked(), "shipped")}
            >
              Mark as shipped
            </Button>
            <Button kind="danger" disabled={none} onClick={() => refund(picked())}>
              Refund
            </Button>
          </>
        }
      />
    </>
  );
}
