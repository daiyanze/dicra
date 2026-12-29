/** The rules of a data table that need no page: the view in the address, filters, sorting and paging, and the server's answer. */
import { expect, test } from "bun:test";
import {
  answerPage,
  localSource,
  pageOf,
  passes,
  remoteSource,
  viewFromUrl,
  viewToUrl,
  type DataColumn,
  type Page,
  type View,
} from "../src/data/view";

interface R {
  name: string;
  users: number | null;
  day: string | null;
  kind: string;
}
const rows: R[] = [
  { name: "Alpha PDF", users: 500, day: "2026-12-01", kind: "a" },
  { name: "beta", users: null, day: "2025-06-30", kind: "b" },
  { name: "Gamma pdf tool", users: 20, day: null, kind: "a" },
  { name: "Delta", users: 9000, day: "2026-11-15", kind: "b" },
];
const cols: DataColumn<R>[] = [
  { key: "name", filter: "text" },
  { key: "users", filter: "number" },
  { key: "day", filter: "date" },
  { key: "kind", filter: "choice", value: (r) => r.kind },
  { key: "note", sort: false },
];
const never = new AbortController().signal;
const view = (o: Partial<View> = {}): View => ({
  sort: { key: "users", dir: "desc" },
  page: 1,
  size: 25,
  filter: {},
  ...o,
});
const get = (o?: Partial<View>, of = localSource(rows, cols)) => of(view(o), never) as Page<R>;
const params = (s: string) => new URLSearchParams(s);

test("filters: words, a range with either end open, a day given in part, one of several choices", () => {
  expect(passes("text", { text: " PDF " })("alpha pdf")).toBe(true);
  expect(passes("number", { min: 100 })(99)).toBe(false);
  expect(passes("number", { max: 100 })(99)).toBe(true);
  expect(passes("number", { min: 0 })(null)).toBe(false);
  expect(passes("date", { from: "2026-11", to: "2026-11" })("2026-11-30")).toBe(true);
  expect(passes("date", { to: "2025" })("2026-01-01")).toBe(false);
  expect(passes("choice", { in: ["a", "c"] })("a")).toBe(true);
  expect(passes("choice", { in: ["a", "c"] })("b")).toBe(false);
  expect(passes("choice", { in: [] })("b")).toBe(true);
});

test("rows at hand: filtered, sorted with blanks last both ways, paged", () => {
  const names = (p: Page<R>) => p.rows.map((r) => r.name);
  expect(names(get())).toEqual(["Delta", "Alpha PDF", "Gamma pdf tool", "beta"]);
  expect(names(get({ sort: { key: "users", dir: "asc" } }))).toEqual([
    "Gamma pdf tool",
    "Alpha PDF",
    "Delta",
    "beta",
  ]);
  expect(names(get({ sort: { key: "name", dir: "asc" } }))).toEqual([
    "Alpha PDF",
    "beta",
    "Delta",
    "Gamma pdf tool",
  ]);
  expect(names(get({ sort: null }))).toEqual(rows.map((r) => r.name));
  const f = get({ filter: { name: { text: "pdf" }, users: { min: 100 } } });
  expect([f.matched, names(f)]).toEqual([1, ["Alpha PDF"]]);
  const p = get({ page: 6, size: 3 });
  expect([p.page, p.rows.length, p.matched]).toEqual([2, 1, 4]);
  expect(p.choices).toEqual({
    kind: [
      ["a", 2],
      ["b", 2],
    ],
  });
  expect(get({ size: Infinity }).rows.length).toBe(4);
});

test("rows alike keep their order both ways, and a new array is read again", () => {
  let list: R[] = [3, 1, 2].map((users) => ({ ...rows[0], name: `n${users}`, users: 5 }));
  const src = localSource(() => list, cols);
  for (const dir of ["asc", "desc"] as const)
    expect(get({ sort: { key: "users", dir } }, src).rows.map((r) => r.name)).toEqual([
      "n3",
      "n1",
      "n2",
    ]);
  list = [rows[1]];
  expect(get({}, src).matched).toBe(1);
});

test("rows under rows: each one's own are sorted, a match keeps what is under it, and the way to a match is told", () => {
  interface T {
    name: string;
    n: number | null;
    items?: T[];
  }
  const tree: T[] = [
    {
      name: "a",
      n: 1,
      items: [
        { name: "a1", n: null },
        { name: "a2", n: 2 },
        { name: "a3", n: 9 },
      ],
    },
    { name: "b", n: 3, items: [{ name: "b1", n: 1, items: [{ name: "deep", n: 1 }] }] },
  ];
  const src = localSource(tree, [
    { key: "name", filter: "text" },
    { key: "n", filter: "number" },
  ] as DataColumn<T>[]).under!((r) => r.items);
  const ask = (o: Partial<View>) => src(view({ sort: null, ...o }), never) as Page<T>,
    n = (l: readonly T[]) => l.map((r) => r.name).join(" ");
  const down = ask({ sort: { key: "n", dir: "desc" } });
  expect([n(down.rows), n(down.under!(tree[0]))]).toEqual(["b a", "a3 a2 a1"]);
  const deep = ask({ filter: { name: { text: "deep" } } });
  expect([n(deep.rows), n(deep.under!(tree[1])), n(deep.found!), deep.matched]).toEqual([
    "b",
    "b1",
    "b1 b",
    1,
  ]);
  const whole = ask({ filter: { name: { text: "b" } } });
  expect([n(whole.rows), n(whole.under!(tree[1])), whole.found]).toEqual(["b", "b1", []]);
  // rows of the first level fill the pages
  const p = ask({ size: 1, page: 2 });
  expect([n(p.rows), p.matched]).toEqual(["b", 2]);
});

test("the view in the address: defaults left out, what is not a column ignored, pages from 1", () => {
  const d = { sort: { key: "users", dir: "desc" as const }, size: 25 };
  const v = viewFromUrl(
    params(
      "order=day&dir=asc&page=3&f.name=pdf&f.nope=1&f.users=10..&f.day=..2026-12&f.kind=a&f.kind=b",
    ),
    cols,
    d,
  );
  expect(v).toEqual({
    sort: { key: "day", dir: "asc" },
    page: 3,
    size: 25,
    filter: {
      name: { text: "pdf" },
      users: { min: 10 },
      day: { to: "2026-12" },
      kind: { in: ["a", "b"] },
    },
  });
  expect(viewFromUrl(viewToUrl(v, params(""), d), cols, d)).toEqual(v);
  expect(viewToUrl(v, params("b=new&page=9&f.x=1"), d).toString()).toBe(
    "b=new&order=day&dir=asc&page=3&f.name=pdf&f.users=10..&f.day=..2026-12&f.kind=a&f.kind=b",
  );
  expect(viewToUrl(view(), params("b=new&f.x=1"), d).toString()).toBe("b=new");
  expect(
    viewFromUrl(params("order=note&page=-4&size=0&f.users=x..y&f.day=soon.."), cols, d),
  ).toEqual(view());
  expect(viewFromUrl(params("size=99999"), cols, d).size).toBe(200);
});

test("two tables in one address keep apart", () => {
  const p = viewToUrl(view({ page: 2 }), viewToUrl(view({ page: 5 }), params("")), { prefix: "b" });
  expect([viewFromUrl(p, cols).page, viewFromUrl(p, cols, { prefix: "b" }).page]).toEqual([5, 2]);
});

test("remoteSource and answerPage give what localSource gives", async () => {
  let asked = "";
  const load = async <T>(url: string) => {
    asked = url;
    return JSON.parse(
      JSON.stringify(answerPage(rows, cols, new URL(url, "http://x").searchParams)),
    ) as T;
  };
  for (const v of [
    view({ page: 2, size: 3 }),
    view({ sort: null, size: 1, filter: { kind: { in: ["a", "b"] }, users: { max: 600 } } }),
  ])
    expect(await remoteSource<R>("/api/r?team=1", load)(v, never)).toEqual(
      localSource(rows, cols)(v, never) as Page<R>,
    );
  expect(asked).toBe("/api/r?team=1&page=1&size=1&f.kind=a&f.kind=b&f.users=..600");
});

test("a wrong answer and a wrong argument say what to do", async () => {
  const wrong = Promise.resolve(remoteSource("/api/r", async <T>() => [1, 2] as T)(view(), never));
  await expect(wrong).rejects.toThrow(
    'dicranum: remoteSource("/api/r") needs { rows: [...], matched: 123, page: 1 }',
  );
  expect(() => localSource("/api/r" as never, cols)).toThrow(
    "dicranum: localSource(rows, columns) takes an array",
  );
});

test("pageOf: which rows a page holds", () => {
  expect(pageOf(101, 3, 50)).toEqual({ page: 3, pages: 3, from: 100, to: 101 });
  expect(pageOf(0, 7, 50)).toEqual({ page: 1, pages: 1, from: 0, to: 0 });
});
