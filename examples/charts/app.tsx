/** Every chart, in two themes, light and dark. ?theme=quiet-light shows one of them. */
import { appUrl, AreaChart, BarChart, LineChart, render, Sparkline } from "dicranum";

const wave = (i: number, seed: number) =>
  0.5 + 0.3 * Math.sin(i / 9 + seed) + 0.2 * Math.sin(i * 1.7 + seed * 3);
const day = (i: number) => new Date(Date.UTC(2026, 10, 1 + i)).toISOString().slice(0, 10);
const days = Array.from({ length: 54 }, (_, i) => ({
  day: day(i),
  orders: Math.round(900 + 700 * wave(i, 1)),
  returns: i > 20 && i < 25 ? null : Math.round(90 + 200 * wave(i, 4)),
  quotes: Math.round(400 + 500 * wave(i, 2)),
  calls: Math.round(200 + 300 * wave(i, 7)),
}));
const months = Array.from({ length: 30 }, (_, i) => ({
  month: `${2024 + Math.floor((i + 6) / 12)}-${String(((i + 6) % 12) + 1).padStart(2, "0")}`,
  web: Math.round(21_000 + 900 * i + 6000 * wave(i, 2)),
  shop: Math.round(14_000 + 5000 * wave(i, 5)),
  phone: Math.round(6000 + 2000 * wave(i, 8)),
}));
const change = months.slice(-12).map((m, i) => ({
  month: m.month,
  more: Math.round(300 * wave(i, 3)),
  less: -Math.round(260 * wave(i, 6)),
}));
const countries = [
  { name: "United States", sales: 48210 },
  { name: "Germany", sales: 21903 },
  { name: "Japan", sales: 18444 },
  { name: "Bosnia and Herzegovina, both entities", sales: 9120 },
  { name: "Brazil", sales: 7015 },
  { name: "中国", sales: 420 },
];
const money = (n: number, short: boolean) =>
  `$${n.toLocaleString("en-US", short ? { notation: "compact" } : {})}`;

const Panel = ({ ui, theme }: { ui: string; theme: string }) => (
  <section class="ui-page" data-ui={ui} data-theme={theme}>
    <b>
      {ui}, {theme}
    </b>
    <LineChart
      label="Orders and returns a day"
      data={days}
      x="day"
      xName="Day"
      series={[
        { key: "orders", label: "Orders" },
        { key: "quotes", label: "Quotes" },
        { key: "calls", label: "Calls" },
        { key: "returns", label: "Returns" },
      ]}
    />
    <AreaChart
      label="Orders a day"
      data={days}
      x="day"
      series={[{ key: "orders", label: "Orders" }]}
      smooth
    />
    <AreaChart
      label="Sales by channel"
      data={months}
      x="month"
      format={money}
      stacked
      series={[
        { key: "web", label: "Web" },
        { key: "shop", label: "Shop" },
        { key: "phone", label: "Phone" },
      ]}
    />
    <BarChart
      label="Sales by channel, side by side"
      data={months.slice(-8)}
      x="month"
      format={money}
      series={[
        { key: "web", label: "Web" },
        { key: "shop", label: "Shop" },
        { key: "phone", label: "Phone" },
      ]}
    />
    <BarChart
      label="Accounts opened and closed"
      data={change}
      x="month"
      stacked
      height={180}
      series={[
        { key: "more", label: "Opened" },
        { key: "less", label: "Closed" },
      ]}
    />
    <BarChart
      label="Sales by country"
      data={countries}
      x="name"
      xName="Country"
      across
      format={money}
      series={[{ key: "sales", label: "Sales" }]}
    />
    <div>
      Users <b>1,284</b>{" "}
      <Sparkline label="Users, last 30 days" values={days.slice(-30).map((d) => d.orders)} area />{" "}
      Errors <b>12</b>{" "}
      <Sparkline
        label="Errors, last 30 days"
        values={days.slice(-30).map((d) => d.returns)}
        color={2}
      />
    </div>
    <LineChart
      label="Nothing yet"
      data={[] as typeof days}
      x="day"
      height={90}
      series={[{ key: "orders", label: "Orders" }]}
    />
  </section>
);

const only = appUrl().searchParams.get("theme");
const all = ["soft", "quiet", "ticket"].flatMap((ui) =>
  ["light", "dark"].map((theme) => ({ ui, theme })),
);
render(document.getElementById("app")!, () => (
  <>
    {all
      .filter((t) => !only || only === `${t.ui}-${t.theme}`)
      .map((t) => (
        <Panel {...t} />
      ))}
  </>
));
