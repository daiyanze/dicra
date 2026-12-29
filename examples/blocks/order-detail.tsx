/** One thing and all there is to know of it: what was bought and what it comes to, who it goes to, what happened so far. */
import {
  action,
  Alert,
  ask,
  Avatar,
  Badge,
  Button,
  Card,
  CopyButton,
  Facts,
  Item,
  List,
  Menu,
  PageHead,
  signal,
  Timeline,
  toast,
  type TimelineItem,
  type Tone,
} from "dicranum";

const STATES: Record<string, { label: string; tone?: Tone }> = {
  paid: { label: "Paid", tone: "good" },
  shipped: { label: "Shipped" },
  refunded: { label: "Refunded", tone: "bad" },
};
const ORDER = {
  id: 1047,
  state: "paid",
  day: "24 December 2026",
  customer: { id: 7, name: "Omar Diaz", email: "omar@example.com", orders: 6 },
  address: ["Omar Diaz", "Calle Mayor 14, 2B", "28013 Madrid", "Spain"],
  lines: [
    { name: "Enamel kettle", kind: "Moss green, 1.2 l", count: 1, each: 64 },
    { name: "Hand grinder", kind: "Steel", count: 1, each: 48.5 },
    { name: "Beeswax candle", kind: "Set of two", count: 2, each: 11 },
  ],
  shipping: 8,
};
const PAST: TimelineItem[] = [
  { title: "Paid with Visa, ending in 4242", time: "24 Dec, 09:14" },
  { title: "Order placed", time: "24 Dec, 09:12" },
];
const money = (n: number) => n.toLocaleString("en-US", { style: "currency", currency: "USD" });
/** Your server's answer goes here: action((state: string) => send(`/api/orders/${id}`, { state }), ...) */
const wait = () => new Promise((ok) => setTimeout(ok, 500));

export default function OrderDetail() {
  const state = signal(ORDER.state),
    past = signal(PAST),
    goods = ORDER.lines.reduce((sum, l) => sum + l.count * l.each, 0),
    total = goods + ORDER.shipping;
  const change = action((_to: string) => wait(), {
    done: (_, to) => {
      state.value = to;
      past.value = [
        to === "shipped"
          ? { title: "Handed to the carrier", time: "Just now", tone: "good" }
          : { title: `${money(total)} refunded`, time: "Just now", tone: "bad" },
        ...past.value,
      ];
      toast(to === "shipped" ? "Marked as shipped" : "Refunded");
    },
  });
  const refund = async () => {
    if (
      await ask({
        title: `Refund ${money(total)}?`,
        text: `${ORDER.customer.name} gets the money back at once. This cannot be undone.`,
        yes: "Refund",
        danger: true,
      })
    )
      await change.run("refunded");
  };
  return (
    <div class="stack">
      <PageHead
        title={
          <>
            Order {ORDER.id}{" "}
            {() => <Badge tone={STATES[state.value].tone}>{STATES[state.value].label}</Badge>}
          </>
        }
        tabTitle={`Order ${ORDER.id}`}
        back={{ href: "/orders", label: "Orders" }}
        actions={
          <>
            <Menu
              label={`Order ${ORDER.id}`}
              button={<Button>More</Button>}
              items={() => [
                { label: "Print the packing slip", run: () => window.print() },
                "-",
                {
                  label: "Refund",
                  danger: true,
                  disabled: state.value === "refunded",
                  run: () => void refund(),
                },
              ]}
            />
            <Button
              kind="main"
              busy={() => change.busy.value}
              disabled={() => state.value !== "paid"}
              onClick={() => change.run("shipped")}
            >
              Mark as shipped
            </Button>
          </>
        }
      >
        Placed on {ORDER.day}
      </PageHead>
      {() => change.error.value && <Alert tone="bad">{change.error.value}</Alert>}
      <div style="display:flex;flex-wrap:wrap;align-items:start;gap:var(--ui-space-4)">
        <div class="stack" style="flex:2 1 400px;min-width:0">
          <Card title="Items">
            <List label="Items">
              {ORDER.lines.map((l) => (
                <Item
                  title={l.name}
                  note={`${l.kind}, ${l.count} × ${money(l.each)}`}
                  end={money(l.count * l.each)}
                />
              ))}
            </List>
            <Sum name="Items" of={goods} />
            <Sum name="Shipping" of={ORDER.shipping} />
            <Sum name="Total" of={total} strong />
          </Card>
          <Card title="What happened">
            <Timeline label={`Order ${ORDER.id}`} items={() => past.value} />
          </Card>
        </div>
        <div class="stack" style="flex:1 1 260px;min-width:0">
          <Card title="Customer">
            <List>
              <Item
                start={<Avatar quiet name={ORDER.customer.name} />}
                title={ORDER.customer.name}
                note={`${ORDER.customer.orders} orders`}
                href={`/customers/${ORDER.customer.id}`}
              />
            </List>
          </Card>
          <Card title="Ship to" actions={<CopyButton text={ORDER.address.join("\n")} />}>
            <address style="font-style:normal">
              {ORDER.address.map((l) => (
                <div>{l}</div>
              ))}
            </address>
          </Card>
          <Card title="Contact">
            <Facts
              items={[
                ["Email", <a href={`mailto:${ORDER.customer.email}`}>{ORDER.customer.email}</a>],
                ["Language", "Spanish"],
              ]}
            />
          </Card>
        </div>
      </div>
    </div>
  );
}
const Sum = ({ name, of, strong }: { name: string; of: number; strong?: boolean }) => (
  <div
    style={`display:flex;justify-content:space-between;padding-top:var(--ui-space-2);font-variant-numeric:tabular-nums;${strong ? "font-weight:var(--ui-strong)" : "color:var(--ui-muted)"}`}
  >
    <span>{name}</span>
    <span>{money(of)}</span>
  </div>
);
