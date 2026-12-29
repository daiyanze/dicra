/** The charts: what they say to a screen reader, what the keys do, the table under them. In happy-dom by bun test, in Chrome by test/chrome.ts. */
import { afterAll, expect, test } from "bun:test";
import { GlobalRegistrator } from "@happy-dom/global-registrator";

GlobalRegistrator.register({ url: "http://localhost/" });
const { AreaChart, BarChart, LineChart, render, signal, Sparkline, hydrate } = await import(
  "../../src/index"
);
const { renderToString } = await import("../../src/server");
type Child = import("../../src/index").Child;
type Series = import("../../src/index").Series<Row>;
interface Row {
  day: string;
  a: number | null;
  b: number;
}
afterAll(async () => {
  await GlobalRegistrator.unregister();
});

const ROWS: Row[] = [
  { day: "2026-12-01", a: 1200, b: 3 },
  { day: "2026-12-02", a: null, b: 4 },
  { day: "2026-12-03", a: 900, b: 5 },
];
const ONE: Series[] = [{ key: "a", label: "Orders" }],
  TWO: Series[] = [...ONE, { key: (r) => r.b, label: "Returns" }];
function make(draw: () => Child) {
  const el = document.createElement("div");
  document.body.replaceChildren(el);
  const stop = render(el, draw),
    plot = el.querySelector<HTMLElement>(".cht-plot")!;
  const key = (k: string) => {
    const e = new KeyboardEvent("keydown", { key: k, bubbles: true, cancelable: true });
    plot.dispatchEvent(e);
    return e.defaultPrevented;
  };
  return {
    el,
    stop,
    plot,
    key,
    says: () => plot.getAttribute("aria-valuetext"),
    tip: () => el.querySelector(".cht-tip")?.textContent,
    all: (s: string) => [...el.querySelectorAll<HTMLElement>(s)],
  };
}

test("a chart is one stop: the focus shows the last point, the arrows go along, Escape puts it away", () => {
  const { plot, key, says, tip, stop } = make(() => (
    <LineChart label="Orders" data={ROWS} x="day" series={TWO} />
  ));
  expect([
    plot.getAttribute("role"),
    plot.getAttribute("aria-label"),
    plot.tabIndex,
    plot.getAttribute("aria-valuemax"),
    tip(),
  ]).toEqual(["slider", "Orders", 0, "3", undefined]);
  plot.focus();
  expect([says(), tip()]).toEqual([
    "Dec 3, 2026: Orders 900, Returns 5",
    "Dec 3, 2026900 Orders5 Returns",
  ]);
  expect(key("ArrowLeft")).toBe(true);
  expect([says(), plot.getAttribute("aria-valuenow")]).toEqual([
    "Dec 2, 2026: Orders –, Returns 4",
    "2",
  ]);
  key("Home");
  key("ArrowLeft");
  expect(says()).toBe("Dec 1, 2026: Orders 1,200, Returns 3");
  key("End");
  key("ArrowRight");
  expect(plot.getAttribute("aria-valuenow")).toBe("3");
  expect([key("Escape"), tip(), key("Escape"), key("x")]).toEqual([true, undefined, false, false]);
  key("ArrowLeft");
  plot.blur();
  expect(tip()).toBe(undefined);
  stop();
});

test("bars across: Down goes to the next, from the first", () => {
  const { plot, key, says, stop } = make(() => (
    <BarChart
      label="Orders"
      data={ROWS}
      x={(r) => `Shop ${r.b}`}
      series={[{ key: "b", label: "Orders" }]}
      across
    />
  ));
  plot.focus();
  expect([says(), plot.getAttribute("aria-orientation")]).toEqual(["Shop 3: 3", "vertical"]);
  key("ArrowDown");
  expect(says()).toBe("Shop 4: 4");
  stop();
});

test("the numbers as a table, made when it is opened, with the sum of what is stacked", async () => {
  const { all, el, stop } = make(() => (
    <AreaChart label="Orders" data={ROWS} x="day" xName="Day" series={TWO} stacked />
  ));
  expect(all("table").length).toBe(0);
  const box = el.querySelector("details")!;
  box.open = true;
  box.dispatchEvent(new Event("toggle"));
  expect(all("tr").map((r) => [...r.children].map((c) => c.textContent).join("|"))).toEqual([
    "Day|Orders|Returns|Total",
    "Dec 1, 2026|1,200|3|1,203",
    "Dec 2, 2026|–|4|4",
    "Dec 3, 2026|900|5|905",
  ]);
  expect(all("tbody th[scope=row]").length).toBe(3);
  stop();
});

test("new rows are drawn, fewer keep the point in range, none say so", () => {
  const rows = signal(ROWS),
    busy = signal(false),
    { el, plot, says, all, tip, stop } = make(() => (
      <BarChart
        label="Orders"
        data={() => rows.value}
        x="day"
        series={ONE}
        busy={() => busy.value}
        words={{ nothing: "没有数据" }}
      />
    ));
  plot.focus();
  expect([all("rect.cht-bar").length, el.querySelector("ul")]).toEqual([2, null]);
  rows.value = ROWS.slice(0, 1);
  busy.value = true;
  expect([
    says(),
    all("rect.cht-bar").length,
    el.querySelector("figure")!.getAttribute("aria-busy"),
  ]).toEqual(["Dec 1, 2026: 1,200", 1, "true"]);
  rows.value = [];
  expect([
    tip(),
    el.querySelector(".cht-none")!.textContent,
    el.querySelector("details")!.hidden,
    plot.getAttribute("aria-disabled"),
  ]).toEqual([undefined, "没有数据", true, "true"]);
  stop();
});

test("a series keeps its colour when others go; two of one colour, none, or seven are refused", () => {
  const { all, stop } = make(() => (
    <LineChart label="Orders" data={ROWS} x="day" series={[{ ...TWO[1], color: 2 }]} />
  ));
  expect(all("svg g").map((g) => g.getAttribute("data-c"))).toEqual(["2"]);
  stop();
  const draw = (series: Series[]) => () =>
    make(() => <LineChart label="T" data={ROWS} x="day" series={series} />);
  expect(draw([{ ...ONE[0], color: 2 }, TWO[1]])).toThrow(
    'dicranum: chart "T": two series have the same color, one of them "Returns"',
  );
  expect(draw([])).toThrow('dicranum: chart "T" has 0 series');
  expect(draw(Array.from({ length: 7 }, () => ONE[0]))).toThrow(
    'Add the small ones up into one called "Other"',
  );
});

test("a sparkline is a picture with its numbers in words", () => {
  const { el, stop } = make(() => (
    <>
      <Sparkline label="Users" values={[3, null, 9, 5]} area />
      <Sparkline label="None" values={[]} />
    </>
  ));
  const [a, b] = el.querySelectorAll("svg");
  expect([
    a.getAttribute("role"),
    a.getAttribute("aria-label"),
    b.getAttribute("aria-label"),
    b.childElementCount,
  ]).toEqual(["img", "Users: from 3 to 5, lowest 3, highest 9", "None: Nothing to show", 0]);
  stop();
});

test("drawn on a server, taken over in the browser", () => {
  const Page = () => <LineChart label="Orders" data={ROWS} x="day" series={TWO} />,
    el = document.createElement("div");
  el.innerHTML = renderToString(Page);
  document.body.replaceChildren(el);
  const svg = el.querySelector("svg")!;
  expect(svg.querySelectorAll("text").length > 3).toBe(true);
  const stop = hydrate(el, Page),
    plot = el.querySelector<HTMLElement>(".cht-plot")!;
  plot.focus();
  expect([
    el.querySelector("svg") === svg,
    plot.getAttribute("aria-valuetext"),
    !!el.querySelector(".cht-tip"),
  ]).toEqual([true, "Dec 3, 2026: Orders 900, Returns 5", true]);
  if (typeof stop === "function") stop();
});
