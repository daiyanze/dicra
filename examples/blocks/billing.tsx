/** The plan, how much of it is used, the card it is paid with, and the bills. */
import {
  action,
  Alert,
  ask,
  Badge,
  Button,
  Card,
  createTable,
  DataTable,
  localSource,
  PageHead,
  Progress,
  signal,
  toast,
  type Column,
} from "dicranum";

const PLANS = [
  { id: "small", name: "Small", price: 9, holds: ["100 orders a month", "1 person", "Mail"] },
  {
    id: "shop",
    name: "Shop",
    price: 29,
    holds: ["1,000 orders a month", "5 people", "Mail and chat"],
  },
  {
    id: "chain",
    name: "Chain",
    price: 99,
    holds: ["No limit on orders", "25 people", "Phone, day and night"],
  },
];
const USED = [
  { label: "Orders this month", used: 842, of: 1000 },
  { label: "People", used: 5, of: 5 },
];
interface Bill {
  id: string;
  day: string;
  total: number;
  paid: boolean;
}
const BILLS: Bill[] = Array.from({ length: 8 }, (_, i) => ({
  id: `2026-${String(12 - i).padStart(3, "0")}`,
  day: `2026-${String(12 - i).padStart(2, "0")}-01`,
  total: i > 4 ? 9 : 29,
  paid: i > 0,
}));
const columns: Column<Bill>[] = [
  { key: "day", label: "Day" },
  { key: "id", label: "Bill" },
  { key: "total", label: "Total", align: "end", cell: (b) => `$${b.total.toFixed(2)}` },
  {
    key: "paid",
    label: "State",
    cell: (b) => <Badge tone={b.paid ? "good" : "warn"}>{b.paid ? "Paid" : "Due"}</Badge>,
  },
  {
    key: "file",
    label: "",
    sort: false,
    align: "end",
    cell: (b) => (
      <a href={`/bills/${b.id}.pdf`} download aria-label={`Download bill ${b.id}`}>
        Download
      </a>
    ),
  },
];
/** Your server's answer goes here: action((plan: string) => send("/api/plan", { plan }), ...) */
const wait = () => new Promise((ok) => setTimeout(ok, 500));

export default function Billing() {
  const plan = signal("shop"),
    find = (id: string) => PLANS.find((p) => p.id === id)!;
  const move = action((_to: string) => wait(), {
    done: (_, to) => {
      plan.value = to;
      toast(`You are on ${find(to).name}`);
    },
  });
  const choose = async (to: string) => {
    const now = find(plan.value),
      then = find(to),
      up = then.price > now.price;
    if (
      await ask({
        title: `Move to ${then.name} for $${then.price} a month?`,
        text: up
          ? "It holds at once. What is left of this month is taken off the next bill."
          : `${now.name} stays until 31 December.`,
        yes: `Move to ${then.name}`,
      })
    )
      await move.run(to);
  };
  const table = createTable({
    columns,
    key: (b) => b.id,
    source: localSource(BILLS, columns),
    sort: { key: "day", dir: "desc" },
    size: 6,
  });
  return (
    <div class="stack">
      <PageHead title="Plan and bills" />
      {() => move.error.value && <Alert tone="bad">{move.error.value}</Alert>}
      <div class="cards" style="--card-min:240px">
        {PLANS.map((p) => (
          <Card
            title={p.name}
            actions={() => plan.value === p.id && <Badge tone="good">Your plan</Badge>}
          >
            <p style="margin:0">
              <b style="font-size:var(--ui-text-xl);font-weight:var(--ui-strong)">${p.price}</b> a
              month
            </p>
            <ul style="margin:var(--ui-space-3) 0 var(--ui-space-4);padding:0;list-style:none">
              {p.holds.map((h) => (
                <li>{h}</li>
              ))}
            </ul>
            {() =>
              plan.value !== p.id && (
                <Button disabled={() => move.busy.value} onClick={() => choose(p.id)}>
                  Move to {p.name}
                </Button>
              )
            }
          </Card>
        ))}
      </div>
      <div class="cards" style="--card-min:320px">
        <Card title="Used">
          <div class="stack">
            {USED.map((u) => (
              <Progress
                label={u.label}
                value={u.used / u.of}
                text={() => `${u.used.toLocaleString("en-US")} of ${u.of.toLocaleString("en-US")}`}
                tone={u.used >= u.of ? "warn" : undefined}
              />
            ))}
          </div>
        </Card>
        <Card
          title="Paid with"
          actions={
            <Button size="small" href="/billing/card">
              Change
            </Button>
          }
        >
          <p style="margin:0">Visa, ending in 4242</p>
          <p style="margin:0;color:var(--ui-muted)">Runs out in 09/2028</p>
        </Card>
      </div>
      <Card title="Bills">
        <DataTable table={table} label="Bills" narrow="cards" />
      </Card>
    </div>
  );
}
