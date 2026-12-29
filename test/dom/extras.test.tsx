/** What a table can have beside the rest: groups with sums, a file, the bar of the picked rows. In happy-dom by bun test; drawing columns wider needs a layout: test/chrome/extras.tsx. */
import { afterAll, expect, test } from "bun:test";
import { GlobalRegistrator } from "@happy-dom/global-registrator";

GlobalRegistrator.register({ url: "http://localhost/" });
const {
  allRows,
  columnWidths,
  createTable,
  csvButton,
  DataTable,
  groupRows,
  hydrate,
  localSource,
  PickedBar,
  render,
  signal,
  virtualRows,
} = await import("../../src/index");
const { renderToString } = await import("../../src/server");
type Child = import("../../src/index").Child;
type Column<T> = import("../../src/index").Column<T>;
type Table<T> = import("../../src/index").Table<T>;
type TableOptions<T> = import("../../src/index").TableOptions<T>;
type View = import("../../src/index").View;
afterAll(async () => {
  await GlobalRegistrator.unregister();
});

const wait = (ms = 5) => new Promise((ok) => setTimeout(ok, ms));
async function draw(what: () => Child) {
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

interface Row {
  id: number;
  name: string;
  status: string;
  n: number;
}
const ROWS: Row[] = [
  { id: 1, name: "Ada", status: "paid", n: 1 },
  { id: 2, name: "Bo", status: "open", n: 20 },
  { id: 3, name: "Cy", status: "paid", n: 300 },
  { id: 4, name: "Di", status: "", n: 4000 },
];
const COLS: Column<Row>[] = [
  { key: "name", label: "Name" },
  {
    key: "status",
    label: "State",
    filter: "choice",
    choice: (v) => ({ paid: "Paid", open: "Open" })[v] ?? v,
  },
  { key: "n", label: "Number", align: "end" },
];
const make = (more: Partial<TableOptions<Row>> = {}) =>
  createTable<Row>({
    columns: COLS,
    key: (r) => r.id,
    source: localSource(ROWS, COLS),
    ...more,
  });
const lines = (el: Element) =>
  [...el.querySelectorAll("tbody tr")].map((r) =>
    [...r.children].map((c) => c.textContent!.trim()).join("|"),
  );

test("groupRows: each group under a row with its sums, which closes it; the sums follow the filters and the rows", async () => {
  const rows = signal(ROWS);
  let table!: Table<Row>;
  const { el, $, all, stop } = await draw(() => {
    table = make({
      source: localSource(() => rows.value, COLS),
      select: true,
      groupBy: groupRows("status", { sums: { n: "sum" }, whole: true }),
    });
    return <DataTable table={table} label="Orders" filters="none" />;
  });
  expect(lines(el)).toEqual([
    "Paid 2 rows|301",
    "|Ada|paid|1",
    "|Cy|paid|300",
    "Open 1 rows|20",
    "|Bo|open|20",
    "– 1 rows|4,000",
    "|Di||4000",
    "Total|4,321",
  ]);
  // the name goes as far as the first sum, over the checkbox too
  expect($<HTMLTableCellElement>(".tbl-group th").colSpan).toBe(3);
  const paid = $(".tbl-group button"),
    ada = all("tbody tr")[1];
  expect(paid.getAttribute("aria-expanded")).toBe("true");
  paid.click();
  await wait();
  expect(paid.getAttribute("aria-expanded")).toBe("false");
  expect(lines(el).slice(0, 2)).toEqual(["Paid 2 rows|301", "Open 1 rows|20"]);
  paid.click();
  await wait();
  // a row on screen changed, and its group's sum with it: the group's row stays
  rows.value = ROWS.map((r) => (r.id === 3 ? { ...r, n: 9 } : r));
  await wait();
  expect(lines(el)[0]).toBe("Paid 2 rows|10");
  expect($(".tbl-group button") === paid).toBe(true);
  expect(ada.isConnected).toBe(false);
  table.setFilter("status", { in: ["open"] });
  await wait();
  expect(lines(el)).toEqual(["Open 1 rows|20", "|Bo|open|20", "Total|20"]);
  table.showColumn("n", false);
  await wait();
  expect(lines(el)[0]).toBe("Open 1 rows");
  stop();
});

test("groupRows: closed groups in a signal of the page, sums of all pages, a group goes on on the next one", async () => {
  const closed = signal<ReadonlySet<string>>(new Set(["paid"]));
  let table!: Table<Row>;
  const { el, stop } = await draw(() => {
    table = make({
      size: 1,
      groupBy: groupRows("status", {
        closed,
        name: (v) => v.toUpperCase(),
        sums: { n: { of: "sum", show: (v) => `$${v}` } },
      }),
    });
    return <DataTable table={table} label="Orders" filters="none" />;
  });
  expect(lines(el)).toEqual(["PAID 2 rows|$301"]);
  table.goTo(2);
  await wait();
  expect(lines(el)).toEqual(["PAID 2 rows|$301"]);
  closed.value = new Set();
  await wait();
  expect(lines(el)).toEqual(["PAID 2 rows|$301", "Cy|paid|300"]);
  stop();
  const other = await draw(() => (
    <DataTable
      table={make({ groupBy: groupRows("status", { closed: true }) })}
      label="Orders"
      filters="none"
    />
  ));
  expect(lines(other.el)).toEqual(["Paid 2 rows", "Open 1 rows", "– 1 rows"]);
  other.$(".tbl-group button").click();
  await wait();
  expect(lines(other.el).length).toBe(5);
  other.stop();
});

test("groupRows goes with detail, and says so where it does not go", async () => {
  const { el, $, stop } = await draw(() => (
    <DataTable
      table={make({ groupBy: groupRows("status") })}
      label="Orders"
      filters="none"
      detail={(r) => <p>{() => r.value.name}!</p>}
    />
  ));
  $("tbody .tbl-more button").click();
  await wait();
  expect($(".tbl-detail").textContent).toBe("Ada!");
  expect(lines(el)[0]).toBe("Paid 2 rows");
  stop();
  expect(() =>
    render(document.createElement("div"), () => (
      <DataTable
        table={make({ groupBy: groupRows("status") })}
        label="Orders"
        filters="none"
        rows={virtualRows({ rowHeight: 30 })}
      />
    )),
  ).toThrow("does not go with rows={virtualRows()}");
  expect(() =>
    render(document.createElement("div"), () => (
      <DataTable
        table={make({ groupBy: groupRows("status"), tree: { children: () => [] } })}
        label="Orders"
        filters="none"
      />
    )),
  ).toThrow("does not go with tree");
});

test("a server writes the groups, and the page takes them over with the extras", async () => {
  const view = () => (
    <DataTable
      table={make({ groupBy: groupRows("status", { sums: { n: "sum" }, whole: true }) })}
      label="Orders"
      filters="none"
      extras={[columnWidths(), csvButton()]}
    />
  );
  const box = document.createElement("div");
  document.body.replaceChildren(box);
  box.innerHTML = renderToString(view);
  expect(lines(box)[0]).toBe("Paid 2 rows|301");
  expect(box.querySelectorAll(".tbl-grip").length).toBe(3);
  const first = box.querySelector(".tbl-group")!,
    grip = box.querySelector(".tbl-grip")!;
  const stop = hydrate(box, view);
  await wait();
  expect(first.isConnected && grip.isConnected).toBe(true);
  box.querySelector<HTMLElement>(".tbl-group button")!.click();
  await wait();
  expect(lines(box)).toEqual([
    "Paid 2 rows|301",
    "Open 1 rows|20",
    "Bo|open|20",
    "– 1 rows|4,000",
    "Di||4000",
    "Total|4,321",
  ]);
  stop();
});

test("allRows: a server is asked page after page, also when it gives fewer than it was asked for; a tree gives the rows under rows", async () => {
  const asked: [number, number][] = [];
  const table = make({
    source: async (v: View) => {
      asked.push([v.page, v.size]);
      const size = Math.min(v.size, 3),
        many = Array.from({ length: 7 }, (_, i) => ({ ...ROWS[0], id: i }));
      return {
        rows: many.slice((v.page - 1) * size, v.page * size),
        matched: 7,
        page: v.page,
      };
    },
  });
  await wait();
  asked.length = 0;
  expect((await allRows(table, { size: 5 })).map((r) => r.id)).toEqual([0, 1, 2, 3, 4, 5, 6]);
  expect(asked).toEqual([
    [1, 5],
    [2, 3],
    [3, 3],
  ]);
  const tree = make({
    size: 1,
    source: localSource(ROWS.slice(0, 2), COLS),
    sort: { key: "n", dir: "desc" },
    tree: { children: (r) => (r.id === 1 ? ROWS.slice(2) : undefined) },
  });
  expect((await allRows(tree)).map((r) => r.id)).toEqual([2, 1, 4, 3]);
});

test("csvButton: saves what passes the filters with the columns on screen, and says when it failed", async () => {
  const files: { name: string; text: Promise<string> }[] = [],
    was = [URL.createObjectURL, HTMLAnchorElement.prototype.click] as const;
  let blob!: Blob,
    down = false;
  URL.createObjectURL = (b) => {
    blob = b as Blob;
    return "blob:x";
  };
  HTMLAnchorElement.prototype.click = function () {
    // text() of a Blob drops the mark at the start
    files.push({
      name: this.download,
      text: blob.arrayBuffer().then((b) => new TextDecoder("utf-8", { ignoreBOM: true }).decode(b)),
    });
  };
  let table!: Table<Row>;
  const { $, stop } = await draw(() => {
    const local = localSource(ROWS, COLS);
    table = make({
      size: 1,
      source: async (v, s) => {
        if (down) throw new Error("away");
        return local(v, s);
      },
    });
    return (
      <DataTable
        table={table}
        label="Orders"
        filters="none"
        extras={[csvButton({ name: "orders" })]}
      />
    );
  });
  const button = $(".tbl-csv");
  table.setFilter("status", { in: ["paid"] });
  table.showColumn("status", false);
  await wait();
  button.click();
  expect(button.getAttribute("aria-busy")).toBe("true");
  await wait(20);
  expect(files.map((f) => f.name)).toEqual(["orders.csv"]);
  expect(await files[0].text).toBe("\uFEFFName,Number\r\nAda,1\r\nCy,300\r\n");
  expect(button.textContent).toBe("Export CSV");
  down = true;
  button.click();
  await wait(20);
  expect(button.textContent).toContain("Export failed");
  expect(files.length).toBe(1);
  [URL.createObjectURL, HTMLAnchorElement.prototype.click] = was;
  stop();
});

test("PickedBar: comes up with the first picked row, picks all that pass the filters, and gives the focus back to the table", async () => {
  let table!: Table<Row>;
  const { $, all, stop } = await draw(() => {
    table = make({ size: 1, select: true });
    return (
      <>
        <DataTable table={table} label="Orders" filters="none" />
        <PickedBar table={table} all>
          <button type="button">Archive</button>
        </PickedBar>
      </>
    );
  });
  expect(all(".picked-bar").length).toBe(0);
  table.setFilter("status", { in: ["paid"] });
  await wait();
  $("tbody input").click();
  await wait();
  const bar = $(".picked-bar");
  expect(bar.getAttribute("aria-label")).toBe("Selected rows");
  expect(bar.querySelector("span")!.textContent).toBe("1 selected");
  const every = bar.querySelector<HTMLButtonElement>("button")!;
  expect(every.textContent).toBe("Select all 2");
  every.click();
  await wait();
  expect([...table.selected.value.keys()]).toEqual([1, 3]);
  expect(every.hidden).toBe(true);
  expect($(".picked-bar") === bar).toBe(true);
  $(".picked-clear").focus();
  $(".picked-clear").click();
  await wait();
  expect(all(".picked-bar").length).toBe(0);
  expect(table.selected.value.size).toBe(0);
  expect(document.activeElement === $(".tbl-box")).toBe(true);
  stop();
});
