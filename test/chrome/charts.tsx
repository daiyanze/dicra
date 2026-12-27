/** What of the charts only a browser with a layout can say: the size, the pointer, where the tip stands. */
import { expect, test } from "bun:test";
import { BarChart, LineChart, render, type Child } from "../../src/index";
import base from "../../src/shapes/base.css" with { type: "text" };
import shape from "../../src/shapes/chart.css" with { type: "text" };
import soft from "../../src/themes/soft.css" with { type: "text" };
import { chrome } from "./shim";

const wait = (ms = 60) => new Promise((ok) => setTimeout(ok, ms));
const ROWS = Array.from({ length: 60 }, (_, i) => ({ i, n: i * 7 }));
async function make(draw: () => Child, width = 500) {
  const style = document.createElement("style"),
    el = document.createElement("div");
  style.textContent = [base, shape, soft].join("\n");
  el.style.width = `${width}px`;
  document.body.append(style, el);
  const stop = render(el, draw);
  await wait();
  const plot = el.querySelector<HTMLElement>(".cht-plot")!;
  const move = async (x: number, y: number) => {
    const r = plot.getBoundingClientRect();
    await chrome("Input.dispatchMouseEvent", { type: "mouseMoved", x: r.left + x, y: r.top + y });
    await wait(20);
  };
  return {
    el,
    plot,
    move,
    end: () => {
      stop();
      el.remove();
      style.remove();
    },
  };
}

test("a chart takes the width of its place, again when that changes, and its text keeps its size", async () => {
  const { el, plot, end } = await make(() => (
    <LineChart label="N" data={ROWS} x="i" series={[{ key: "n", label: "N" }]} />
  ));
  try {
    const box = () => el.querySelector("svg")!.getAttribute("viewBox"),
      size = () => el.querySelector("svg text")!.getBoundingClientRect().height,
      was = size();
    expect([box(), plot.scrollWidth]).toEqual(["0 0 500 240", 500]);
    el.style.width = "320px";
    await wait(120);
    expect([box(), size()]).toEqual(["0 0 320 240", was]);
  } finally {
    end();
  }
});

test("the pointer finds the nearest point anywhere in the plot, and the tip stays inside the chart on both sides", async () => {
  const { el, plot, move, end } = await make(
    () => <LineChart label="N" data={ROWS} x="i" series={[{ key: "n", label: "N" }]} />,
    300,
  );
  try {
    for (const [x, at] of [
      [60, null],
      [150, null],
      [299, "60"],
    ] as const) {
      await move(x, 200);
      const tip = el.querySelector(".cht-tip")!.getBoundingClientRect(),
        r = plot.getBoundingClientRect();
      expect([tip.left >= r.left, tip.right <= r.right, tip.bottom <= r.bottom]).toEqual([
        true,
        true,
        true,
      ]);
      if (at) expect(plot.getAttribute("aria-valuenow")).toBe(at);
    }
    await move(150, 400);
    expect(el.querySelector(".cht-tip")).toBe(null);
  } finally {
    end();
  }
});

test("a press leaves the point on show, the arrows go on from it, Tab goes to the table", async () => {
  const { el, plot, end } = await make(() => (
    <BarChart label="N" data={ROWS.slice(0, 5)} x="i" series={[{ key: "n", label: "N" }]} />
  ));
  try {
    const r = plot.getBoundingClientRect(),
      at = { x: r.left + 60, y: r.top + 100, button: "left", clickCount: 1 };
    await chrome("Input.dispatchMouseEvent", { type: "mousePressed", ...at });
    await chrome("Input.dispatchMouseEvent", { type: "mouseReleased", ...at });
    expect([document.activeElement === plot, plot.getAttribute("aria-valuenow")]).toEqual([
      true,
      "1",
    ]);
    const key = async (k: string, code: number) => {
      for (const type of ["keyDown", "keyUp"])
        await chrome("Input.dispatchKeyEvent", {
          type,
          key: k,
          code: k,
          windowsVirtualKeyCode: code,
        });
    };
    await key("ArrowRight", 39);
    expect(plot.getAttribute("aria-valuetext")).toBe("1: 7");
    await key("Tab", 9);
    expect(document.activeElement === el.querySelector("summary")).toBe(true);
  } finally {
    end();
  }
});

test("only the end of a bar is round", async () => {
  const { el, end } = await make(() => (
    <BarChart
      label="N"
      data={[
        { i: "a", n: 5 },
        { i: "b", n: -5 },
      ]}
      x="i"
      series={[{ key: "n", label: "N" }]}
    />
  ));
  try {
    expect([...el.querySelectorAll(".cht-bar")].map((b) => getComputedStyle(b).clipPath)).toEqual([
      "inset(0px round 4px 4px 0px 0px)",
      "inset(0px round 0px 0px 4px 4px)",
    ]);
  } finally {
    end();
  }
});
