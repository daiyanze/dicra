import { expect, test } from "bun:test";
import { between, smoothArea, smoothLine, straightLine } from "../src/charts/path";
import { nearest, plot, type PlotInput } from "../src/charts/plot";
import { along, axisText, cut, pick, ticks, wide } from "../src/charts/scale";

const nums = (d: string) => d.match(/-?\d+(\.\d+)?/g)!.map(Number);

test("a smooth line passes through every point and never goes outside their range", () => {
  const p = [
    [0, 50],
    [10, 50],
    [20, 10],
    [30, 40],
    [40, 40],
  ] as const;
  const d = smoothLine(p);
  expect(d.startsWith("M0.0,50.0")).toBe(true);
  for (const q of p.slice(1)) expect(d).toContain(`${q[0].toFixed(1)},${q[1].toFixed(1)}`);
  // control points stay within the min..max of y, so the curve can't overshoot
  const ys = nums(d).filter((_, i) => i % 2 === 1);
  expect(Math.min(...ys)).toBeGreaterThanOrEqual(10);
  expect(Math.max(...ys)).toBeLessThanOrEqual(50);
});

test("a flat run stays flat", () => {
  const d = smoothLine([
    [0, 5],
    [10, 5],
    [20, 5],
  ]);
  expect(
    nums(d)
      .filter((_, i) => i % 2 === 1)
      .every((y) => y === 5),
  ).toBe(true);
});

test("two points draw a straight line, one point no area", () => {
  expect(
    smoothLine([
      [0, 1],
      [5, 2],
    ]),
  ).toBe("M0.0,1.0L5.0,2.0");
  expect(smoothArea([[0, 1]], 9)).toBe("");
});

test("the area closes down to the baseline", () => {
  const d = smoothArea(
    [
      [0, 1],
      [5, 2],
      [9, 0],
    ],
    20,
  );
  expect(d.startsWith("M0.0,20.0L0.0,1.0")).toBe(true);
  expect(d.endsWith("L9.0,20.0Z")).toBe(true);
});

test("the room between two lines is closed along the lower one, backwards", () => {
  expect(
    between(
      [
        [0, 1],
        [5, 2],
      ],
      [
        [0, 8],
        [5, 9],
      ],
      straightLine,
    ),
  ).toBe("M0.0,1.0L5.0,2.0L5.0,9.0L0.0,8.0Z");
});

test("an axis has round steps, holds its ends, and says them in one style", () => {
  expect(ticks(0, 1590, 4)).toEqual([0, 500, 1000, 1500, 2000]);
  expect(ticks(-228, 193, 3)).toEqual([-400, -200, 0, 200]);
  expect(ticks(0, 0.3, 3)).toEqual([0, 0.1, 0.2, 0.3]);
  expect([
    ticks(0, 0, 4)[0],
    ticks(0, 0, 4).at(-1),
    ticks(7, 7, 4)[0],
    ticks(-7, -7, 4).at(-1),
  ]).toEqual([0, 1, 0, 0]);
  // what is counted has no half: 1 and 2 orders, not 0.5 and 1.5
  expect(ticks(0, 1, 5, true)).toEqual([0, 1]);
  expect(ticks(0, 2, 5, true)).toEqual([0, 1, 2]);
  expect(ticks(0, 9, 4, true)).toEqual([0, 5, 10]);
  expect(ticks(0, 90, 4, true)).toEqual([0, 25, 50, 75, 100]);
  expect(ticks(0, 1, 200, true)).toEqual([0, 1]);
  expect(axisText([0, 5000, 10000], "en-US")).toEqual(["0", "5K", "10K"]);
  expect(axisText([0, 500, 1000], "en-US")).toEqual(["0", "500", "1,000"]);
  // short ones would all read 1M
  expect(axisText([1_000_100, 1_000_200], "en-US")).toEqual(["1,000,100", "1,000,200"]);
  expect(axisText([0, 0.005, 0.01], "en-US")).toEqual(["0", "0.005", "0.01"]);
});

const spread = (n: number, w: number) => Array.from({ length: n }, (_, i) => (i / (n - 1)) * w);
const days = (n: number, from = Date.UTC(2025, 10, 10)) =>
  Array.from({ length: n }, (_, i) => new Date(from + i * 864e5).toISOString().slice(0, 10));
test("the axis of days names what fits: days of a short span, months of a long one, the year once and at January", () => {
  const short = pick(spread(30, 600), along(days(30), "en-US"), 600),
    long = pick(spread(200, 600), along(days(200), "en-US"), 600);
  expect(short.slice(0, 2).map((x) => x.text)).toEqual(["Nov 10", "Nov 14"]);
  expect(long.map((x) => x.text)).toEqual(["Dec 2025", "Jan 2026", "Feb", "Mar", "Apr", "May"]);
  for (const list of [short, long])
    list.forEach((x, k) => {
      if (k)
        expect(x.at - list[k - 1].at).toBeGreaterThan((wide(x.text) + wide(list[k - 1].text)) / 2);
    });
  expect(pick([5], along(["2026-01-01"], "en-US"), 300).map((x) => [x.text, x.at > 5])).toEqual([
    ["Jan 1", true],
  ]);
  expect([
    along(["2026-03"], "zh-CN").full(0),
    along([2019, 2020], "en-US").short(0),
    cut("A very long name", 60),
  ]).toEqual(["2026年3月", "2019", "A very…"]);
});

const base: PlotInput = {
  kind: "line",
  label: "T",
  xs: ["a", "b", "c"],
  names: ["One", "Two"],
  values: [
    [1, 2, 3],
    [4, 0, 6],
  ],
  width: 400,
  height: 200,
  locale: "en-US",
};
test("moments and numbers stand at their value on a line, side by side as bars", () => {
  const xs = ["2026-01-01", "2026-01-02", "2026-01-11"],
    line = plot({ ...base, xs }),
    bar = plot({ ...base, xs, kind: "bar" });
  expect((line.at[1] - line.at[0]) / (line.at[2] - line.at[0])).toBeCloseTo(0.1);
  expect(bar.at[1] - bar.at[0]).toBeCloseTo(bar.at[2] - bar.at[1]);
});

test("a line has a gap where there is no number, and a number alone is a dot", () => {
  const p = plot({ ...base, xs: [1, 2, 3, 4, 5, 6], values: [[1, 2, null, 4, null, 0]] });
  expect([p.lines[0].line.match(/M/g)!.length, p.lines[0].alone.length, p.dots[0][2]]).toEqual([
    1,
    2,
    null,
  ]);
});

test("the axis holds 0 unless a line is told to fit", () => {
  const values = [[1000, 1010, 1020]];
  expect(plot({ ...base, values }).grid[0].text).toBe("0");
  expect(plot({ ...base, values, fit: true }).grid[0].text).toBe("1,000");
});

test("bars: the end is where the number is, stacked ones stand on one another with a gap, below 0 they hang", () => {
  const p = plot({
      ...base,
      kind: "bar",
      stacked: true,
      values: [
        [10, 10, -10],
        [10, 0, -10],
      ],
    }),
    at = (n: number) => p.grid.find((g) => g.text === String(n))!.at;
  const [first, upper] = p.bars.filter((b) => b.i === 0);
  expect([first.y, upper.y, first.end, upper.end]).toEqual([at(10), at(20), undefined, "up"]);
  expect(first.y - (upper.y + upper.h)).toBeCloseTo(2);
  // the one with nothing on it is the end of its column; 0 draws nothing
  expect(p.bars.filter((b) => b.i === 1).map((b) => b.end)).toEqual(["up"]);
  const low = p.bars.filter((b) => b.i === 2);
  expect(low.map((b) => [Math.round(b.y + b.h), b.end])).toEqual([
    [Math.round(at(-10)), undefined],
    [Math.round(at(-20)), "down"],
  ]);
  const side = plot({ ...base, kind: "bar", width: 2000 }).bars.filter((b) => b.i === 0);
  expect([side[0].w, side[1].x - side[0].x]).toEqual([24, 26]);
});

test("across, one series: names beside the bars, the number at the end inside the drawing", () => {
  const p = plot({
    ...base,
    kind: "bar",
    across: true,
    xs: ["Short", "A name much too long to be written here in full", "b"],
    values: [[100, 50, 0]],
  });
  expect([p.grid, p.names[1].text.endsWith("…"), p.left <= 170, p.tips.map((t) => t.text)]).toEqual(
    [[], true, true, ["100", "50", "0"]],
  );
  expect(p.tips[0].x + wide("100")).toBeLessThanOrEqual(400);
});

test("what cannot be drawn says so and says the fix", () => {
  expect(() => plot({ ...base, values: [[1, "2" as unknown as number, 3]] })).toThrow(
    'dicranum: chart "T": series "One" gives "2" in row 1. It must be a number, or null where there is none.',
  );
  expect(() => plot({ ...base, values: [[1, undefined as unknown as number, 3]] })).toThrow(
    "gives undefined in row 1",
  );
  expect(() => plot({ ...base, xs: ["2026-01-03", "2026-01-02", "2026-01-01"] })).toThrow(
    "reverse a list that is newest first",
  );
  expect(() => plot({ ...base, xs: ["2026-01-03", "2026-13-02", "2026-14-01"] })).toThrow(
    "row 1 has no date in x: 2026-13-02",
  );
  expect(() =>
    plot({
      ...base,
      kind: "area",
      stacked: true,
      values: [
        [1, 2, 3],
        [1, -1, 1],
      ],
    }),
  ).toThrow("a stacked area cannot go below 0");
  expect(plot({ ...base, xs: [], values: [[]] }).lines[0].line).toBe("");
});

test("the nearest place, and none in an empty chart", () => {
  expect([
    nearest([0, 10, 20], -5),
    nearest([0, 10, 20], 14),
    nearest([0, 10, 20], 16),
    nearest([0, 10, 20], 99),
    nearest([4], 9),
    nearest([], 9),
  ]).toEqual([0, 1, 2, 2, 0, -1]);
});
