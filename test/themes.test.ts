/** The rules of THEMES.md, checked on the files: themes hold values only and all of them, shapes hold no colour, text can be read. */
import { expect, test } from "bun:test";
import { readdirSync } from "node:fs";
import { join } from "node:path";

const src = join(import.meta.dir, "../src");
const read = async (dir: string) => Object.fromEntries(await Promise.all(readdirSync(join(src, dir)).filter((f) => f !== "all.css").map(async (f) =>
  [f.replace(".css", ""), (await Bun.file(join(src, dir, f)).text()).replace(/\/\*[\s\S]*?\*\//g, "")] as const)));
const shapes = await read("shapes"), themes = await read("themes");
const doc = (await Bun.file(join(src, "../THEMES.md")).text()).split("## For everything")[1].split("## For one component");
const names = (s: string) => [...new Set(s.match(/`--[a-z0-9-]+`/g)?.map((x) => x.slice(1, -1)))].sort();
const globals = names(doc[0]).filter((v) => v !== "--ui-density"), parts = names(doc[1]);
const used = (css: string) => [...new Set([...css.matchAll(/var\((--[a-z0-9-]+)/g)].map((m) => m[1]))].sort();
const JS_SET = ["--trigger-width", "--tbl-row-px"]; // measured by the component

const values = (css: string) => {
  const out: Record<string, string> = {};
  for (const m of css.slice(css.indexOf("{") + 1, css.lastIndexOf("}")).matchAll(/(--[a-z0-9-]+):([^;}]+)/g)) out[m[1]] = m[2].trim();
  return out;
};

test.each(Object.keys(themes))("%s sets every global variable and only variables, in one rule", (name) => {
  const css = themes[name], set = values(css);
  expect(css.match(/\{/g)!.length).toBe(1);
  expect(css.slice(0, css.indexOf("{")).trim()).toBe(name === "quiet" ? ":where(:root),[data-ui=quiet]" : `[data-ui=${name}]`);
  expect(css.slice(css.indexOf("{") + 1, css.lastIndexOf("}")).split(";").filter((d) => d.trim() && !d.trim().startsWith("--"))).toEqual([]);
  expect(Object.keys(set).filter((v) => set[v] === "0")).toEqual([]); // 0px: a bare 0 breaks the calc() it lands in
  expect(Object.keys(set).filter((v) => v.startsWith("--ui-")).sort()).toEqual(globals);
  expect(Object.keys(set).filter((v) => !v.startsWith("--ui-") && !parts.includes(v))).toEqual([]);
});

test("shapes hold no colour of their own and use only variables THEMES.md names", () => {
  const seen = new Set<string>();
  for (const [name, css] of Object.entries(shapes)) {
    expect([name, css.match(/#[0-9a-f]{3,8}\b(?![^{]*\{)|rgb\(|hsl\(/gi)]).toEqual([name, null]);
    for (const v of used(css)) if (!JS_SET.includes(v) && v !== "--ui-density") { seen.add(v); expect(v.startsWith("--ui-") ? globals : parts).toContain(v); }
  }
  expect(parts.filter((v) => !seen.has(v))).toEqual([]);
});

test("a part of the page with its own theme drops what the theme around it set for one component", () => {
  for (const css of Object.values(shapes)) {
    const own = used(css).filter((v) => parts.includes(v)), reset = /:where\(\[data-ui\]\)\{([^}]*)\}/.exec(css)?.[1] ?? "";
    expect(reset.split(";").filter(Boolean)).toEqual(own.map((v) => `${v}:initial`));
  }
});

const light = (hex: string) => { const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((x) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const contrast = (a: string, b: string) => { const [x, y] = [light(a), light(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
/** What stands on what, and the least contrast WCAG 2 AA asks: 4.5 for text, 3 for a focus ring. */
const PAIRS: [string, string[], number][] = [
  ["--ui-fg", ["bg", "surface", "raised", "field", "field-hover", "hover", "selected"], 4.5], ["--ui-muted", ["bg", "surface", "raised", "field", "field-hover", "hover", "selected"], 4.5],
  ["--ui-on-accent", ["accent"], 4.5], ["--ui-good", ["bg", "surface", "good-bg"], 4.5], ["--ui-warn", ["bg", "surface", "warn-bg"], 4.5], ["--ui-bad", ["bg", "surface", "raised", "bad-bg"], 4.5],
  ["--ui-focus", ["bg", "surface", "raised"], 3],
];
test.each(Object.keys(themes).flatMap((t) => [[t, 0], [t, 1]] as const))("%s: text can be read (0 light, 1 dark: %d)", (name, at) => {
  const set = values(themes[name]), low: string[] = [];
  const color = (v: string) => { const m = /^light-dark\((#[0-9a-f]{6}),(#[0-9a-f]{6})\)$/.exec(set[v]); if (!m) throw new Error(`${v} is not light-dark(#rrggbb,#rrggbb): ${set[v]}`); return m[at + 1]; };
  for (const [fg, on, least] of PAIRS) for (const b of on) { const c = contrast(color(fg), color(`--ui-${b}`)); if (c < least) low.push(`${fg} on ${b}: ${c.toFixed(2)}`); }
  expect(low).toEqual([]);
});
