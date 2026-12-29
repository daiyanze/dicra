/** Drawing the columns of a table wider: only a browser with a layout and a real mouse can say. */
import { expect, test } from "bun:test";
import {
  columnWidths,
  createTable,
  DataTable,
  groupRows,
  localSource,
  render,
  virtualRows,
  type Column,
  type DataTableProps,
  type TableOptions,
} from "../../src/index";
import base from "../../src/shapes/base.css" with { type: "text" };
import extras from "../../src/shapes/extras.css" with { type: "text" };
import table from "../../src/shapes/table.css" with { type: "text" };
import soft from "../../src/themes/soft.css" with { type: "text" };
import { chrome } from "./shim";

const wait = async (ms = 60) => {
  await new Promise((ok) => setTimeout(ok, ms));
  for (let i = 0; i < 2; i++) await new Promise((ok) => requestAnimationFrame(ok));
};
interface Row {
  id: number;
  name: string;
  note: string;
  n: number;
}
const ROWS: Row[] = Array.from({ length: 40 }, (_, id) => ({
  id,
  name: `Name ${id}`,
  note: "A note that is longer than the others",
  n: id,
}));
const COLS: Column<Row>[] = [
  { key: "name", label: "Name", width: "12rem" },
  { key: "note", label: "Note" },
  { key: "n", label: "Number", align: "end" },
];
async function make(
  options: Partial<TableOptions<Row>> = {},
  props: Partial<DataTableProps<Row>> = {},
  keep?: string,
) {
  const style = document.createElement("style"),
    el = document.createElement("div");
  style.textContent = [
    base,
    table,
    extras,
    soft,
    "*{animation:none!important;transition:none!important}body{margin:0}",
  ].join("\n");
  el.style.cssText = "width:700px;--tbl-max-h:300px";
  document.body.append(style, el);
  const stop = render(el, () => (
    <DataTable
      table={createTable({
        columns: COLS,
        key: (r) => r.id,
        source: localSource(ROWS, COLS),
        size: 10,
        ...options,
      })}
      label="Orders"
      filters="none"
      extras={[columnWidths({ keep })]}
      {...props}
    />
  ));
  await wait();
  const grips = () => [...el.querySelectorAll<HTMLElement>(".tbl-grip")];
  return {
    el,
    grips,
    wide: () => grips().map((g) => Math.round(g.parentElement!.getBoundingClientRect().width)),
    async drag(i: number, by: number) {
      const r = grips()[i].getBoundingClientRect(),
        x = r.left + 4,
        y = r.top + r.height / 2,
        // Firefox and Safari can't be told to move the mouse out of the window
        to = (by: number) => Math.max(1, x + by);
      for (const [type, at] of [
        ["mousePressed", x],
        ["mouseMoved", to(by / 2)],
        ["mouseMoved", to(by)],
        ["mouseReleased", to(by)],
      ] as const)
        await chrome("Input.dispatchMouseEvent", { type, x: at, y, button: "left", clickCount: 1 });
      await wait(20);
    },
    end() {
      stop();
      el.remove();
      style.remove();
    },
  };
}
const near = (a: number, b: number) => Math.abs(a - b) <= 2;

test("columnWidths: the edge follows the pointer, the others stay, and the last one takes what is left", async () => {
  const t = await make(),
    [a, b, c] = t.wide();
  await t.drag(0, -80);
  let [x, y, z] = t.wide();
  expect([near(x, a - 80), near(y, b), near(z, c + 80)]).toEqual([true, true, true]);
  // it was no press on the button that sorts
  expect(t.el.querySelector("[data-state=asc],[data-state=desc]")).toBe(null);
  await t.drag(1, 300);
  [x, y, z] = t.wide();
  expect([near(x, a - 80), near(y, b + 300), near(z, c)]).toEqual([true, true, true]);
  // wider than its box: it scrolls, and no column is pressed together
  const box = t.el.querySelector(".tbl-box")!;
  expect(box.scrollWidth > box.clientWidth).toBe(true);
  await t.drag(0, -900);
  expect(t.wide()[0]).toBe(56);
  t.end();
});

test("columnWidths: the arrow keys, Enter fits, and the widths are there at the next visit", async () => {
  localStorage.removeItem("widths-test");
  const t = await make({ select: true }, {}, "widths-test"),
    [a] = t.wide(),
    grip = t.grips()[0];
  expect(grip.getAttribute("aria-label")).toBe("Width of Name");
  grip.focus();
  expect(near(Number(grip.getAttribute("aria-valuenow")), a)).toBe(true);
  const key = (key: string) =>
    grip.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
  key("ArrowRight");
  await wait(20);
  expect(near(t.wide()[0], a + 16)).toBe(true);
  key("Enter");
  await wait(20);
  // narrower than the width the column asked for: as wide as "Name 9"
  const fit = t.wide()[0];
  expect(fit < 130 && fit > 56).toBe(true);
  const th = t.el.querySelector<HTMLElement>("tbody th")!;
  expect(th.scrollWidth <= th.clientWidth).toBe(true);
  const all = t.wide();
  t.end();
  const next = await make({ select: true }, {}, "widths-test");
  expect(next.wide().every((w, i) => near(w, all[i]))).toBe(true);
  next.end();
  localStorage.setItem("widths-test", "{not json");
  const odd = await make({ select: true }, {}, "widths-test");
  expect(near(odd.wide()[0], a)).toBe(true);
  odd.end();
  localStorage.removeItem("widths-test");
});

test("columnWidths with virtualRows and with groups: the columns keep their widths, a group's name stays in view", async () => {
  const v = await make({ size: Infinity }, { rows: virtualRows({ rowHeight: 30 }) }),
    [a, b, c] = v.wide();
  await v.drag(0, -60);
  const now = v.wide();
  expect([near(now[0], a - 60), near(now[1], b), near(now[2], c + 60)]).toEqual([true, true, true]);
  v.end();
  const g = await make({ groupBy: groupRows("note", { sums: { n: "sum" } }), size: undefined });
  await g.drag(1, 400);
  const box = g.el.querySelector(".tbl-box")!;
  box.scrollLeft = 200;
  await wait(20);
  const name = g.el.querySelector(".tbl-group button")!.getBoundingClientRect().left;
  expect(name >= box.getBoundingClientRect().left).toBe(true);
  g.end();
});
