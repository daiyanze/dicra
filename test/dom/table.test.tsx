/** createTable and <DataTable>: what they say about themselves and what they do. In happy-dom by bun test, in Chrome by test/chrome.ts. */
import { afterAll, expect, test } from "bun:test";
import { GlobalRegistrator } from "@happy-dom/global-registrator";

GlobalRegistrator.register({ url: "http://localhost/" });
const { createTable, DataTable, localSource, render, setQuery, signal, virtualRows } = await import(
  "../../src/index"
);
await import("../../src/filters");
type Column<T> = import("../../src/index").Column<T>;
type Options<T> = import("../../src/index").TableOptions<T>;
type Page = import("../../src/index").RowsPage<R>;
afterAll(async () => {
  await GlobalRegistrator.unregister();
});

interface R {
  id: number;
  name: string;
  n: number;
  kind: string;
}
const ROWS: R[] = Array.from({ length: 25 }, (_, i) => ({
  id: i,
  name: `row ${i}`,
  n: 100 - i,
  kind: i % 2 ? "odd" : "even",
}));
const COLS: Column<R>[] = [
  { key: "name", label: "Name", filter: "text" },
  { key: "n", label: "Number", align: "end", filter: "number" },
  { key: "kind", label: "Kind", filter: "choice" },
  { key: "go", label: "", sort: false, cell: (r) => <a href={`/r/${r.id}`}>Open</a> },
];
const wait = (ms = 5) => new Promise((ok) => setTimeout(ok, ms));
async function make(o: Partial<Options<R>> = {}, q = "") {
  setQuery(new URLSearchParams(q), "/list");
  const el = document.createElement("div");
  document.body.replaceChildren(el);
  let table!: ReturnType<typeof createTable<R>>;
  const stop = render(el, () => {
    table = createTable<R>({
      columns: COLS,
      key: (r) => r.id,
      source: localSource(ROWS, COLS),
      size: 10,
      pause: 0,
      ...o,
    });
    return <DataTable table={table} label="Rows" chooser />;
  });
  await wait();
  const all = <E extends HTMLElement = HTMLElement>(s: string) => [...el.querySelectorAll<E>(s)];
  return {
    el,
    stop,
    all,
    table,
    names: () => all("tbody th").map((x) => x.textContent),
    button: (text: string) =>
      all<HTMLButtonElement>("button").find(
        (x) => x.textContent === text || x.getAttribute("aria-label") === text,
      )!,
    type: (label: string, v: string) => {
      const f = all<HTMLInputElement>("input").find(
        (x) =>
          (x.getAttribute("aria-label") ??
            el.querySelector(`label[for="${x.id}"]`)?.textContent) === label,
      )!;
      f.value = v;
      f.dispatchEvent(new Event("input", { bubbles: true }));
    },
    says: () => el.querySelector(".tbl-bar [role=status]")!.textContent,
  };
}

test("a real table: the first cell heads its row, the order is said on the header, the pages below", async () => {
  const { all, names, says, button, stop } = await make({ sort: { key: "name", dir: "asc" } });
  expect(names().slice(0, 3)).toEqual(["row 0", "row 1", "row 10"]);
  expect(all("thead th").map((x) => x.getAttribute("aria-sort"))).toEqual([
    "ascending",
    "none",
    "none",
    null,
  ]);
  expect(all("tbody tr:first-child td").map((x) => x.textContent)).toEqual(["100", "even", "Open"]);
  expect(says()).toBe("1–10 of 25");
  button("Next").click();
  button("Next").click();
  expect([
    says(),
    names().length,
    button("Next").getAttribute("aria-disabled"),
    location.search,
  ]).toEqual(["21–25 of 25", 5, "true", ""]);
  button("Next").click();
  expect(says()).toBe("21–25 of 25");
  stop();
});

test("another page of text is written into the rows that are there: what is picked, marked and called by a name goes with the row", async () => {
  const { all, table, names, button, stop } = await make({
    select: { label: (r) => `Pick ${r.name}` },
    at: { key: 12 },
    size: 10,
  });
  const rows = () => all("tbody tr:has([type=checkbox])"),
    boxes = () => all("tbody [type=checkbox]") as HTMLInputElement[],
    was = rows();
  boxes()[2].click();
  const first = names()[2];
  button("Next").click();
  expect(rows()).toEqual(was);
  expect(rows().every((r, i) => r === was[i])).toBe(true);
  expect([names().length, boxes().some((b) => b.checked), was[2].dataset.selected]).toEqual([
    10,
    false,
    undefined,
  ]);
  expect(boxes().map((b) => b.getAttribute("aria-label"))).toEqual(names().map((x) => `Pick ${x}`));
  boxes()[2].click();
  expect([...table.selected.value.values()].map((r) => r.name)).toEqual([first, names()[2]]);
  // the last page is shorter
  button("Next").click();
  expect([rows().length, rows()[0] === was[0]]).toEqual([5, true]);
  button("Previous").click();
  button("Previous").click();
  expect([rows().length, names()[2], boxes()[2].checked, was[2].dataset.selected]).toEqual([
    10,
    first,
    true,
    "",
  ]);
  const here = names().indexOf("row 12");
  expect(all("[aria-current]").length).toBe(here < 0 ? 0 : 1);
  while (!names().includes("row 12")) button("Next").click();
  expect(all("[aria-current]").map((x) => x.querySelector("th")!.textContent)).toEqual(["row 12"]);
  stop();
});

test("sorting: numbers start with the most, a second press turns it, and it starts again at page 1", async () => {
  const { table, names, button, stop } = await make(
    { url: true, sort: { key: "name", dir: "asc" } },
    "tab=2&page=2",
  );
  expect(table.view.value.page).toBe(2);
  button("Number").click();
  expect([names()[0], location.search]).toEqual(["row 0", "?tab=2&order=n&dir=desc"]);
  button("Number").click();
  expect([names()[0], button("Number").dataset.state]).toEqual(["row 24", "asc"]);
  stop();
});

test("filters: typed, chosen, cleared; none match is not the same as nothing there", async () => {
  const { el, all, table, type, names, says, button, stop } = await make({ url: true });
  type("Filter Name", "row 2");
  type("Filter Number, max", "79");
  await wait();
  expect([names(), location.search]).toEqual([
    ["row 21", "row 22", "row 23", "row 24"],
    "?f.name=row+2&f.n=..79",
  ]);
  const kind = all("thead .fld-btn")[0];
  // drawn when it opens
  expect(all("[role=option]").length).toBe(0);
  kind.click();
  expect(all("[role=option]").map((x) => x.textContent)).toEqual(["even13", "odd12"]);
  all("[role=option]")[1].click();
  expect([kind.textContent, location.search]).toEqual(["odd", "?f.name=row+2&f.n=..79&f.kind=odd"]);
  expect(names()).toEqual(["row 21", "row 23"]);
  type("Filter Name", "zzz");
  await wait();
  expect([table.status.value, says(), el.querySelector(".tbl-none")!.textContent]).toEqual([
    "empty",
    "0 rows",
    "No rows match the filters. Clear filters",
  ]);
  button("Clear filters").click();
  expect([
    names().length,
    location.search,
    all<HTMLInputElement>("thead input").map((x) => x.value),
    kind.textContent,
  ]).toEqual([10, "", ["", "", "", ""], "All"]);
  stop();
});

test("the address opens the table as it was, fields filled in", async () => {
  const { all, names, stop } = await make({ url: true }, "f.name=2&f.kind=even&order=n&dir=asc");
  expect([
    names(),
    all<HTMLInputElement>("thead input")[0].value,
    all("thead .fld-btn")[0].textContent,
  ]).toEqual([["row 24", "row 22", "row 20", "row 12", "row 2"], "2", "even"]);
  stop();
});

test("picking: a row, the page, and picks that stay on another page", async () => {
  const { all, table, button, says, stop } = await make({ select: true });
  const box = (i: number) =>
    all<HTMLInputElement>("input[type=checkbox]")[i + all(".tbl-cols input").length];
  box(1).click();
  expect([box(0).checked, box(0).indeterminate, all("tr[data-selected]").length, says()]).toEqual([
    false,
    true,
    1,
    "1–10 of 25 · 1 selected",
  ]);
  box(0).click();
  button("Next").click();
  expect([table.selected.value.size, box(0).checked, all("tr[data-selected]").length]).toEqual([
    10,
    false,
    0,
  ]);
  expect([...table.selected.value.values()].map((r) => r.id)).toEqual([
    0, 1, 2, 3, 4, 5, 6, 7, 8, 9,
  ]);
  table.clearSelected();
  expect(says()).toBe("11–20 of 25");
  stop();
});

test("columns: chosen from the menu, and the last one stays", async () => {
  const { all, table, stop } = await make({
    columns: COLS.map((c) => (c.key === "kind" ? { ...c, hidden: true } : c)),
  });
  expect(all("thead tr:first-child th").map((x) => x.textContent)).toEqual(["Name", "Number", ""]);
  all<HTMLInputElement>(".tbl-cols input")[2].click();
  expect(all("tbody tr:first-child > *").length).toBe(4);
  for (const k of ["n", "kind", "go", "name"]) table.showColumn(k, false);
  expect(all("thead tr:first-child th").map((x) => x.textContent)).toEqual(["Name"]);
  stop();
});

test("a slow source: skeleton, old rows while refreshing, the late answer dropped, an error with the rows kept", async () => {
  const asked: {
    page: number;
    ok: (p: Page) => void;
    no: (e: Error) => void;
    signal: AbortSignal;
  }[] = [];
  const page = (p: number): Page => ({
    rows: ROWS.slice(p * 10 - 10, p * 10),
    matched: 25,
    page: p,
  });
  const { el, all, table, names, stop } = await make({
    source: (v, signal) =>
      new Promise<Page>((ok, no) => asked.push({ page: v.page, ok, no, signal })),
  });
  expect([
    table.status.value,
    all(".tbl-wait").length,
    el.querySelector("table")!.getAttribute("aria-busy"),
  ]).toEqual(["loading", 8, "true"]);
  asked[0].ok(page(1));
  await wait();
  expect([table.status.value, names().length, all(".tbl-wait").length]).toEqual(["ready", 10, 0]);
  table.goTo(2);
  table.goTo(3);
  expect([
    table.status.value,
    names()[0],
    asked.map((x) => x.page),
    asked[1].signal.aborted,
  ]).toEqual(["refreshing", "row 0", [1, 2, 3], true]);
  asked[2].ok(page(3));
  await wait();
  asked[1].ok(page(2));
  await wait();
  expect(names()[0]).toBe("row 20");
  table.reload();
  asked[3].no(new Error("Away."));
  await wait();
  expect([
    table.status.value,
    names().length,
    el.querySelector("[role=alert] span")!.textContent,
  ]).toEqual(["error", 5, "Could not load the rows. Away."]);
  table.retry();
  asked[4].ok(page(3));
  await wait();
  expect([table.status.value, el.querySelector("[role=alert]")]).toEqual(["ready", null]);
  table.reload();
  stop();
  expect(asked[5].signal.aborted).toBe(true);
});

test("a signal the source reads asks again, and rows that stay keep their elements", async () => {
  const list = signal(ROWS.slice(0, 3));
  const { all, table, names, stop } = await make({ source: localSource(() => list.value, COLS) });
  const second = all("tbody tr")[1];
  list.value = [ROWS[9], { ...ROWS[1], name: "new" }];
  expect([names(), all("tbody tr")[1] === second, table.matched.value]).toEqual([
    ["row 9", "new"],
    true,
    2,
  ]);
  stop();
});

test("no more than max can be picked, in a signal of the page's own that other tables share", async () => {
  const value = signal<ReadonlyMap<string | number, R>>(new Map([[24, ROWS[24]]]));
  const { all, table, says, stop } = await make({
    select: { max: 2, value, label: (r) => `Compare ${r.name}` },
  });
  const boxes = all<HTMLInputElement>("tbody input");
  expect([
    all("thead .tbl-pick input").length,
    all("thead .tbl-pick")[0].textContent,
    boxes[0].getAttribute("aria-label"),
    boxes[1].disabled,
  ]).toEqual([0, "Select row", "Compare row 0", false]);
  boxes[0].click();
  expect([[...value.value.keys()], boxes[0].disabled, boxes[1].disabled, says()]).toEqual([
    [24, 0],
    false,
    true,
    "1–10 of 25 · 2 of at most 2 selected",
  ]);
  value.value = new Map();
  expect([boxes[0].checked, boxes[1].disabled, table.selected.value.size]).toEqual([
    false,
    false,
    0,
  ]);
  stop();
});

test("a link to one row opens its page and marks it, unless the address asks for a view of its own", async () => {
  const at = { key: 13, index: 13 };
  const a = await make({ url: true, at });
  expect([
    a.table.view.value.page,
    a.all("tr[aria-current=true] th").map((x) => x.textContent),
    location.search,
  ]).toEqual([2, ["row 13"], "?page=2"]);
  a.stop();
  const b = await make({ url: true, at }, "f.kind=odd");
  expect([b.table.view.value.page, b.all("tr[aria-current]").length]).toEqual([1, 1]);
  b.stop();
});

test("what else the answer says is in table.answer; a choice column that takes one value at a time", async () => {
  type Answer = Page & { total: number };
  const cols: Column<R>[] = COLS.map((c) => (c.key === "kind" ? { ...c, one: true as const } : c)),
    local = localSource(ROWS, cols);
  let table!: import("../../src/index").Table<R, Answer>;
  setQuery(new URLSearchParams("f.kind=odd&f.kind=even"), "/list");
  const el = document.createElement("div");
  document.body.replaceChildren(el);
  const stop = render(el, () => {
    table = createTable<R, Answer>({
      columns: cols,
      key: (r) => r.id,
      url: true,
      source: async (v, signal) => ({ ...(await local(v, signal)), total: 25 }),
    });
    return (
      <>
        <p>{() => table.answer.value?.total}</p>
        <DataTable
          table={table}
          label="Rows"
          banner={() => table.answer.value && <b>Over all</b>}
        />
      </>
    );
  });
  expect([table.answer.value, el.querySelector(".tbl-banner tr")]).toEqual([null, null]);
  await wait();
  expect([
    el.querySelector("p")!.textContent,
    table.matched.value,
    table.rows.value.length,
  ]).toEqual(["25", 12, 12]);
  const over = el.querySelector(".tbl-banner td")!;
  expect([over.textContent, over.getAttribute("colspan")]).toEqual(["Over all", "4"]);
  table.showColumn("n", false);
  expect(el.querySelector(".tbl-banner td")!.getAttribute("colspan")).toBe("3");
  const option = (text: string) =>
    [...el.querySelectorAll<HTMLElement>("[role=option]")].find((x) =>
      x.textContent!.startsWith(text),
    )!;
  // the filters were drawn again with the columns
  await wait();
  el.querySelector<HTMLElement>("thead .fld-btn")!.click();
  option("even").click();
  await wait();
  expect([table.view.value.filter.kind, table.matched.value]).toEqual([{ in: ["even"] }, 13]);
  option("even").click();
  await wait();
  expect(table.matched.value).toBe(25);
  stop();
});

test("days and numbers stay on one line", async () => {
  const { all, stop } = await make({
    columns: [...COLS.slice(0, 2), { ...COLS[2], nowrap: true }],
  });
  expect(all("tbody tr:first-child > *").map((x) => x.hasAttribute("data-nowrap"))).toEqual([
    false,
    true,
    true,
  ]);
  stop();
});

test("mistakes say the fix", () => {
  const base = { columns: COLS, key: (r: R) => r.id, source: localSource(ROWS, COLS) };
  expect(() => createTable({ ...base, source: ROWS as never })).toThrow(
    "dicranum: createTable({ source }) takes a function",
  );
  expect(() => createTable({ ...base, columns: [COLS[0], COLS[0]] })).toThrow(
    'two columns with the key "name"',
  );
  expect(() => createTable({ ...base, sort: { key: "nam", dir: "asc" } })).toThrow(
    'there is no column "nam". The keys are name, n, kind, go.',
  );
  expect(() => createTable(base).setFilter("go", { text: "x" })).toThrow(
    'the column "go" has no filter',
  );
});

test("a cell drawn with live stays when its row changes, and the others follow", async () => {
  const rows = signal<R[]>(ROWS.slice(0, 3)),
    cols: Column<R>[] = [
      { key: "name", label: "Name" },
      {
        key: "note",
        label: "Note",
        sort: false,
        live: (r) => (
          <label>
            {() => r.value.name}
            <input />
          </label>
        ),
      },
    ];
  const { all, stop } = await make({ columns: cols, source: localSource(() => rows.value, cols) });
  const input = all<HTMLInputElement>("tbody input")[1];
  input.value = "typed";
  rows.value = [{ ...rows.value[1], name: "new" }, rows.value[0]];
  expect(all("tbody th").map((x) => x.textContent)).toEqual(["new", "row 0"]);
  expect(all("tbody label").map((x) => x.textContent)).toEqual(["new", "row 0"]);
  expect(all<HTMLInputElement>("tbody input")[0] === input && input.value === "typed").toBe(true);
  stop();
});

test("rows that open: what is under one is made once, stays when its row changes, and outlives the page", async () => {
  const el = document.createElement("div"),
    rows = signal(ROWS.slice(0, 5)),
    open = signal<ReadonlySet<string | number>>(new Set([1]));
  document.body.replaceChildren(el);
  let made = 0,
    table!: ReturnType<typeof createTable<R>>;
  const stop = render(el, () => {
    table = createTable<R>({
      columns: COLS,
      key: (r) => r.id,
      source: localSource(() => rows.value, COLS),
      size: 3,
      select: true,
      expand: { value: open, can: (r) => r.n !== 98, label: (r) => `More of ${r.name}` },
    });
    return (
      <DataTable
        table={table}
        label="Rows"
        detail={(r) => {
          made++;
          return (
            <p>
              {() => r.value.n}
              <input />
            </p>
          );
        }}
      />
    );
  });
  await wait();
  const button = (name: string) =>
      el.querySelector<HTMLButtonElement>(`button[aria-label="More of ${name}"]`)!,
    under = () => [...el.querySelectorAll<HTMLElement>(".tbl-detail")],
    says = () => under().map((x) => x.textContent);
  expect([
    says(),
    made,
    button("row 0").getAttribute("aria-expanded"),
    button("row 1").getAttribute("aria-expanded"),
    button("row 2"),
  ]).toEqual([["99"], 1, "false", "true", null]);
  // it stands under its row, over all the columns, and its button names it
  expect([
    under()[0].previousElementSibling!.querySelector("th")!.textContent,
    under()[0].firstElementChild!.getAttribute("colspan"),
    button("row 1").getAttribute("aria-controls"),
  ]).toEqual(["row 1", "6", under()[0].id]);
  const field = under()[0].querySelector("input")!,
    press = button("row 1");
  field.value = "typed";
  rows.value = rows.value.map((r) => (r.id === 1 ? { ...r, n: 7 } : r));
  await wait();
  expect([
    says(),
    made,
    under()[0].querySelector("input") === field,
    button("row 1") === press,
  ]).toEqual([["7"], 1, true, true]);
  table.showColumn("kind", false);
  expect([under()[0].firstElementChild!.getAttribute("colspan"), made]).toEqual(["5", 1]);
  button("row 0").click();
  expect([says(), [...open.value]]).toEqual([
    ["100", "7"],
    [1, 0],
  ]);
  // moved with its row; on another page it is away, and back with it
  table.sortBy("n", "asc");
  expect([says(), under()[0].previousElementSibling!.querySelector("th")!.textContent]).toEqual([
    ["7"],
    "row 1",
  ]);
  button("row 1").click();
  expect([says(), under().length, button("row 1").hasAttribute("aria-controls")]).toEqual([
    [],
    0,
    false,
  ]);
  stop();
});

test("another page is written into rows that open: each button and what is under a row is the new row's own", async () => {
  const { DataTable, createTable, localSource } = await import("../../src/index");
  const el = document.createElement("div"),
    rows = Array.from({ length: 6 }, (_, id) => ({ id, name: `row ${id}` })),
    cols = [{ key: "name", label: "Name" }],
    open = signal<ReadonlySet<string | number>>(new Set([0, 3]));
  document.body.replaceChildren(el);
  const stop = render(el, () => {
    const table = createTable({
      columns: cols,
      key: (r) => r.id,
      source: localSource(() => rows, cols),
      size: 3,
      expand: {
        value: open,
        can: (r) => r.id !== 1 && r.id !== 5,
        label: (r) => `More of ${r.id}`,
      },
    });
    return (
      <DataTable table={table} label="Rows" detail={(r) => <input name={`of ${r.peek().id}`} />} />
    );
  });
  await wait();
  const lines = () => [...el.querySelectorAll("tbody tr:has(> th)")],
    buttons = () => lines().map((x) => x.querySelector("button")?.getAttribute("aria-label")),
    fields = () => [...el.querySelectorAll<HTMLInputElement>(".tbl-detail input")],
    turn = (to: string) =>
      [...el.querySelectorAll("button")].find((b) => b.textContent === to)!.click();
  const was = lines();
  expect([buttons(), fields().map((f) => f.name)]).toEqual([
    ["More of 0", undefined, "More of 2"],
    ["of 0"],
  ]);
  fields()[0].value = "typed";
  turn("Next");
  expect(lines().every((x, i) => x === was[i])).toBe(true);
  expect([buttons(), fields().map((f) => [f.name, f.value])]).toEqual([
    ["More of 3", "More of 4", undefined],
    [["of 3", ""]],
  ]);
  lines()[1].querySelector("button")!.click();
  expect([...open.value]).toEqual([0, 3, 4]);
  expect(fields().map((f) => f.name)).toEqual(["of 3", "of 4"]);
  stop();
});

test("one row open at a time; not with rows of one height", async () => {
  const { all, table, stop } = await make({ expand: { one: true } });
  expect(all(".tbl-more").length).toBe(0); // nothing to draw under a row: no button
  table.expand(3, true);
  table.expand(4, true);
  expect([...table.expanded.value]).toEqual([4]);
  stop();
  const t = createTable<R>({ columns: COLS, key: (r) => r.id, source: localSource(ROWS, COLS) });
  expect(() =>
    render(document.createElement("div"), () => (
      <DataTable table={t} label="Rows" rows={virtualRows({ rowHeight: 30 })} detail={() => "x"} />
    )),
  ).toThrow("does not go with rows={virtualRows()}");
});

test("a row that changes keeps its cells, and only the text that is another is written", async () => {
  const rows = signal(ROWS);
  const cols: Column<R>[] = [
    { key: "name", label: "Name" },
    { key: "n", label: "Number", align: "end" },
    { key: "kind", label: "Kind", cell: (r) => (r.kind === "odd" ? <b>odd</b> : r.kind) },
    { key: "id", label: "Id", cell: (r) => r.id },
  ];
  const t = await make({
    columns: cols,
    source: localSource(() => rows.value, cols),
    select: true,
  });
  const row = () => t.all("tbody tr")[1],
    texts = () => [...row().children].slice(1).map((c) => c.textContent);
  const tr = row(),
    cells = [...tr.children],
    name = cells[1].firstChild;
  expect(texts()).toEqual(["row 1", "99", "odd", "1"]);
  rows.value = ROWS.map((r) => (r.id === 1 ? { ...r, n: 5, kind: "none" } : r));
  await wait();
  expect(row()).toBe(tr);
  expect([...tr.children]).toEqual(cells);
  expect(cells[1].firstChild).toBe(name);
  expect(texts()).toEqual(["row 1", "5", "none", "1"]);
  // from text to an element and back
  rows.value = ROWS;
  await wait();
  expect(cells[3].innerHTML).toBe("<b>odd</b>");
  t.table.showColumn("n", false);
  expect(texts()).toEqual(["row 1", "odd", "1"]);
  t.table.showColumn("n", true);
  expect(texts()).toEqual(["row 1", "99", "odd", "1"]);
  expect(row().children[2].getAttribute("data-align")).toBe("end");
});
