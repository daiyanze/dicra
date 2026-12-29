/** The rules of THEMES.md, checked on the files: themes hold values only and all of them, shapes hold no colour, text can be read. */
import { expect, test } from "bun:test";
import { readdirSync } from "node:fs";
import { join } from "node:path";

const src = join(import.meta.dir, "../src");
/** Several shapes at once, no rules of their own. */
const BUNDLES = ["ai.css", "all.css", "data.css"];
const read = async (dir: string) =>
  Object.fromEntries(
    await Promise.all(
      readdirSync(join(src, dir))
        .filter((f) => !BUNDLES.includes(f))
        .map(
          async (f) =>
            [
              f.replace(".css", ""),
              (await Bun.file(join(src, dir, f)).text()).replace(/\/\*[\s\S]*?\*\//g, ""),
            ] as const,
        ),
    ),
  );
const shapes = await read("shapes"),
  themes = await read("themes");
const doc = (await Bun.file(join(src, "../THEMES.md")).text())
  .split("## For everything")[1]
  .split("## For one component");
const names = (s: string) =>
  [...new Set(s.match(/`--[a-z0-9-]+`/g)?.map((x) => x.slice(1, -1)))].sort();
const globals = names(doc[0]).filter((v) => v.startsWith("--ui-") && v !== "--ui-density"),
  parts = names(doc[1]);
const used = (css: string) =>
  [...new Set([...css.matchAll(/var\((--[a-z0-9-]+)/g)].map((m) => m[1]))].sort();
const JS_SET = [
  "--trigger-width",
  "--tbl-row-px",
  "--tbl-wide",
  "--cht-c",
  "--dlg-from",
  "--dlg-foot",
  "--prog",
  "--prog-c",
  "--slide-k",
  "--slide-from",
  "--slide-to",
  "--slide-two",
  "--stars",
  "--code-n",
  "--code-w",
  "--code-gap",
  "--scroll-way",
  "--scroll-a",
  "--scroll-b",
  "--pull",
  "--slides-part",
  "--wheel-row",
  "--deep",
  "--tone",
  "--split",
  "--swatch",
  "--heat",
]; // measured by the component, or set beside it from data-c

const values = (css: string) => {
  const out: Record<string, string> = {};
  for (const m of css
    .slice(css.indexOf("{") + 1, css.lastIndexOf("}"))
    .matchAll(/(--[a-z0-9-]+):([^;}]+)/g))
    out[m[1]] = m[2].trim();
  return out;
};

test.each(Object.keys(themes))(
  "%s sets every global variable and only variables, in one rule; the default in two",
  (name) => {
    const css = themes[name],
      set = values(css),
      rules = [...css.matchAll(/([^{}]+)\{([^}]*)\}/g)];
    expect(rules.map((r) => r[1].trim().replace(/\s+/g, " "))).toEqual(
      name === "soft"
        ? [`:where(:root), [data-ui="soft"]`, `:where(:root:not([data-ui])), [data-ui="soft"]`]
        : [`[data-ui="${name}"]`],
    );
    expect(
      rules.flatMap((r) => r[2].split(";")).filter((d) => d.trim() && !d.trim().startsWith("--")),
    ).toEqual([]);
    // a theme named on <html> has the default's values for everything, and none of those for one component
    if (name === "soft")
      expect(
        rules.map((r) =>
          [...r[2].matchAll(/(?:^|;)\s*(--[a-z]+-)/g)].some(
            (m) => (m[1] === "--ui-") !== (r === rules[0]),
          ),
        ),
      ).toEqual([false, false]);
    expect(Object.keys(set).filter((v) => set[v] === "0")).toEqual([]); // 0px: a bare 0 breaks the calc() it lands in
    expect(
      Object.keys(set)
        .filter((v) => v.startsWith("--ui-"))
        .sort(),
    ).toEqual(globals);
    expect(Object.keys(set).filter((v) => !v.startsWith("--ui-") && !parts.includes(v))).toEqual(
      [],
    );
  },
);

test("shapes hold no colour of their own and use only variables THEMES.md names", () => {
  const seen = new Set<string>();
  for (const [name, css] of Object.entries(shapes)) {
    // a colour stands in a value, "#toasts {" is none; two parts have theirs in every theme: pictures over the screen, and what a camera reads
    const own = css.match(/:[^;{}]*?(#[0-9a-f]{3,8}\b|rgb\(|hsl\()/gi);
    expect([name, own !== null]).toEqual([name, name === "slides" || name === "time"]);
    for (const v of used(css))
      if (!JS_SET.includes(v) && v !== "--ui-density" && !v.startsWith("--safe-")) {
        seen.add(v);
        expect(v.startsWith("--ui-") ? globals : parts).toContain(v);
      }
  }
  expect(parts.filter((v) => !seen.has(v))).toEqual([]);
});

test("shapes/all.css has every shape, shapes/data.css all that the table, the filters and the charts draw", async () => {
  const of = async (f: string) =>
    [...(await Bun.file(join(src, "shapes", f)).text()).matchAll(/@import "\.\/(.+)\.css"/g)].map(
      (m) => m[1],
    );
  expect((await of("all.css")).sort()).toEqual(Object.keys(shapes).sort());
  const data = await of("data.css"),
    drawn = new Set<string>();
  for (const f of ["table", "filters", "month", "charts"])
    for (const m of (await Bun.file(join(src, `components/${f}.tsx`)).text()).matchAll(
      /class=(?:"([^"]+)"|\{\{([^}]+)\}\})/g,
    ))
      for (const c of (m[1] ?? m[2]).match(/[a-z]+(-[a-z]+)*/g)!) drawn.add(c);
  const styles = (names: string[]) =>
    [...drawn].filter((c) => names.some((n) => new RegExp(`\\.${c}(?![\\w-])`).test(shapes[n])));
  expect(styles(data).length).toBeGreaterThan(30);
  expect(styles(data)).toEqual(styles(Object.keys(shapes)));
});

test("a part of the page with its own theme drops what the theme around it set for one component", () => {
  for (const css of Object.values(shapes)) {
    const own = used(css).filter((v) => parts.includes(v)),
      reset = /:where\(\[data-ui\]\) \{([^}]*)\}/.exec(css)?.[1] ?? "";
    expect(
      reset
        .split(";")
        .map((d) => d.trim())
        .filter(Boolean),
    ).toEqual(own.map((v) => `${v}: initial`));
  }
});

const light = (hex: string) => {
  const c = [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((x) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
const contrast = (a: string, b: string) => {
  const [x, y] = [light(a), light(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};
/** What stands on what, and the least contrast WCAG 2 AA asks: 4.5 for text, 3 for a focus ring. */
const PAIRS: [string, string[], number][] = [
  ["--ui-fg", ["bg", "surface", "raised", "field", "field-hover", "hover", "selected"], 4.5],
  ["--ui-muted", ["bg", "surface", "raised", "field", "field-hover", "hover", "selected"], 4.5],
  ["--ui-on-accent", ["accent"], 4.5],
  ["--ui-good", ["bg", "surface", "good-bg"], 4.5],
  ["--ui-warn", ["bg", "surface", "warn-bg"], 4.5],
  ["--ui-bad", ["bg", "surface", "raised", "bad-bg"], 4.5],
  ["--ui-focus", ["bg", "surface", "raised"], 3],
  ...[1, 2, 3, 4, 5, 6].map((n): [string, string[], number] => [
    `--ui-chart-${n}`,
    ["bg", "surface", "raised"],
    3,
  ]),
];
test.each(
  Object.keys(themes).flatMap(
    (t) =>
      [
        [t, 0],
        [t, 1],
      ] as const,
  ),
)("%s: text can be read (0 light, 1 dark: %d)", (name, at) => {
  const set = values(themes[name]),
    low: string[] = [];
  const color = (v: string) => {
    const m = /^light-dark\((#[0-9a-f]{6}), (#[0-9a-f]{6})\)$/.exec(set[v]);
    if (!m) throw new Error(`${v} is not light-dark(#rrggbb, #rrggbb): ${set[v]}`);
    return m[at + 1];
  };
  for (const [fg, on, least] of PAIRS)
    for (const b of on) {
      const c = contrast(color(fg), color(`--ui-${b}`));
      if (c < least) low.push(`${fg} on ${b}: ${c.toFixed(2)}`);
    }
  expect(low).toEqual([]);
});

// Two colours as a reader sees them, and how far apart they are (OKLab, times 100). Colour-blind readers after Machado, Oliveira and Fernandes 2009, in full.
type V = [number, number, number];
const EYES: Record<string, V[]> = {
  normal: [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ],
  protan: [
    [0.152286, 1.052583, -0.204868],
    [0.114503, 0.786281, 0.099216],
    [-0.003882, -0.048116, 1.051998],
  ],
  deutan: [
    [0.367322, 0.860646, -0.227968],
    [0.280085, 0.672501, 0.047413],
    [-0.01182, 0.04294, 0.968881],
  ],
};
const times = (m: V[], v: V) => m.map((r) => r[0] * v[0] + r[1] * v[1] + r[2] * v[2]) as V;
const seen = (hex: string, eye: string) => {
  const rgb = [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((x) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)) as V;
  const lms = times(
    [
      [0.4122214708, 0.5363325363, 0.0514459929],
      [0.2119034982, 0.6806995451, 0.1073969566],
      [0.0883024619, 0.2817188376, 0.6299787005],
    ],
    times(EYES[eye], rgb).map((x) => Math.max(0, Math.min(1, x))) as V,
  ).map(Math.cbrt) as V;
  return times(
    [
      [0.2104542553, 0.793617785, -0.0040720468],
      [1.9779984951, -2.428592205, 0.4505937099],
      [0.0259040371, 0.7827717662, -0.808675766],
    ],
    lms,
  );
};
test.each(
  Object.keys(themes).flatMap(
    (t) =>
      [
        [t, 0],
        [t, 1],
      ] as const,
  ),
)(
  "%s: the series of a chart can be told apart, by colour-blind readers too (0 light, 1 dark: %d)",
  (name, at) => {
    const set = values(themes[name]),
      colors = [1, 2, 3, 4, 5, 6].map(
        (n) => /#[0-9a-f]{6}/g[Symbol.match](set[`--ui-chart-${n}`])![at],
      ),
      near: string[] = [];
    for (const eye of Object.keys(EYES))
      for (let j = 1; j < 6; j++)
        for (let i = 0; i < j; i++) {
          if (j > 3 && j - i > 1) continue; // of the first four any two, then each and the one before it
          const [a, b] = [seen(colors[i], eye), seen(colors[j], eye)],
            far = 100 * Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
          if (far < (eye === "normal" ? 15 : 7.9))
            near.push(`${i + 1} and ${j + 1}, ${eye}: ${far.toFixed(1)}`);
        }
    expect(near).toEqual([]);
  },
);
