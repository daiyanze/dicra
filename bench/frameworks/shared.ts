/** What the pages of every framework share, so that only the framework differs: the data, and the work on it that is no framework's. */
import type { Order } from "../../examples/table/rows";

export type { Order };

// ---- rows: the keyed table of js-framework-benchmark
export interface Row {
  id: number;
  label: string;
}
const WORDS = "pretty large big small tall short long red blue green table chair house desk".split(
  " ",
);
let nextId = 1;
export const build = (n: number): Row[] =>
  Array.from({ length: n }, () => {
    const id = nextId++,
      w = (k: number) => WORDS[(id * k) % WORDS.length];
    return { id, label: `${w(1)} ${w(3)} ${w(5)}` };
  });
export const swapped = <T>(rows: readonly T[]): T[] => {
  const d = rows.slice();
  if (d.length > 998) [d[1], d[998]] = [d[998], d[1]];
  return d;
};

// ---- orders: a page with a search, sorting, pages, ticks and prices that change
export const SIZE = 200;
/** Made by data.ts. */
export const first = (globalThis as unknown as { ORDERS: Order[] }).ORDERS;
export const COLUMNS: { key: keyof Order; label: string }[] = [
  { key: "id", label: "Number" },
  { key: "customer", label: "Customer" },
  { key: "country", label: "Country" },
  { key: "status", label: "Status" },
  { key: "total", label: "Total" },
  { key: "items", label: "Items" },
  { key: "day", label: "Day" },
];
export const money = (n: number) => `$${n.toFixed(2)}`;
export type Sort = keyof Order | "";

/** The orders that match, in order. */
export function look(rows: readonly Order[], word: string, sort: Sort): readonly Order[] {
  const w = word.toLowerCase(),
    out = w ? rows.filter((r) => r.customer.toLowerCase().includes(w)) : rows;
  // they come in the order of their numbers
  if (!sort || sort === "id") return out;
  return out.slice().sort((a, b) => {
    const x = a[sort]!,
      y = b[sort]!;
    return x < y ? -1 : x > y ? 1 : a.id - b.id;
  });
}
export const cut = (rows: readonly Order[], page: number) =>
  rows.slice((page - 1) * SIZE, page * SIZE);
export const toggled = (set: ReadonlySet<number>, id: number): Set<number> => {
  const s = new Set(set);
  if (!s.delete(id)) s.add(id);
  return s;
};
/** A new price for every 20th of the first 200 orders: 10 of the rows on screen. */
export const ticked = (rows: readonly Order[]): Order[] => {
  const d = rows.slice();
  for (let i = 0; i < SIZE; i += 20) d[i] = { ...d[i], total: d[i].total + 1 };
  return d;
};
/** The whole list as if read from the server again: every object is new, every 100th has another price. run.ts calls prepare() before the clock starts. */
let answer: Order[] = [];
export const refetched = () => answer;
Object.assign(globalThis, {
  prepare() {
    answer = first.map((r) => (r.id % 100 ? { ...r } : { ...r, total: r.total + 1 }));
  },
});
