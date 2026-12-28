/** Names over several columns, rows under rows, cells that are changed, choices in a tree, and the charts of two numbers. In happy-dom by bun test; what needs a layout is in test/chrome/data-parts.tsx. */
import { afterAll, expect, test } from "bun:test";
import { GlobalRegistrator } from "@happy-dom/global-registrator";

GlobalRegistrator.register({ url: "http://localhost/" });
const {
  Cascader,
  createTable,
  DataTable,
  EditCell,
  Gauge,
  Heatmap,
  localSource,
  readForm,
  render,
  ScatterChart,
  setQuery,
  signal,
  Transfer,
  Tree,
  TreeSelect,
} = await import("../../src/index");
await import("../../src/filters");
const { renderToString } = await import("../../src/server");
type Child = import("../../src/index").Child;
type Column<T> = import("../../src/index").Column<T>;
afterAll(async () => {
  await GlobalRegistrator.unregister();
});

const wait = (ms = 5) => new Promise((ok) => setTimeout(ok, ms));
async function draw(what: () => Child) {
  setQuery(new URLSearchParams(), "/list");
  const el = document.createElement("div");
  document.body.replaceChildren(el);
  const stop = render(el, what);
  await wait();
  return {
    el,
    stop,
    $: <E extends HTMLElement = HTMLElement>(s: string) => el.querySelector<E>(s)!,
    all: <E extends HTMLElement = HTMLElement>(s: string) => [...el.querySelectorAll<E>(s)],
  };
}
const press = async (key: string, more: KeyboardEventInit = {}) => {
  document.activeElement!.dispatchEvent(
    new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...more }),
  );
  await wait();
};
const key = async (...keys: string[]) => {
  for (const k of keys) await press(k);
};
const type = (el: HTMLInputElement, v: string) => {
  el.value = v;
  el.dispatchEvent(new Event("input", { bubbles: true }));
};

// ---------------------------------------------------------------- the table

interface Row {
  id: string;
  name: string;
  n: number;
  items?: Row[];
}
const ROWS: Row[] = [
  {
    id: "b",
    name: "Books",
    n: 5,
    items: [
      { id: "b1", name: "Novels", n: 2 },
      { id: "b2", name: "Atlases", n: 3, items: [{ id: "b21", name: "Seas", n: 1 }] },
    ],
  },
  { id: "a", name: "Art", n: 9 },
];
const COLS: Column<Row>[] = [
  { key: "name", label: "Name", filter: "text" },
  { key: "n", label: "Number", align: "end" },
];

test("DataTable: names over several columns span them, follow the columns that are hidden", async () => {
  let table!: ReturnType<typeof createTable<Row>>;
  const { all, $, stop } = await draw(() => {
    const cols: Column<Row>[] = [
      { key: "name", label: "Name" },
      { key: "s1", label: "Orders", group: ["2026", "Spring"], value: (r) => r.n },
      { key: "s2", label: "Returns", group: ["2026", "Spring"], value: (r) => r.n },
      { key: "a1", label: "Orders", group: ["2026", "Autumn"], value: (r) => r.n },
      { key: "o1", label: "Orders", group: "All", value: (r) => r.n },
    ];
    table = createTable({ columns: cols, key: (r) => r.id, source: localSource(ROWS, cols) });
    return <DataTable table={table} label="Goods" chooser />;
  });
  const heads = () =>
    all(".tbl-groups").map((r) =>
      [...r.children].map((c) => `${c.textContent}:${(c as HTMLTableCellElement).colSpan}`),
    );
  expect(heads()).toEqual([
    [":1", "2026:3", ":1"],
    [":1", "Spring:2", "Autumn:1", "All:1"],
  ]);
  expect($(".tbl-groups th").getAttribute("scope")).toBe("colgroup");
  table.showColumn("s2", false);
  await wait();
  expect(heads()).toEqual([
    [":1", "2026:2", ":1"],
    [":1", "Spring:1", "Autumn:1", "All:1"],
  ]);
  expect(document.body.textContent).toContain("2026, Spring, Returns"); // which Returns, in the list of columns
  stop();
});

test("DataTable: rows under rows open, are sorted among their own, and a filter opens the way to what it found", async () => {
  let table!: ReturnType<typeof createTable<Row>>;
  const { all, $, stop } = await draw(() => {
    table = createTable({
      columns: COLS,
      key: (r) => r.id,
      source: localSource(ROWS, COLS),
      pause: 0,
      tree: { children: (r) => r.items },
    });
    return <DataTable table={table} label="Goods" />;
  });
  const names = () => all("tbody .tbl-twig > div").map((x) => x.textContent);
  expect(names()).toEqual(["Books", "Art"]);
  expect(all(".tbl-twig button").length).toBe(1);
  const books = $(".tbl-twig button");
  expect(books.getAttribute("aria-label")).toBe("Rows under Books");
  books.focus();
  await key("ArrowRight");
  expect(books.getAttribute("aria-expanded")).toBe("true");
  expect(document.activeElement === books).toBe(true);
  expect(names()).toEqual(["Books", "Novels", "Atlases", "Art"]);
  expect(all("tbody tr")[1].textContent).toContain("Level 2");
  table.sortBy("n");
  await wait();
  // whichever way it runs: each row's own among themselves
  const n = names();
  expect(n.indexOf("Novels") > n.indexOf("Books")).toBe(true);
  expect(Math.abs(n.indexOf("Novels") - n.indexOf("Atlases"))).toBe(1);
  table.openBranch("b", false);
  await wait();
  expect(names().sort()).toEqual(["Art", "Books"]);
  table.setFilter("name", { text: "sea" });
  await wait(20);
  expect(names()).toEqual(["Books", "Atlases", "Seas"]);
  expect(table.matched.value).toBe(1);
  stop();
});

test("DataTable: rows under a row are asked for when it opens, again after another order, and after a failure", async () => {
  let fail = false,
    answer = () => {};
  // the first answer comes when the test lets it: how long a moment is differs from browser to browser
  let held: Promise<void> | undefined = new Promise((ok) => {
    answer = ok;
  });
  const asked: string[] = [];
  let table!: ReturnType<typeof createTable<Row>>;
  const { all, $, stop } = await draw(() => {
    table = createTable({
      columns: COLS,
      key: (r) => r.id,
      source: localSource(ROWS, COLS),
      tree: {
        has: (r) => !!r.items,
        load: async (r, view) => {
          asked.push(`${r.id} ${view.sort?.key ?? "-"}`);
          await (held ?? wait());
          if (fail) throw new Error("The line is down.");
          return r.items ?? [];
        },
      },
    });
    return <DataTable table={table} label="Goods" />;
  });
  const names = () => all("tbody .tbl-twig > div").map((x) => x.textContent);
  $(".tbl-twig button").click();
  await wait();
  expect($(".tbl-twig button").getAttribute("aria-busy")).toBe("true");
  held = undefined;
  answer();
  await wait(20);
  expect(names()).toEqual(["Books", "Novels", "Atlases", "Art"]);
  table.sortBy("n");
  await wait(20);
  expect(asked).toEqual(["b -", "b n"]);
  // closed and opened again: they are there already
  table.openBranch("b", false);
  table.openBranch("b", true);
  await wait(20);
  expect(asked.length).toBe(2);
  fail = true;
  table.openBranch("b2", true);
  await wait(20);
  expect(table.error.value?.message).toBe("The line is down.");
  fail = false;
  table.reload();
  await wait(40);
  expect(table.error.value).toBe(null);
  expect(names()).toContain("Seas");
  stop();
});

// ---------------------------------------------------------------- a cell that is changed

test("EditCell: Enter saves, Escape does not, what is wrong is said, and a failure brings back what was typed", async () => {
  const saved: string[] = [],
    value = signal("tea");
  let fail = false;
  const { $, el, stop } = await draw(() => (
    <EditCell
      label="Name"
      value={() => value.value}
      check={(v) => v === "" && "It needs a name."}
      save={async (v) => {
        saved.push(v);
        await wait();
        if (fail) throw new Error("Somebody else changed it.");
        value.value = v;
      }}
    />
  ));
  const field = () => $<HTMLInputElement>(".edit-in"),
    says = () => $(".edit-at")?.firstChild?.textContent;
  $(".edit-at").click();
  await wait();
  expect(document.activeElement === field()).toBe(true);
  field().value = "coffee";
  await key("Escape");
  expect([says(), saved.length]).toEqual(["tea", 0]);
  expect(document.activeElement === $(".edit-at")).toBe(true);
  await key("F2");
  field().value = "";
  await key("Enter");
  expect($("[role=alert]").textContent).toBe("It needs a name.");
  expect(field().getAttribute("aria-invalid")).toBe("true");
  field().value = "milk";
  await key("Enter");
  expect(says()).toBe("milk"); // before the server has answered
  await wait(20);
  expect([saved, value.value]).toEqual([["milk"], "milk"]);
  fail = true;
  await key("x"); // a letter begins a new value
  field().value = "xylo";
  await key("Enter");
  await wait(20);
  expect([field().value, $("[role=alert]").textContent]).toEqual([
    "xylo",
    "Somebody else changed it.",
  ]);
  await key("Escape");
  expect(says()).toBe("milk");
  // somebody else changed the row
  value.value = "water";
  await wait();
  expect(says()).toBe("water");
  expect(el.textContent).toContain("Edit Name");
  stop();
});

test("EditCell in a table: the arrows go to the cells beside it, a number is a number, and only its own cell is drawn again", async () => {
  const rows = signal<Row[]>(ROWS),
    saved: unknown[] = [];
  const { all, stop } = await draw(() => {
    const cols: Column<Row>[] = [
      {
        key: "name",
        label: "Name",
        live: (r) => <EditCell label="Name" value={() => r.value.name} save={() => {}} />,
      },
      {
        key: "n",
        label: "Number",
        live: (r) => (
          <EditCell
            label="Number"
            type="number"
            value={() => r.value.n}
            save={(n) => {
              saved.push(n);
              rows.value = rows.value.map((x) => (x.id === r.value.id ? { ...x, n: n ?? 0 } : x));
            }}
          />
        ),
      },
    ];
    return (
      <DataTable
        table={createTable({
          columns: cols,
          key: (r) => r.id,
          source: localSource(() => rows.value, cols),
        })}
        label="Goods"
      />
    );
  });
  const at = () => all(".edit-at").indexOf(document.activeElement as HTMLElement);
  all(".edit-at")[0].focus();
  await key("ArrowRight", "ArrowDown", "ArrowDown");
  expect(at()).toBe(3);
  await key("ArrowLeft", "ArrowUp");
  expect(at()).toBe(0);
  await key("ArrowRight", "F2");
  const field = document.activeElement as HTMLInputElement;
  expect(field.type).toBe("number");
  field.value = "12";
  await key("Enter");
  expect(saved).toEqual([12]);
  expect(at()).toBe(1);
  expect(all(".edit-at")[1].textContent).toContain("12");
  stop();
});

// ---------------------------------------------------------------- choices in a tree

const PARTS = [
  {
    id: "sales",
    label: "Sales",
    items: [
      { id: "north", label: "North" },
      { id: "south", label: "South" },
    ],
  },
  { id: "books", label: "Bookkeeping" },
];

test("Tree checks: a folder stands for all in it, and is half checked", async () => {
  const on = signal<readonly string[]>(["north"]);
  const { $, stop } = await draw(() => (
    <Tree label="Parts" items={PARTS} checks={on} open={signal<readonly string[]>(["sales"])} />
  ));
  const box = (id: string) => $(`[data-id="${id}"]`).getAttribute("aria-checked");
  expect([box("sales"), box("north"), box("south")]).toEqual(["mixed", "true", "false"]);
  $('[data-id="sales"]').focus();
  await key(" ");
  expect([...on.value].sort()).toEqual(["north", "south"]);
  expect(box("sales")).toBe("true");
  await key(" ");
  expect([on.value, box("north")]).toEqual([[], "false"]);
  stop();
});

test("TreeSelect: search, choose with the keys, and what a form gets", async () => {
  const at = signal("");
  const { $, el, all, stop } = await draw(() => (
    <form>
      <TreeSelect label="Department" name="dep" value={at} items={PARTS} />
    </form>
  ));
  const button = $(".fld-btn");
  expect(button.textContent).toBe("Choose");
  button.click();
  await wait();
  expect(button.getAttribute("aria-expanded")).toBe("true");
  const search = $<HTMLInputElement>(".branch input[type=text]");
  type(search, "sou");
  await wait();
  expect(all("[role=treeitem]").map((x) => x.getAttribute("aria-label"))).toEqual([
    "Sales",
    "South",
  ]);
  type(search, "zzz");
  await wait();
  expect($(".branch [role=status]").textContent).toBe("No matches");
  type(search, "sou");
  await wait();
  $('[data-id="south"] .tree-row').click();
  await wait();
  expect([at.value, button.textContent, button.getAttribute("aria-expanded")]).toEqual([
    "south",
    "South",
    "false",
  ]);
  expect(readForm(el.querySelector("form")!)).toEqual({ dep: "south" });
  stop();
});

test("TreeSelect many: names the highest that is whole, and Clear empties it", async () => {
  const some = signal<readonly string[]>(["north", "south"]);
  const { $, stop } = await draw(() => (
    <TreeSelect many label="Departments" value={some} items={PARTS} />
  ));
  expect($(".fld-btn").textContent).toBe("Sales");
  some.value = ["south", "books"];
  await wait();
  expect($(".fld-btn").textContent).toBe("South +1");
  $(".fld-btn").click();
  await wait();
  $(".cmb-clear").click();
  await wait();
  expect([some.value, $(".fld-btn").textContent]).toEqual([[], "Choose"]);
  stop();
});

test("Cascader: level by level with the keys, asks for a level once, and says when that fails", async () => {
  const way = signal<readonly string[]>([]);
  let asked = 0,
    fail = true;
  const { $, el, all, stop } = await draw(() => (
    <form>
      <Cascader
        label="Place"
        name="place"
        value={way}
        items={[
          { value: "it", label: "Italy", items: [{ value: "rome", label: "Rome" }] },
          { value: "xx", label: "Nowhere", disabled: true, items: [] },
          {
            value: "jp",
            label: "Japan",
            items: async () => {
              asked++;
              await wait();
              if (fail) throw new Error("no");
              return [{ value: "kyoto", label: "Kyoto" }];
            },
          },
        ]}
      />
    </form>
  ));
  const at = () => document.activeElement!.textContent;
  $(".fld-btn").focus();
  await key("ArrowDown");
  expect(at()).toBe("Italy");
  await key("ArrowRight");
  expect(at()).toBe("Rome");
  await key("Enter");
  expect([way.value, $(".fld-btn").textContent]).toEqual([["it", "rome"], "Italy / Rome"]);
  expect(document.activeElement === $(".fld-btn")).toBe(true);
  expect(readForm(el.querySelector("form")!)).toEqual({ place: "rome" });
  await key("ArrowDown", "ArrowLeft", "ArrowDown", "Enter"); // one that is disabled
  expect([at(), way.value]).toEqual(["Nowhere", ["it", "rome"]]);
  await key("j", "Enter");
  await wait(20);
  expect($(".levels").textContent).toContain("Could not load it.");
  fail = false;
  $(".levels button").click();
  await wait(20);
  expect(asked).toBe(2);
  all("[role=treeitem]").at(-1)!.click();
  await wait();
  expect([way.value, asked]).toEqual([["jp", "kyoto"], 2]);
  stop();
});

test("Transfer: marks and moves with the keys and the buttons, keeps the most, and says what it did", async () => {
  const on = signal<readonly string[]>(["c"]);
  const { $, el, all, stop } = await draw(() => (
    <form>
      <Transfer
        label="Members"
        name="who"
        value={on}
        max={3}
        items={["a", "b", "c", "d", "e"].map((v) => ({
          value: v,
          label: v.toUpperCase(),
          disabled: v === "b",
        }))}
      />
    </form>
  ));
  const list = (i: number) => [...all("[role=listbox]")[i].children].map((x) => x.textContent),
    go = (i: number) => all<HTMLButtonElement>(".transfer-go button")[i];
  expect([list(0), list(1)]).toEqual([["A", "B", "D", "E"], ["C"]]);
  expect(all("[role=option]")[0].hasAttribute("aria-disabled")).toBe(false);
  expect(go(0).disabled).toBe(true);
  all("[role=listbox]")[0].focus();
  await key(" ", "ArrowDown", " ", "ArrowDown", " ");
  expect(go(0).disabled).toBe(false);
  await key("Enter");
  expect(on.value).toEqual(["c", "a", "d"]);
  expect($(".transfer > [role=status]").textContent).toBe("2 moved to Chosen");
  expect(readForm(el.querySelector("form")!)).toEqual({ who: ["c", "a", "d"] });
  all("[role=option]")[1].click(); // E: there is no room for a fourth
  await wait();
  expect(go(0).disabled).toBe(true);
  all("[role=listbox]")[1].focus();
  await press("a", { ctrlKey: true });
  go(1).click();
  await wait();
  expect([on.value, list(0)]).toEqual([[], ["A", "B", "C", "D", "E"]]);
  stop();
});

// ---------------------------------------------------------------- charts

test("ScatterChart: a dot for each, read from left to right, drawn again with its data, and as a table", async () => {
  const data = signal<{ name: string; p: number; q: number | null; kind: string }[]>([
    { name: "Two", p: 20, q: 4, kind: "x" },
    { name: "One", p: 10, q: 8, kind: "y" },
    { name: "None", p: 15, q: null, kind: "x" },
  ]);
  const { $, all, stop } = await draw(() => (
    <ScatterChart
      label="Price and orders"
      data={() => data.value}
      x="p"
      y="q"
      xName="Price"
      yName="Orders"
      name="name"
      group="kind"
    />
  ));
  const dots = () =>
    all(".sct-dots").reduce((n, p) => n + p.getAttribute("d")!.split("M").length - 1, 0);
  expect([dots(), all(".cht-legend li").length]).toEqual([2, 2]);
  $(".cht-plot").focus();
  await wait();
  expect($(".cht-tip").textContent).toContain("One, y");
  await key("ArrowRight");
  expect($(".cht-tip").textContent).toContain("Two, x");
  data.value = [...data.value, { name: "Three", p: 30, q: 1, kind: "x" }];
  await wait();
  expect(dots()).toBe(3);
  const d = $<HTMLDetailsElement>("details");
  d.open = true;
  d.dispatchEvent(new Event("toggle"));
  await wait();
  expect(all("details tbody tr").map((r) => r.firstChild!.textContent)).toEqual([
    "One",
    "Two",
    "Three",
  ]);
  stop();
});

test("Heatmap: a cell for each pair, also one that is missing, and the keys go in four ways", async () => {
  const { $, all, stop } = await draw(() => (
    <Heatmap
      label="Orders"
      data={[
        { h: "09", d: "Mon", n: 10 },
        { h: "10", d: "Mon", n: 0 },
        { h: "09", d: "Tue", n: -5 },
      ]}
      x="h"
      y="d"
      value="n"
    />
  ));
  expect([all(".heat-cell").length, all(".heat-none").length]).toEqual([3, 1]);
  expect(all(".heat-cell").map((c) => c.style.getPropertyValue("--heat"))).toEqual([
    "100%",
    "5%",
    "56%",
  ]);
  $(".cht-plot").focus();
  const says = () => $(".cht-tip").textContent;
  await wait();
  expect(says()).toBe("Mon, 0910");
  await key("ArrowDown");
  expect(says()).toBe("Tue, 09-5");
  await key("ArrowRight");
  expect(says()).toContain("Tue, 10");
  await key("ArrowUp");
  expect(says()).toBe("Mon, 100");
  stop();
});

test("Gauge says its number and what it means; wrong data is told in words", async () => {
  const v = signal<number | null>(80);
  const { $, stop } = await draw(() => (
    <Gauge
      label="Load"
      value={() => v.value}
      bands={[
        { upTo: 70, tone: "good", label: "Calm" },
        { upTo: 100, tone: "bad", label: "Busy" },
      ]}
    />
  ));
  expect($(".gauge").getAttribute("aria-valuetext")).toBe("80, Busy");
  v.value = 30;
  await wait();
  expect($(".gauge").getAttribute("aria-valuetext")).toBe("30, Calm");
  v.value = null;
  await wait();
  expect($(".gauge").hasAttribute("aria-valuenow")).toBe(false);
  stop();
  expect(() => renderToString(() => <Gauge label="x" value={1} min={5} max={5} />)).toThrow("max");
  expect(() =>
    renderToString(() => (
      <Heatmap
        label="x"
        data={[
          { a: 1, n: 1 },
          { a: 1, n: 2 },
        ]}
        x="a"
        y="a"
        value="n"
      />
    )),
  ).toThrow("two rows stand at 1, 1");
  expect(() =>
    renderToString(() => (
      <ScatterChart label="x" data={[{ a: Number.NaN }]} x="a" y="a" xName="a" yName="b" />
    )),
  ).toThrow("must be a number");
});

test("all of them can be drawn on a server", () => {
  const html = renderToString(() => (
    <>
      <TreeSelect id="t" label="Department" items={PARTS} value={signal("north")} />
      <Cascader id="c" label="Place" items={[{ value: "it", label: "Italy" }]} />
      <Transfer id="w" label="Members" items={[{ value: "a", label: "Ada" }]} />
      <EditCell label="Name" value={() => "tea"} save={() => {}} />
      <Tree label="Parts" items={PARTS} checks={signal<readonly string[]>([])} />
      <ScatterChart label="s" data={[{ a: 1 }]} x="a" y="a" xName="a" yName="b" />
      <Heatmap label="h" data={[{ a: 1 }]} x="a" y="a" value="a" />
      <Gauge label="g" value={3} />
    </>
  ));
  for (const s of ["North", "Place", "Ada", "tea", "sct-dots", "heat-cell", 'role="meter"'])
    expect(html).toContain(s);
});
