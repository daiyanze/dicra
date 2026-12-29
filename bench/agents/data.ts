/** The made-up rows of the tasks, the same ones every time, and the pretend server that some of them have. */
import { answerPage, type DataColumn, type Net } from "dicranum";

let seed = 11;
const next = (k: number) => {
  // mulberry32
  let t = (seed = (seed + 0x6d2b79f5) | 0);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) % k;
};
const pick = <T>(...list: T[]) => list[next(list.length)],
  day = (from: number, span: number) =>
    new Date(Date.UTC(2024, 0, 1 + from + next(span))).toISOString().slice(0, 10);
const many = <T>(n: number, make: (id: number) => T) =>
  Array.from({ length: n }, (_, i) => make(i + 1));
const person = () =>
  `${pick("Ada", "Bo", "Chen", "Dara", "Emil", "Fay", "Goro", "Hana", "Ines", "Jun")} ${pick("Abe", "Berg", "Costa", "Diaz", "Endo", "Frey", "Gupta", "Holm")}`;

export const customers = many(800, (id) => ({
  id,
  name: person(),
  email: `person${id}@example.com`,
  plan: pick("free", "free", "team", "business"),
  seats: 1 + next(400),
  since: day(0, 1000),
  country: pick("Japan", "Germany", "Brazil", "India"),
}));
export const events = many(5000, (id) => ({
  id,
  message: `${pick("Import", "Export", "Sign-in", "Payment", "Backup")} ${pick("finished", "started", "refused", "timed out")}`,
  service: pick("web", "mail", "billing", "search"),
  level: pick("info", "info", "warning", "error"),
  took: next(9000),
  day: day(900, 100),
}));
export const products = many(600, (id) => ({
  id,
  name: `${pick("Oak", "Steel", "Glass", "Paper", "Linen")} ${pick("lamp", "chair", "table", "shelf", "clock")} ${id}`,
  category: pick("light", "seat", "storage"),
  price: next(90000) / 100,
  state: pick("on sale", "on sale", "sold out"),
}));
export const invoices = many(700, (id) => ({
  id,
  number: `INV-${String(id).padStart(4, "0")}`,
  client: person(),
  amount: next(900000) / 100,
  due: day(800, 300),
  state: pick("paid", "sent", "late"),
  note: "",
}));
export const sensors = many(120, (id) => ({
  id,
  name: `${pick("North", "South", "East", "West")} ${pick("door", "roof", "cellar", "gate")} ${id}`,
  place: pick("Osaka", "Oslo", "Porto"),
  battery: next(101),
  day: day(900, 100),
}));
export const tickets = many(900, (id) => ({
  id,
  subject: `${pick("Cannot", "How to", "Where to", "Please")} ${pick("sign in", "pay", "export", "print", "cancel")}`,
  state: pick("open", "waiting", "closed"),
  opened: day(700, 390),
  replies: next(30),
  customer: person(),
}));

/** The numbers of one sensor, a day at a time; null: it was off. */
export const readings = (id: number) =>
  many(30, (i) => ({
    day: new Date(Date.UTC(2026, 10, i)).toISOString().slice(0, 10),
    value: i > 9 && i < 13 ? null : Math.round(200 + 50 * Math.sin((i + id) / 4)) / 10,
  }));

const columns = <R extends object>(kinds: Partial<Record<keyof R, DataColumn<R>["filter"]>>) =>
  Object.entries(kinds).map(([key, filter]) => ({ key, filter })) as DataColumn<R>[];
const LISTS: Record<string, { rows: { id: number }[]; columns: DataColumn<never>[] }> = {
  events: {
    rows: events,
    columns: columns<(typeof events)[0]>({
      id: "number",
      message: "text",
      service: "choice",
      level: "choice",
      took: "number",
      day: "date",
    }) as never,
  },
  products: {
    rows: products,
    columns: columns<(typeof products)[0]>({
      id: "number",
      name: "text",
      category: "choice",
      price: "number",
      state: "choice",
    }) as never,
  },
  invoices: {
    rows: invoices,
    columns: columns<(typeof invoices)[0]>({
      id: "number",
      number: "text",
      client: "text",
      amount: "number",
      due: "date",
      state: "choice",
    }) as never,
  },
  tickets: {
    rows: tickets,
    columns: columns<(typeof tickets)[0]>({
      id: "number",
      subject: "text",
      state: "choice",
      opened: "date",
      replies: "number",
      customer: "text",
    }) as never,
  },
};
/** GET /api/<list>, GET /api/<list>/<id>, POST /api/<list>/<id> with the fields to change, POST /api/<list>/archive with { ids }. */
export const server: Net = {
  async fetch(address, init) {
    await new Promise((ok) => setTimeout(ok, 30));
    init?.signal?.throwIfAborted();
    const url = new URL(address, "http://x"),
      [, , name, id] = url.pathname.split("/"),
      list = LISTS[name],
      body = init?.body ? JSON.parse(String(init.body)) : null;
    const no = (status: number, error: string) => Response.json({ error }, { status });
    if (!list) return no(404, `Nothing at ${url.pathname}.`);
    if (!id) return Response.json(answerPage(list.rows as never[], list.columns, url.searchParams));
    if (body && id === "archive") {
      if (!Array.isArray(body.ids)) return no(400, "ids is a list of numbers.");
      list.rows = list.rows.map((r) => (body.ids.includes(r.id) ? { ...r, state: "archived" } : r));
      return Response.json({ archived: body.ids.length });
    }
    const row = list.rows.find((r) => r.id === Number(id));
    if (!row) return no(404, `There is no ${name} ${id}.`);
    if (!body) return Response.json(row);
    if ("due" in body && !/^\d{4}-\d\d-\d\d$/.test(body.due))
      return no(400, "Due is a day, 2026-12-05.");
    const changed = { ...row, ...body, id: row.id };
    list.rows = list.rows.map((r) => (r === row ? changed : r));
    return Response.json(changed);
  },
};
