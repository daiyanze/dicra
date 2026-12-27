/** What of the data table only a browser with a layout can say: what stays in view, where the focus is, which rows are drawn. */
import "../../src/filters";
import { expect, test } from "bun:test";
import {
  createTable,
  DataTable,
  localSource,
  render,
  virtualRows,
  type Column,
  type DataTableProps,
  type TableOptions,
} from "../../src/index";
import base from "../../src/shapes/base.css" with { type: "text" };
import field from "../../src/shapes/field.css" with { type: "text" };
import combo from "../../src/shapes/combo.css" with { type: "text" };
import date from "../../src/shapes/date.css" with { type: "text" };
import shape from "../../src/shapes/table.css" with { type: "text" };
import soft from "../../src/themes/soft.css" with { type: "text" };
import { chrome } from "./shim";

interface R {
  id: number;
  name: string;
  n: number;
}
const COLS: Column<R>[] = [
  { key: "name", label: "Name", filter: "text", width: "200px" },
  { key: "n", label: "Number", filter: "number", width: "400px", align: "end" },
  { key: "id", label: "Id", width: "400px" },
];
const rowsOf = (n: number): R[] =>
  Array.from({ length: n }, (_, i) => ({ id: i, name: `row ${i}`, n: i }));
/** So long, and then until the browser has drawn: scroll events come with a drawing, which may be late. */
const wait = async (ms = 60) => {
  await new Promise((ok) => setTimeout(ok, ms));
  for (let i = 0; i < 2; i++) await new Promise((ok) => requestAnimationFrame(ok));
};
async function make(
  n: number,
  o: Partial<TableOptions<R>> = {},
  p: Partial<DataTableProps<R>> = {},
  width = 600,
) {
  const style = document.createElement("style"),
    el = document.createElement("div");
  style.textContent = [base, field, combo, date, shape, soft].join("\n");
  el.style.cssText = `width:${width}px;--tbl-max-h:300px`;
  document.body.append(style, el);
  let table!: ReturnType<typeof createTable<R>>;
  const stop = render(el, () => {
    table = createTable<R>({
      columns: COLS,
      key: (r) => r.id,
      source: localSource(rowsOf(n), COLS),
      pause: 0,
      ...o,
    });
    return <DataTable table={table} label="Rows" chooser {...p} />;
  });
  await wait();
  const box = el.querySelector<HTMLElement>(".tbl-box")!,
    at = (s: string) => el.querySelector(s)!.getBoundingClientRect();
  return {
    el,
    box,
    at,
    table,
    end: () => {
      stop();
      el.remove();
      style.remove();
    },
  };
}
const key = async (k: string, code: number) => {
  for (const type of ["keyDown", "keyUp"])
    await chrome("Input.dispatchKeyEvent", {
      type,
      key: k,
      code: k === " " ? "Space" : k,
      windowsVirtualKeyCode: code,
      text:
        type === "keyDown" && (k === "Enter" || k === " ")
          ? k === "Enter"
            ? "\r"
            : " "
          : undefined,
    });
};

test("the header, the picks and the first column stay in view while the box scrolls both ways", async () => {
  const { box, at, end } = await make(50, { select: true });
  try {
    box.scrollTop = 400;
    box.scrollLeft = 300;
    await wait();
    const b = box.getBoundingClientRect();
    expect([
      box.scrollLeft > 150,
      at("thead").top - b.top,
      at("tbody .tbl-pick").left - b.left,
      at("tbody th").left - b.left,
      at("thead th:nth-child(2)").left - b.left,
    ]).toEqual([true, 0, 0, 36, 36]);
    const over = document.elementFromPoint(b.left + 60, b.top + 10)!;
    expect([
      !!over.closest("thead"),
      !!document.elementFromPoint(b.left + 60, b.top + 150)!.closest("tbody th"),
    ]).toEqual([true, true]);
  } finally {
    end();
  }
});

test("another page starts at the top, and the button keeps the focus when it was the last page", async () => {
  const { el, box, table, end } = await make(80, { size: 40 });
  try {
    box.scrollTop = 500;
    const next = [...el.querySelectorAll("button")].find((x) => x.textContent === "Next")!;
    next.focus();
    await key("Enter", 13);
    expect([
      table.view.value.page,
      box.scrollTop,
      next.getAttribute("aria-disabled"),
      document.activeElement === next,
    ]).toEqual([2, 0, "true", true]);
  } finally {
    end();
  }
});

test("with keys: sort from the header, type half a number without losing it, scroll the box", async () => {
  const { el, box, table, end } = await make(50);
  try {
    el.querySelector<HTMLElement>("thead button")!.focus();
    await key(" ", 32);
    expect(table.view.value.sort).toEqual({ key: "name", dir: "asc" });
    const min = el.querySelector<HTMLInputElement>("[inputmode=decimal]")!;
    min.focus();
    for (const text of ["4", ".", "5"]) {
      await chrome("Input.insertText", { text });
      await wait(20);
    }
    expect([min.value, table.matched.value, document.activeElement === min]).toEqual([
      "4.5",
      45,
      true,
    ]);
    box.focus();
    await key("End", 35);
    await wait(400);
    expect(box.scrollTop > 100).toBe(true);
  } finally {
    end();
  }
});

test("virtualRows: 100,000 rows, a screenful of elements, the right ones, and the focus kept in the table", async () => {
  const { el, box, end } = await make(
    100_000,
    { size: Infinity },
    { rows: virtualRows({ rowHeight: 30 }) },
  );
  try {
    const drawn = () => [...el.querySelectorAll<HTMLElement>("tbody tr:not([data-gap])")];
    expect([
      drawn().length < 60,
      el.querySelector("table")!.getAttribute("aria-rowcount"),
      drawn()[0].offsetHeight,
    ]).toEqual([true, "100002", 30]);
    const head = el.querySelector<HTMLElement>("thead")!.offsetHeight,
      height = box.scrollHeight;
    expect(height >= 3_000_000 + head).toBe(true);
    box.scrollTop = 50_000 * 30;
    await wait();
    const top = box.getBoundingClientRect().top + head,
      first = drawn().find((r) => r.getBoundingClientRect().top >= top)!;
    expect([
      first.querySelector("th")!.textContent,
      first.getAttribute("aria-rowindex"),
      box.scrollHeight,
    ]).toEqual(["row 50000", "50003", height]);
    box.scrollTop = box.scrollHeight;
    await wait();
    expect(drawn().at(-1)!.querySelector("th")!.textContent).toBe("row 99999");
  } finally {
    end();
  }
});

test("virtualRows: when the row with the focus is scrolled away the box has it", async () => {
  const { el, box, end } = await make(
    1000,
    { size: Infinity, select: true },
    { rows: virtualRows({ rowHeight: 30 }) },
  );
  try {
    el.querySelector<HTMLElement>("tbody input")!.focus();
    await wait(); // Safari brings what took the focus into view a moment later
    box.scrollTop = 15_000;
    await wait();
    expect(document.activeElement === box).toBe(true);
  } finally {
    end();
  }
});

test("the Columns menu opens at its button and Escape gives the focus back", async () => {
  const { el, at, end } = await make(5);
  el.scrollIntoView({ block: "center" });
  try {
    const b = el.querySelector<HTMLElement>(".tbl-tools > button")!;
    b.focus();
    await key("Enter", 13);
    // over the button where there is no room under it
    const m = at(".tbl-cols"),
      a = b.getBoundingClientRect(),
      gap = Math.max(m.top - a.bottom, a.top - m.bottom);
    expect([gap, gap >= 0 && gap < 12]).toEqual([gap, true]);
    await key("Escape", 27);
    expect([
      el.querySelector<HTMLElement>(".tbl-cols")!.hidden,
      document.activeElement === b,
    ]).toEqual([true, true]);
  } finally {
    end();
  }
});

test("a filter's list is not cut off by the box, even with one row in it", async () => {
  const columns: Column<R>[] = [
    ...COLS,
    { key: "k", label: "Kind", filter: "choice", value: (r) => (r.n % 2 ? "odd" : "even") },
  ];
  const { el, box, at, end } = await make(1, { columns, source: localSource(rowsOf(1), columns) });
  el.scrollIntoView({ block: "start" });
  try {
    box.scrollLeft = 900;
    await wait();
    el.querySelector<HTMLElement>("thead .fld-btn")!.click();
    await wait();
    const o = at("[role=option]"),
      hit = document.elementFromPoint(o.left + 20, o.top + 5);
    expect([
      !!hit?.closest("[role=option]"),
      document.activeElement === el.querySelector(".cmb input"),
    ]).toEqual([true, true]);
  } finally {
    end();
  }
});

test("the calendar in the header keeps its own looks: the table's rules stop at its own rows", async () => {
  const columns: Column<R>[] = [
    { key: "d", label: "Day", filter: "date", value: () => "2026-12-01" },
  ];
  const { el, end } = await make(
    2,
    { columns, source: localSource(rowsOf(2), columns) },
    { narrow: "cards" },
    380,
  );
  try {
    el.querySelector<HTMLElement>("thead .fld-btn")!.click();
    await wait();
    const head = el.querySelector(".date thead")!,
      td = el.querySelector(".date td")!;
    expect([
      getComputedStyle(head).position,
      getComputedStyle(td).display,
      getComputedStyle(td).paddingLeft,
      (td as HTMLElement).offsetHeight,
    ]).toEqual(["static", "table-cell", "0px", 34]);
  } finally {
    end();
  }
});

test("narrow: cards show every cell with its column's name and nothing to scroll sideways, and stay a table in roles", async () => {
  const { el, box, end } = await make(5, { select: true }, { narrow: "cards" }, 380);
  try {
    const td = el.querySelector("tbody td[data-label]")!;
    expect([
      el.querySelector("tbody th")!.getBoundingClientRect().left ===
        box.getBoundingClientRect().left,
      box.scrollWidth <= box.clientWidth,
      getComputedStyle(td, "::before").content,
      td.getAttribute("role"),
      el.querySelector("tbody th")!.getAttribute("role"),
      el.querySelector("table")!.getAttribute("role"),
    ]).toEqual([true, true, '"Number"', "cell", "rowheader", "table"]);
  } finally {
    end();
  }
});
