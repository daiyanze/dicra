/** Rows as CSV, and rows in groups with their sums, without a page: a server does it too. */
import { expect, test } from "bun:test";
import { csvOf } from "../src/data/csv";
import { answerGroups, groupedSource, type GroupedPage } from "../src/data/group";
import { localSource, type Page, type Source, type View } from "../src/data/view";
import type { Column } from "../src/headless/table";

interface Order {
  id: number;
  who: string | null;
  status: string;
  total: number | null;
  day: string;
}
const ROWS: Order[] = [
  { id: 1, who: 'Ada "A" Lopez', status: "paid", total: 10.5, day: "2026-11-30" },
  { id: 2, who: "Bo, Berg", status: "open", total: null, day: "2026-12-01" },
  { id: 3, who: "=1+1", status: "paid", total: -4, day: "2026-12-02" },
  { id: 4, who: null, status: "", total: 0, day: "2026-12-03" },
];
const COLS: Column<Order>[] = [
  { key: "who", label: "Customer", filter: "text" },
  { key: "status", label: "State", filter: "choice", choice: (v) => v.toUpperCase() },
  { key: "total", label: "Total", align: "end", group: "2026", cell: (r) => `$${r.total}` },
  { key: "actions", label: "", cell: () => "Archive" },
];

test("csvOf: values and not what cells look like, quoted where needed, no formulas, no columns of buttons", () => {
  expect(csvOf(ROWS, COLS).split("\r\n")).toEqual([
    'Customer,State,"2026, Total"',
    '"Ada ""A"" Lopez",PAID,10.5',
    '"Bo, Berg",OPEN,',
    "'=1+1,PAID,-4",
    ",,0",
    "",
  ]);
  expect(csvOf([], COLS)).toBe('Customer,State,"2026, Total"\r\n');
});

test("csvOf: csv on a column gives something else, or leaves it out; a number written as text is no formula", () => {
  const cols: Column<Order>[] = [
    { key: "id", label: "Id", csv: false },
    { key: "actions", label: "Link", csv: (r) => `/orders/${r.id}` },
    { key: "n", label: "N", value: () => "-5" },
    { key: "p", label: "Phone", value: () => "+49 30 1" },
  ];
  expect(csvOf(ROWS.slice(0, 1), cols)).toBe("Link,N,Phone\r\n/orders/1,-5,'+49 30 1\r\n");
});

const view = (more: Partial<View> = {}): View => ({
  sort: null,
  page: 1,
  size: Infinity,
  filter: {},
  ...more,
});
const quiet = new AbortController().signal;

test("groupedSource: groups stand where their first row would, with sums of the rows that have a value", () => {
  const source = groupedSource(localSource(ROWS, COLS), COLS, "status", {
    sums: { total: "sum", who: "max", actions: (rows) => rows.length * 2 },
  });
  const a = source(view(), quiet) as GroupedPage<Order>;
  expect(a.rows.map((r) => r.id)).toEqual([1, 3, 2, 4]);
  expect(a.groups).toEqual([
    { value: "paid", count: 2, sums: { total: 6.5, who: 'Ada "A" Lopez', actions: 4 } },
    { value: "open", count: 1, sums: { total: null, who: "Bo, Berg", actions: 2 } },
    { value: "", count: 1, sums: { total: 0, who: null, actions: 2 } },
  ]);
  expect(a.whole).toMatchObject({ count: 4, sums: { total: 6.5 } });
});

test("groupedSource: pages count the rows, the sums are of all pages, filters are those of the view", () => {
  const source = groupedSource(localSource(ROWS, COLS), COLS, (r) => r.day.slice(0, 7), {
    sums: { total: { of: "mean" } },
    order: (a, b) => (a.value < b.value ? 1 : -1),
  });
  const ask = (v: Partial<View>) => source(view(v), quiet) as GroupedPage<Order>;
  const a = ask({ size: 2, page: 2 });
  expect(a.rows.map((r) => r.id)).toEqual([4, 1]);
  expect([a.matched, a.page]).toEqual([4, 2]);
  expect(a.groups).toMatchObject([
    { value: "2026-12", count: 3, sums: { total: -2 } },
    { value: "2026-11", count: 1, sums: { total: 10.5 } },
  ]);
  expect(ask({ filter: { status: { in: ["paid"] } } }).groups).toMatchObject([
    { count: 1, sums: { total: -4 } },
    { count: 1 },
  ]);
});

test("answerGroups is what a table with groupBy takes from a server, and an answer without groups is told off", async () => {
  const p = new URLSearchParams("page=1&size=3"),
    a = answerGroups(ROWS, COLS, p, "status", { sums: { total: "sum" } });
  expect(a.rows.map((r) => r.id)).toEqual([1, 3, 2]);
  const asked: number[] = [],
    from =
      (answer: unknown): Source<Order> =>
      async (v) => {
        asked.push(v.size);
        return answer as Page<Order>;
      };
  const server = groupedSource(from(JSON.parse(JSON.stringify(a))), COLS, "status");
  expect(await server(view({ size: 3 }), quiet)).toEqual(a);
  expect(asked).toEqual([3]);
  const wrong = groupedSource(from({ rows: [], matched: 0, page: 1 }), COLS, "status");
  expect(Promise.resolve(wrong(view(), quiet))).rejects.toThrow("answerGroups");
  expect(() => groupedSource(localSource(ROWS, COLS), COLS, "state")).toThrow('no column "state"');
});
