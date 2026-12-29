/** Code with its words marked (src/syntax.ts), and months, quarters and years as text (src/headless/period.ts). */
import { expect, test } from "bun:test";
import { periodAt, periodDays, periodOf } from "../src/headless/period";
import { codeLines } from "../src/syntax";

/** The marks written short: key(let) a = num(1); */
const marks = (code: string, lang: string) =>
  codeLines(code, lang)
    .join("\n")
    .replace(/<span class="code-(\w+)">(.*?)<\/span>/g, "$1($2)")
    .replace(/&quot;/g, `"`)
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");

test.each([
  ["ts", `const a = /['"]/g; // it's`, `key(const) a = str(/['"]/g); note(// it's)`],
  [
    "tsx",
    `return <div class="x">don't</div>;`,
    `key(return) <name(div) name(class)=str("x")>don't</name(div)>;`,
  ],
  ["rust", `fn f<'a>(x: &'a str) { 'x' }`, `key(fn) f<'a>(x: &'a str) { str('x') }`],
  ["python", `def f(x): return 'a' # hi`, `key(def) name(f)(x): key(return) str('a') note(# hi)`],
  ["bash", `echo "$A" --all $B#c`, `key(echo) str("$A") name(--all) name($B)#c`],
  ["yaml", `url: https://x.y/#z`, `name(url): https://x.y/#z`],
  [
    "SQL",
    `SELECT count(*) WHERE n = 'it''s'`,
    `key(SELECT) name(count)(*) key(WHERE) n = str('it''s')`,
  ],
  [
    "css",
    `.h2 { color: #fff; width: 3px }`,
    `.h2 { name(color): num(#fff); name(width): num(3px) }`,
  ],
  ["html", `<a href="x>y">1 = "2"</a>`, `key(<a) name(href)=str("x>y")key(>)1 = "2"key(</a)key(>)`],
  ["json", `{"a": [-1, "b", true]}`, `{name("a"): [num(-1), str("b"), key(true)]}`],
])("%s", (lang, code, out) => {
  expect(marks(code, lang)).toBe(out);
});

test("the text stays whole and escaped, in any language, also while it is being written", () => {
  const code = '/* <b>\n two */ `x\n"y\' &amp; <!-- """ # -- \\';
  for (const lang of [
    "",
    "ts",
    "c",
    "php",
    "py",
    "rb",
    "sh",
    "yaml",
    "sql",
    "css",
    "html",
    "json",
    "constructor",
    "who knows",
  ])
    for (let n = 0; n <= code.length; n++) {
      const html = codeLines(code.slice(0, n), lang);
      expect(html.join("\n").replace(/<\/?span[^>]*>/g, "")).not.toMatch(/[<>"']/);
      expect(
        html
          .join("\n")
          .replace(/<\/?span[^>]*>/g, "")
          .replace(/&lt;/g, "<")
          .replace(/&gt;/g, ">")
          .replace(/&quot;/g, `"`)
          .replace(/&#39;/g, "'")
          .replace(/&amp;/g, "&"),
      ).toBe(code.slice(0, n));
      // no mark goes on in the next line
      for (const l of html) expect(l.split("<span").length).toBe(l.split("</span>").length);
    }
});

test("text made to be slow is not", () => {
  const at = performance.now();
  for (const bit of ["<a", "/ ", "a-", "=/[", "=/a", "'\\", "`", '"', "[a ", "/*", " ", "a:", "''"])
    for (const lang of ["ts", "c", "php", "py", "rb", "sh", "yaml", "sql", "css", "html", "json"])
      codeLines(bit.repeat(5_000), lang);
  expect(performance.now() - at).toBeLessThan(3_000);
});

test("months, quarters and years: text to a place and back, and their days", () => {
  expect(periodOf("month", periodAt("month", "2026-12")! + 1)).toBe("2027-01");
  expect(periodOf("quarter", periodAt("quarter", "2027-Q1")! - 1)).toBe("2026-Q4");
  expect(
    (["month", "quarter", "year"] as const).map((by) => periodOf(by, periodAt(by, "2026/8/3")!)),
  ).toEqual(["2026-08", "2026-Q3", "2026"]);
  expect(periodAt("quarter", "2026q2")).toBe(2026 * 4 + 1);
  expect(["", "2026", "2026-13", "2026-Q2", "26-1"].map((s) => periodAt("month", s))).toEqual([
    null,
    null,
    null,
    null,
    null,
  ]);
  expect(["2024-02", "2026-Q4", "2026", "2026-Q5"].map(periodDays)).toEqual([
    { from: "2024-02-01", to: "2024-02-29" },
    { from: "2026-10-01", to: "2026-12-31" },
    { from: "2026-01-01", to: "2026-12-31" },
    null,
  ]);
});
