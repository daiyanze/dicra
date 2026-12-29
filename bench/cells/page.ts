/** What the pages of every framework share: the rows, the columns, and the clock. run.ts opens them. */
import { orders, type Order } from "../../examples/table/rows";
import type { TableColumn } from "../../src/frameworks/parts";

export type { Order };
export const rows = orders(2_000),
  key = (r: Order) => r.id,
  columns: TableColumn<Order>[] = [
    { key: "id", label: "Number" },
    { key: "customer", label: "Customer" },
    { key: "country", label: "Country" },
    { key: "status", label: "Status" },
    { key: "total", label: "Total", align: "end", cell: (r) => `$${r.total.toFixed(2)}` },
    { key: "items", label: "Items", align: "end" },
    { key: "day", label: "Day" },
  ];
/** text: dicranum writes every cell. tags: the page draws two with tags alone. parts: with a component that keeps a state. */
export const KINDS = ["text", "tags", "parts"] as const;
export type Kind = (typeof KINDS)[number];
/** Puts the table into el; what it gives takes it away. */
export type Mount = (el: Element, kind: Kind, size: number) => () => void;

const task = () =>
  new Promise<void>((ok) => {
    const c = new MessageChannel();
    c.port1.onmessage = () => ok();
    c.port2.postMessage(0);
  });
const middle = (v: number[]) => [...v].sort((a, b) => a - b)[v.length >> 1];

/** Every kind and size in turn, ms until the page is drawn: scripts alone, and with styles and layout. */
export async function measure(mount: Mount) {
  const { gc } = globalThis as unknown as { gc: () => void },
    { rounds } = Object.fromEntries(new URLSearchParams(location.search)),
    times: Record<string, [number, number][]> = {};
  for (let i = -2; i < Number(rounds); i++)
    for (const size of [50, 200])
      for (const kind of KINDS) {
        const el = document.createElement("div");
        document.body.append(el);
        const step = async (name: string, act: () => void, right: () => boolean) => {
          gc();
          await task();
          await task();
          const a = performance.now();
          act();
          // a framework may draw in a microtask or in a task of its own
          for (let n = 0; !right(); n++) {
            if (performance.now() - a > 5_000)
              throw new Error(`${name}, ${kind}, ${size}: the page is not right`);
            await (n < 10 ? null : task());
          }
          const b = performance.now();
          void el.offsetHeight;
          if (i >= 0)
            (times[`${name}|${size}|${kind}`] ??= []).push([b - a, performance.now() - a]);
          await task();
        };
        /** The last row has all its cells: the others were drawn before it, or with it. */
        const shows = (page: number) => () => {
          const r = rows[page * size - 1],
            tr = el.querySelector(".tbl-box tbody:last-of-type")?.lastElementChild;
          return (
            tr?.children.length === columns.length &&
            tr.children[0].textContent === String(r.id) &&
            tr.children[2].textContent === r.country &&
            tr.children[3].textContent === r.status &&
            (kind === "text" || !!tr.children[3].querySelector("b"))
          );
        };
        const next = () =>
          [...el.querySelectorAll("button")].find((b) => b.textContent === "Next")!.click();
        let stop!: () => void;
        await step("open", () => void (stop = mount(el, kind, size)), shows(1));
        await step("next page", next, shows(2));
        await step("next page", next, shows(3));
        // every cell, once: a cell that shows another row's value is worse than a slow one
        const wrong = [...el.querySelectorAll(".tbl-box tbody:last-of-type tr")].filter((tr, n) => {
          const r = rows[2 * size + n];
          return (
            tr.children[0].textContent !== String(r.id) || tr.children[3].textContent !== r.status
          );
        });
        if (wrong.length) throw new Error(`${wrong.length} rows show another row's cells`);
        stop();
        el.remove();
      }
  return Object.fromEntries(
    Object.entries(times).map(([k, v]) => [k, [0, 1].map((n) => middle(v.map((t) => t[n])))]),
  );
}
export const go = (mount: Mount) =>
  void measure(mount)
    .catch((e: unknown) => ({ error: String(e) }))
    .then((r) => fetch("/done", { method: "POST", body: JSON.stringify(r) }));
