/** An order dragged with the pointer and a finger, a line between two parts, a pie pointed at. */
import { expect, test } from "bun:test";
import { PieChart, render, signal, SortList, Split, type Child } from "../../src/index";
import base from "../../src/shapes/base.css" with { type: "text" };
import chart from "../../src/shapes/chart.css" with { type: "text" };
import pie from "../../src/shapes/pie.css" with { type: "text" };
import sort from "../../src/shapes/sort.css" with { type: "text" };
import soft from "../../src/themes/soft.css" with { type: "text" };
import { chrome } from "./shim";

const wait = (ms = 60) => new Promise((ok) => setTimeout(ok, ms));
async function make(draw: () => Child) {
  const style = document.createElement("style"),
    el = document.createElement("div");
  style.textContent = [
    base,
    chart,
    pie,
    sort,
    soft,
    "*{animation:none!important}body{margin:0}",
  ].join("\n");
  document.body.append(style, el);
  const stop = render(el, draw);
  await wait();
  return {
    $: <E extends HTMLElement = HTMLElement>(s: string) => el.querySelector<E>(s)!,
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
const mouse = (type: string, x: number, y: number, button = "left", held = false) =>
  chrome("Input.dispatchMouseEvent", {
    type,
    x,
    y,
    button: type === "mouseMoved" && !held ? "none" : button,
    buttons: held ? 1 : 0,
    clickCount: type === "mouseMoved" ? 0 : 1,
  });
const middle = (el: Element) => {
  const r = el.getBoundingClientRect();
  return [r.left + r.width / 2, r.top + r.height / 2] as const;
};
const click = async (el: Element) => {
  await mouse("mousePressed", ...middle(el));
  await mouse("mouseReleased", ...middle(el));
  await wait(20);
};
const at = () => document.activeElement!.textContent;

type Point = readonly [x: number, y: number];
const steps = async (a: Point, b: Point, go: (at: Point) => Promise<void>) => {
  for (let i = 1; i <= 6; i++) {
    await go([a[0] + ((b[0] - a[0]) * i) / 6, a[1] + ((b[1] - a[1]) * i) / 6]);
    await wait(16);
  }
};
const drag = async (a: Point, b: Point, up = true) => {
  await mouse("mousePressed", ...a);
  await steps(a, b, (p) => mouse("mouseMoved", p[0], p[1], "left", true));
  if (up) await mouse("mouseReleased", ...b);
};

test("SortList: dragged with the pointer, left with Escape, and dragged with a finger", async () => {
  const items = signal(["a", "b", "c", "d"]);
  const { $, end } = await make(() => (
    <div style="width:300px">
      <SortList label="Steps" items={items} id={(s) => s} name={(s) => s}>
        {(s) => () => s.value}
      </SortList>
    </div>
  ));
  const grip = (n: number) =>
    middle(document.querySelectorAll(".sort > li")[n].querySelector("button")!);
  const [a, c] = [grip(0), grip(2)];
  await drag(a, [c[0], c[1] + 4]);
  await wait();
  expect(items.value.join("")).toBe("bcad");
  await drag(grip(3), grip(0), false);
  expect($("[data-lifted]").textContent).toContain("d");
  await key("Escape");
  await mouse("mouseReleased", ...grip(0));
  expect(items.value.join("")).toBe("bcad");
  expect(document.querySelectorAll('.sort > li[style*="translate"]').length).toBe(0);
  const [from, to] = [grip(3), grip(1)];
  const touch = (type: string, at?: Point) =>
    chrome("Input.dispatchTouchEvent", {
      type,
      touchPoints: at ? [{ x: at[0], y: at[1] }] : [],
    });
  await touch("touchStart", from);
  await steps(from, [to[0], to[1] - 4], (p) => touch("touchMove", p));
  await touch("touchEnd");
  await wait();
  expect(items.value.join("")).toBe("bdca");
  end();
});

test("SortList: near the edge of a box that scrolls it goes on", async () => {
  const items = signal(Array.from({ length: 30 }, (_, i) => i));
  const { $, end } = await make(() => (
    <div id="box" style="width:300px;height:240px;overflow-y:auto">
      <SortList label="Steps" items={items} id={(s) => s} name={String}>
        {(s) => () => s.value}
      </SortList>
    </div>
  ));
  const from = middle($(".sort-grip"));
  await drag(from, [from[0], 230], false);
  await wait(400);
  await mouse("mouseReleased", from[0], 230);
  expect($("#box").scrollTop > 60).toBe(true);
  expect(items.value.indexOf(0) > 6).toBe(true);
  end();
});

test("Split: the line goes with the pointer, and twice pressed it is where it was", async () => {
  const at = signal(40);
  const { $, end } = await make(() => (
    <div style="width:700px;height:200px">
      <Split label="Two" at={at} start="a" end="b" />
    </div>
  ));
  const line = $(".split-line");
  await drag(middle(line), [420, 100]);
  expect(Math.abs(at.value - 60) < 0.5).toBe(true);
  expect(Math.abs(line.getBoundingClientRect().left - 420) < 3).toBe(true);
  line.dispatchEvent(new MouseEvent("dblclick"));
  expect(at.value).toBe(40);
  end();
});

test("PieChart: the part under the pointer has its number in the middle", async () => {
  const { $, end } = await make(() => (
    <PieChart
      ring
      label="Sales"
      data={[
        { name: "Shop", value: 3 },
        { name: "Web", value: 1 },
      ]}
    />
  ));
  const r = $(".pie svg").getBoundingClientRect();
  await mouse("mouseMoved", r.left + r.width * 0.2, r.top + r.height * 0.2);
  await wait();
  expect($(".pie-sum").textContent).toBe("1");
  await mouse("mouseMoved", 700, 500);
  await wait();
  expect($(".pie-sum").textContent).toBe("4");
  end();
});
