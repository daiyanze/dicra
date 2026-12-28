/** What of the tree, the changed cells, the choices and the charts of two numbers only a browser with a layout and real keys can say. */
import { expect, test } from "bun:test";
import {
  Cascader,
  createTable,
  DataTable,
  EditCell,
  localSource,
  render,
  ScatterChart,
  signal,
  Transfer,
  TreeSelect,
  virtualRows,
  type Child,
  type Column,
} from "../../src/index";
import base from "../../src/shapes/base.css" with { type: "text" };
import branch from "../../src/shapes/branch.css" with { type: "text" };
import chart from "../../src/shapes/chart.css" with { type: "text" };
import combo from "../../src/shapes/combo.css" with { type: "text" };
import edit from "../../src/shapes/edit.css" with { type: "text" };
import field from "../../src/shapes/field.css" with { type: "text" };
import scatter from "../../src/shapes/scatter.css" with { type: "text" };
import table from "../../src/shapes/table.css" with { type: "text" };
import transfer from "../../src/shapes/transfer.css" with { type: "text" };
import tree from "../../src/shapes/tree.css" with { type: "text" };
import soft from "../../src/themes/soft.css" with { type: "text" };
import { chrome } from "./shim";

const wait = async (ms = 60) => {
  await new Promise((ok) => setTimeout(ok, ms));
  for (let i = 0; i < 2; i++) await new Promise((ok) => requestAnimationFrame(ok));
};
async function make(draw: () => Child, width = 600) {
  const style = document.createElement("style"),
    el = document.createElement("div");
  style.textContent = [
    base,
    field,
    combo,
    tree,
    branch,
    chart,
    scatter,
    table,
    edit,
    transfer,
    soft,
    "*{animation:none!important;transition:none!important}body{margin:0}",
  ].join("\n");
  el.style.cssText = `width:${width}px;--tbl-max-h:300px`;
  document.body.append(style, el);
  const stop = render(el, draw);
  await wait();
  return {
    el,
    $: <E extends HTMLElement = HTMLElement>(s: string) => el.querySelector<E>(s)!,
    all: <E extends HTMLElement = HTMLElement>(s: string) => [...el.querySelectorAll<E>(s)],
    end: () => {
      stop();
      el.remove();
      style.remove();
    },
  };
}
const CODES: Record<string, number> = {
  Escape: 27,
  Tab: 9,
  Enter: 13,
  ArrowDown: 40,
  ArrowUp: 38,
  ArrowRight: 39,
  ArrowLeft: 37,
};
const key = async (...keys: string[]) => {
  for (const k of keys) {
    for (const type of ["keyDown", "keyUp"])
      await chrome("Input.dispatchKeyEvent", {
        type,
        key: k,
        code: CODES[k] ? k : undefined,
        windowsVirtualKeyCode: CODES[k],
        text:
          type === "keyDown" ? (k === "Enter" ? "\r" : k.length === 1 ? k : undefined) : undefined,
      });
    await wait(20);
  }
};
const click = async (el: Element, modifiers = 0) => {
  const r = el.getBoundingClientRect(),
    at = { x: r.left + Math.min(r.width / 2, 60), y: r.top + r.height / 2 };
  for (const type of ["mousePressed", "mouseReleased"])
    await chrome("Input.dispatchMouseEvent", {
      type,
      ...at,
      button: "left",
      clickCount: 1,
      modifiers,
    });
  await wait(20);
};
const at = () => document.activeElement as HTMLElement;

interface Row {
  id: number;
  name: string;
  n: number | null;
  items?: Row[];
}

test("EditCell: typed over with real keys, Tab saves, the columns stay where they are", async () => {
  const rows = signal<Row[]>([
      { id: 1, name: "Green tea", n: 4 },
      { id: 2, name: "Teapot", n: 7 },
    ]),
    saved: unknown[] = [];
  const cols: Column<Row>[] = [
    {
      key: "name",
      label: "Name",
      live: (r) => (
        <EditCell label="Name" value={() => r.value.name} save={(name) => saved.push(name)} />
      ),
    },
    {
      key: "n",
      label: "Left",
      align: "end",
      live: (r) => (
        <EditCell
          type="number"
          label="Left"
          max={100}
          value={() => r.value.n}
          save={(n) => {
            saved.push(n);
            rows.value = rows.value.map((x) => (x.id === r.value.id ? { ...x, n } : x));
          }}
        />
      ),
    },
    { key: "id", label: "Id" },
  ];
  const { $, all, end } = await make(() => (
    <DataTable
      table={createTable({
        columns: cols,
        key: (r) => r.id,
        source: localSource(() => rows.value, cols),
      })}
      label="Goods"
    />
  ));
  try {
    const wide = () => all("thead th").map((x) => Math.round(x.getBoundingClientRect().width)),
      before = wide(),
      high = $("tbody tr").offsetHeight;
    all(".edit-at")[1].focus();
    // Enter presses the button and must not save the empty field at once
    await key("Enter");
    expect(at().className).toBe("edit-in");
    await key("Escape");
    await key("4", "2");
    expect((at() as HTMLInputElement).value).toBe("42");
    const now = wide();
    // a narrow column grows by what a few digits need, and no more
    expect(now[1] - before[1] < 60).toBe(true);
    expect($("tbody tr").offsetHeight - high < 6).toBe(true);
    await key("Tab");
    expect(saved).toEqual([42]);
    expect(at().className).toBe("edit-at");
    expect(all(".edit-at")[1].textContent).toContain("42");
    await key("ArrowUp", "ArrowRight");
    // what the browser itself finds wrong
    await key("9", "9", "9", "Enter");
    expect([saved.length, at().className]).toEqual([1, "edit-in"]);
    expect($(".edit [role=alert]").textContent!.length > 5).toBe(true);
    await key("Escape");
    // pressed on something else: that saves too
    await click(all(".edit-at")[0]);
    await key("x");
    await click($("thead"));
    expect(saved.length).toBe(2);
  } finally {
    end();
  }
});

test("a tree of 20,000 rows with virtualRows: opening one far down shows what is under it, with the focus where it was", async () => {
  const rows: Row[] = Array.from({ length: 10_000 }, (_, i) => ({
      id: i,
      name: `row ${i}`,
      n: i,
      items: [{ id: 10_000 + i, name: `under ${i}`, n: 0 }],
    })),
    cols: Column<Row>[] = [
      { key: "name", label: "Name" },
      { key: "n", label: "Number" },
    ];
  const { $, all, end } = await make(() => (
    <DataTable
      table={createTable({
        columns: cols,
        key: (r) => r.id,
        source: localSource(rows, cols),
        size: Infinity,
        tree: { children: (r) => r.items },
      })}
      label="Rows"
      rows={virtualRows({ rowHeight: 40 })}
    />
  ));
  try {
    const box = $(".tbl-box"),
      open = (name: string) => $(`[aria-label="Rows under ${name}"]`);
    box.scrollTop = 5000 * 40;
    await wait();
    open("row 5002").focus({ preventScroll: true });
    await key("ArrowRight");
    await wait();
    expect(at() === open("row 5002")).toBe(true);
    const names = all("tbody .tbl-twig > div").map((x) => x.textContent),
      i = names.indexOf("row 5002");
    expect(names.slice(i, i + 3)).toEqual(["row 5002", "under 5002", "row 5003"]);
    expect($("table").getAttribute("aria-rowcount")).toBe("10002");
    const deep = (n: number) => all("tbody .tbl-twig > div")[n].getBoundingClientRect().left;
    expect(deep(i + 1) > deep(i) + 8).toBe(true);
  } finally {
    end();
  }
});

test("TreeSelect and Cascader: open with the keys, close with Escape, and stay in the window when it is narrow", async () => {
  const dep = signal(""),
    way = signal<readonly string[]>([]);
  const { all, end } = await make(
    () => (
      <>
        <TreeSelect
          label="Department"
          value={dep}
          items={[{ id: "s", label: "Sales", items: [{ id: "n", label: "North" }] }]}
        />
        <Cascader
          label="Place"
          value={way}
          items={[
            {
              value: "a",
              label: "A country with a long name",
              items: [
                {
                  value: "b",
                  label: "A district with a long name",
                  items: [{ value: "c", label: "A town with a long name" }],
                },
              ],
            },
          ]}
        />
        <button type="button">After</button>
      </>
    ),
    300,
  );
  try {
    const [one, two] = all(".fld-btn"),
      panels = all(".branch");
    one.focus();
    await key("Enter");
    expect(at().tagName).toBe("INPUT");
    await key("ArrowDown", "ArrowRight", "ArrowDown", "Enter");
    expect([dep.value, panels[0].hidden, at() === one]).toEqual(["n", true, true]);
    await key("Enter", "Escape");
    expect([panels[0].hidden, at() === one]).toEqual([true, true]);
    await key("Tab");
    expect(at() === two).toBe(true);
    await key("Enter", "ArrowRight", "ArrowRight");
    const last = at().getBoundingClientRect(),
      box = panels[1].getBoundingClientRect();
    expect(at().textContent).toBe("A town with a long name");
    expect(box.left >= 0 && box.right <= innerWidth && last.right <= box.right + 1).toBe(true);
    await key("Enter");
    expect(way.value).toEqual(["a", "b", "c"]);
    // Tab out of an open one shuts it
    await key("Enter", "Tab", "Tab");
    expect(panels[1].hidden).toBe(true);
  } finally {
    end();
  }
});

test("Transfer: Shift marks all on the way, and the lists stand under each other where there is no room", async () => {
  const on = signal<readonly string[]>([]),
    items = ["a", "b", "c", "d"].map((v) => ({ value: v, label: v }));
  const { $, all, end } = await make(() => <Transfer label="Members" value={on} items={items} />);
  try {
    const [from, to] = all(".transfer-list");
    expect(from.offsetTop).toBe(to.offsetTop);
    const o = all("[role=option]");
    await click(o[0]);
    await click(o[2], 8);
    await click(all(".transfer-go button")[0]);
    expect(on.value).toEqual(["a", "b", "c"]);
    // the button rests now: the list has the focus
    expect(at() === all("[role=listbox]")[0]).toBe(true);
    $(".transfer").parentElement!.style.width = "300px";
    await wait();
    expect(to.offsetTop > from.offsetTop + from.offsetHeight).toBe(true);
  } finally {
    end();
  }
});

test("ScatterChart: as wide as its place, and the pointer finds the nearest dot", async () => {
  const { $, el, end } = await make(() => (
    <ScatterChart
      label="Price and orders"
      data={[
        { p: 0, q: 0, name: "low" },
        { p: 10, q: 10, name: "high" },
      ]}
      x="p"
      y="q"
      xName="Price"
      yName="Orders"
      name="name"
    />
  ));
  try {
    const plot = $(".cht-plot");
    for (const width of [600, 320]) {
      el.style.width = `${width}px`;
      await wait();
      const r = plot.getBoundingClientRect(),
        // from what is drawn: the box of a line of no length differs from browser to browser
        last = r.left + Number(/.*M([\d.]+)/.exec($(".sct-dots").getAttribute("d")!)![1]);
      expect(last <= r.right - 4 && last > r.right - 30).toBe(true);
      await chrome("Input.dispatchMouseEvent", {
        type: "mouseMoved",
        x: r.right - 60,
        y: r.top + 60,
      });
      await wait();
      expect($(".cht-tip").textContent).toContain("high");
      const tip = $(".cht-tip").getBoundingClientRect(),
        on = $(".sct-on").getBoundingClientRect();
      expect(tip.left >= r.left && tip.right <= r.right).toBe(true);
      expect(Math.abs(on.left + on.width / 2 - last) < 1).toBe(true);
    }
  } finally {
    end();
  }
});
