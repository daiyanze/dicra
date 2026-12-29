/**
 * A server that is not there: it answers fetch() from 100,000 made-up orders in memory, with the code a real one would run in a Worker.
 * ?wait=400 in the first address makes every answer take that long, ?n=1000 makes fewer orders.
 */
import { addDays, answerPage, appUrl, type Net } from "dicranum";
import { orders } from "../table/rows";
import { FIELDS, FIRST, type Order, type Overview, type ShopSettings } from "./data";

const q = appUrl().searchParams,
  wait = Number(q.get("wait") ?? 0);
const moved = new Map(
  Array.from({ length: 1000 }, (_, i) => [addDays("2024-01-01", i), addDays(FIRST, i)]),
);
let rows: readonly Order[] = orders(Number(q.get("n") ?? 100_000)).map((r) => ({
  ...r,
  day: moved.get(r.day)!,
}));
let shop: ShopSettings = {
  name: "Corner shop",
  email: "hello@example.com",
  currency: "usd",
  tax: 10,
  note: "",
  open: true,
  weekly: false,
};

function overview(from: string, to: string): Overview {
  const span = Math.round((Date.parse(to) - Date.parse(from)) / 864e5) + 1,
    before = addDays(from, -span);
  const sum = { revenue: 0, orders: 0, refunded: 0 },
    old = { ...sum };
  const days = new Map(
      Array.from({ length: span }, (_, i) => [addDays(from, i), { revenue: 0, orders: 0 }]),
    ),
    months = new Map<string, Overview["months"][number]>(),
    countries = new Map<string, number>();
  for (const r of rows) {
    if (r.day < before || r.day > to) continue;
    const into = r.day < from ? old : sum;
    into.orders++;
    if (r.status === "refunded") into.refunded++;
    else into.revenue += r.total;
    if (into === old) continue;
    const d = days.get(r.day)!,
      month = r.day.slice(0, 7),
      m = months.get(month) ?? { month, paid: 0, shipped: 0, open: 0, refunded: 0 };
    d.orders++;
    m[r.status as "paid"]++;
    months.set(month, m);
    if (r.status !== "refunded") {
      d.revenue += r.total;
      countries.set(r.country, (countries.get(r.country) ?? 0) + r.total);
    }
  }
  const part = (now: number, was: number) => (was ? now / was - 1 : null),
    average = (x: typeof sum) => x.revenue / Math.max(1, x.orders - x.refunded);
  return {
    ...sum,
    average: average(sum),
    change: {
      revenue: part(sum.revenue, old.revenue),
      orders: part(sum.orders, old.orders),
      average: part(average(sum), average(old)),
      refunded: part(sum.refunded, old.refunded),
    },
    days: [...days].map(([day, d]) => ({ day, ...d })),
    months: [...months.values()].sort((a, b) => (a.month < b.month ? -1 : 1)),
    countries: [...countries]
      .map(([country, revenue]) => ({ country, revenue }))
      .sort((a, b) => b.revenue - a.revenue),
  };
}

function answer(url: URL, body: Record<string, unknown> | null): [number, unknown] {
  const p = url.searchParams,
    [, , what, id] = url.pathname.split("/").map(decodeURIComponent);
  if (what === "overview") return [200, overview(p.get("from")!, p.get("to")!)];
  if (what === "orders" && !id && body) {
    const ids = new Set(body.ids as number[]);
    rows = rows.map((r) => (ids.has(r.id) ? { ...r, status: String(body.status) } : r));
    return [200, { changed: ids.size }];
  }
  if (what === "orders" && !id) return [200, answerPage(rows, FIELDS, p)];
  if (what === "orders") {
    const r = rows.find((x) => x.id === Number(id));
    return r ? [200, r] : [404, { error: `There is no order ${id}.` }];
  }
  if (what === "customers") return [200, rows.filter((r) => r.customer === id)];
  if (what === "shop" && body)
    return body.name === "Taken"
      ? [409, { error: "Another shop has that name." }]
      : [200, (shop = { ...(body as unknown as ShopSettings), tax: Number(body.tax) })];
  if (what === "shop") return [200, shop];
  return [404, { error: `Nothing at ${url.pathname}.` }];
}

export const server: Net = {
  async fetch(url, init) {
    if (wait) await new Promise((ok) => setTimeout(ok, wait));
    init?.signal?.throwIfAborted();
    const [status, body] = answer(
      new URL(url, "http://shop"),
      init?.body ? (JSON.parse(String(init.body)) as Record<string, unknown>) : null,
    );
    return Response.json(body, { status });
  },
};
