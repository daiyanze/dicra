/** An overview: four numbers, sales day by day, what sells and what just came in. The span at the top changes all of it at once. */
import {
  Alert,
  Badge,
  BarChart,
  Button,
  Card,
  Item,
  LineChart,
  List,
  liveData,
  PageHead,
  Segmented,
  signal,
  Skeleton,
  StatCard,
  type Tone,
} from "dicranum";

interface Overview {
  sales: number;
  orders: number;
  visits: number;
  returns: number;
  /** Against the days before, as a part of 1. */
  change: { sales: number; orders: number; visits: number; returns: number };
  days: { day: string; sales: number }[];
  products: { name: string; sales: number }[];
}

/** Your server's answer goes here: the load() of your app takes the place of this one. */
async function load(url: string): Promise<Overview> {
  await new Promise((ok) => setTimeout(ok, 500));
  const n = Number(new URLSearchParams(url.split("?")[1]).get("days"));
  const days = Array.from({ length: n }, (_, i) => {
    const at = n - i,
      week = [1.1, 0.8, 0.85, 0.9, 1, 1.25, 1.3][new Date(Date.UTC(2026, 11, 24 - at)).getUTCDay()];
    return {
      day: new Date(Date.UTC(2026, 11, 24 - at)).toISOString().slice(0, 10),
      sales: Math.round((1460 - at * 4 + 120 * Math.sin(at * 2.3)) * week),
    };
  });
  const sales = days.reduce((sum, d) => sum + d.sales, 0);
  return {
    sales,
    orders: Math.round(sales / 41.6),
    visits: Math.round(sales / 1.32),
    returns: Math.round(sales / 2180),
    change:
      n === 7
        ? { sales: 0.041, orders: 0.026, visits: -0.018, returns: -0.12 }
        : { sales: 0.124, orders: 0.093, visits: 0.057, returns: 0.034 },
    days,
    products: [
      { name: "Enamel kettle", sales: 0.31 },
      { name: "Hand grinder", sales: 0.24 },
      { name: "Oat blanket", sales: 0.17 },
      { name: "Beeswax candle", sales: 0.11 },
      { name: "Linen apron", sales: 0.08 },
    ].map((p) => ({ ...p, sales: Math.round(p.sales * sales) })),
  };
}
const LATEST: { id: number; who: string; total: string; state: string; tone?: Tone }[] = [
  { id: 1048, who: "Mio Jansen", total: "$86.00", state: "Open", tone: "warn" },
  { id: 1047, who: "Omar Diaz", total: "$142.50", state: "Paid", tone: "good" },
  { id: 1046, who: "Lena Frey", total: "$38.00", state: "Paid", tone: "good" },
  { id: 1045, who: "Kai Endo", total: "$210.00", state: "Shipped" },
  { id: 1044, who: "Ines Costa", total: "$64.90", state: "Refunded", tone: "bad" },
];
const money = (n: number, short = false) =>
  n.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: short ? 1 : 0,
    notation: short ? "compact" : "standard",
  });

export default function Dashboard() {
  const span = signal("30"),
    live = liveData(load, () => `/api/overview?days=${span.value}`),
    loading = () => !live.data.value,
    busy = () => live.busy.value,
    of = <T,>(read: (o: Overview) => T, or: T) => (live.data.value ? read(live.data.value) : or),
    note = "from the days before";
  return (
    <div class="stack">
      <PageHead
        title="Overview"
        actions={
          <Segmented
            label="Days"
            hideLabel
            value={span}
            options={[
              { value: "7", label: "7 days" },
              { value: "30", label: "30 days" },
              { value: "90", label: "90 days" },
            ]}
          />
        }
      />
      {() =>
        live.error.value && (
          <Alert tone="bad" actions={<Button onClick={live.reload}>Try again</Button>}>
            {live.error.value.message}
          </Alert>
        )
      }
      <div class="cards" style="--card-min:150px">
        <StatCard
          label="Sales"
          value={() => of((o) => money(o.sales), "")}
          change={() => of((o) => o.change.sales, null)}
          note={note}
          loading={loading}
        />
        <StatCard
          label="Orders"
          value={() => of((o) => o.orders.toLocaleString("en-US"), "")}
          change={() => of((o) => o.change.orders, null)}
          note={note}
          loading={loading}
          href="/orders"
        />
        <StatCard
          label="Visits"
          value={() => of((o) => o.visits.toLocaleString("en-US"), "")}
          change={() => of((o) => o.change.visits, null)}
          note={note}
          loading={loading}
        />
        <StatCard
          label="Returns"
          value={() => of((o) => o.returns.toLocaleString("en-US"), "")}
          change={() => of((o) => o.change.returns, null)}
          good="down"
          note={note}
          loading={loading}
          href="/orders?f.status=refunded"
        />
      </div>
      <Card title="Sales a day">
        {() =>
          loading() ? (
            <Skeleton height="260px" label="Loading" />
          ) : (
            <LineChart
              label="Sales a day"
              hideLabel
              data={() => of((o) => o.days, [])}
              x="day"
              xName="Day"
              height={260}
              series={[{ key: "sales", label: "Sales" }]}
              format={money}
              busy={busy}
            />
          )
        }
      </Card>
      <div class="cards" style="--card-min:340px">
        <Card title="What sells">
          {() =>
            loading() ? (
              <Skeleton height="260px" label="Loading" />
            ) : (
              <BarChart
                label="Sales by product"
                hideLabel
                data={() => of((o) => o.products, [])}
                x="name"
                xName="Product"
                across
                height={290}
                series={[{ key: "sales", label: "Sales" }]}
                format={money}
                busy={busy}
              />
            )
          }
        </Card>
        <Card title="Latest orders" actions={<a href="/orders">All orders</a>}>
          <List label="Latest orders">
            {LATEST.map((o) => (
              <Item
                title={o.who}
                note={o.total}
                end={<Badge tone={o.tone}>{o.state}</Badge>}
                href={`/orders/${o.id}`}
              />
            ))}
          </List>
        </Card>
      </div>
    </div>
  );
}
