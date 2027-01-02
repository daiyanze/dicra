/** The documentation site: what it reads from the source, what it finds between two versions, and that every component has a page. */
import { expect, test } from "bun:test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pageForAI, varsOf } from "../site/ai";
import { AGENTS, BUNDLES, type Line, MEMORY, ORDERS, ROWS, WHOLE } from "../site/bench";
import { COMPILED, SETTINGS, SOURCE } from "../site/compiled";
import { BLOCK_PAGES, partsIn } from "../site/blocks";
import { GAME_FILES, GAME_PAGES } from "../site/sets";
import { diffApi, diffVars, lookAt, names, pending, points, splitNotes } from "../site/diff";
import { between as words, codeFor } from "../site/words";
import type { Api, Export, SiteData } from "../site/model";
import { MOVED, namesOf, pagesOf, PART_GROUPS, PART_PAGES, sizeOf, stateName } from "../site/parts";
import { filesOf, readCheckout } from "../site/read";
import { checkWords, sayMarkdown } from "../site/translate";

const root = join(import.meta.dir, "..");

test("every file of components, and every part of the gallery, is on a page", async () => {
  const paged = PART_PAGES.flatMap((p) => p.files),
    files = [...new Bun.Glob("*.tsx").scanSync(join(root, "src/components"))].map(
      (f) => `components/${f.replace(".tsx", "")}`,
    );
  expect(files.filter((f) => !paged.includes(f))).toEqual([]);
  const parts = [
    ...(await Bun.file(join(root, "examples/gallery/parts.tsx")).text()).matchAll(
      /^ {4}id: "([\w-]+)"/gm,
    ),
  ].map((m) => m[1]);
  expect(parts.length).toBeGreaterThan(5);
  expect(parts.filter((id) => !PART_PAGES.some((p) => p.part === id))).toEqual([]);
  expect(PART_GROUPS.flatMap(([, ids]) => ids).sort()).toEqual(PART_PAGES.map((p) => p.id).sort());
});

test("no two pages have one address, and the addresses of before lead to a page", () => {
  const ids = PART_PAGES.map((p) => p.id);
  expect(new Set(ids).size).toBe(ids.length);
  expect(MOVED).toContainEqual(["input", "number-field"]);
  expect(MOVED.filter(([from, to]) => ids.includes(from) || !ids.includes(to))).toEqual([]);
});

test("a page takes from its file's example only the statements that use its component", () => {
  const code = `<A x={1} />    <B />
const q = signal("");
<B value={q}>
  <C />
</B>
const r = signal(1);
<A value={r} />`;
  expect(codeFor(code, ["B"], ["A"])).toBe(
    `<B />\nconst q = signal("");\n<B value={q}>\n  <C />\n</B>`,
  );
  expect(codeFor(code, ["A"], ["B"])).toBe(`<A x={1} />\nconst r = signal(1);\n<A value={r} />`);
  expect(codeFor(code, ["D"], ["A", "B"])).toBe("");
});

test("a checkout is read: props with their types, defaults and words, the code of a state, the variables", async () => {
  const { api, code, vars, sizes } = await readCheckout(root);
  expect(api.Button.kind).toBe("component");
  expect(api.Button.html).toBe(true);
  expect(api.Button.members!.kind).toEqual({
    type: `"main" | "danger" | "quiet"`,
    optional: true,
    doc: expect.stringContaining("the one thing to do here"),
  });
  expect(Object.keys(api.Button.members!)).not.toContain("onClick"); // those of <button> are not listed one by one
  expect(api.DataTable.members!.filters.first).toBe(`"head"`);
  expect(api.signal).toMatchObject({ kind: "function", file: "reactive" });
  expect(api.TableOptions.members!.columns.optional).toBeUndefined();
  expect(code.button.kinds.code).toStartWith("<Row>");
  expect(code.filters["of a table, and the ones that are on"].uses).toContain(
    "function Filtered()",
  );
  expect(vars.button).toContain("--btn-bg");
  expect(sizes.everything).toBeGreaterThan(0);
  // each export that a page names is there
  expect(PART_PAGES.flatMap((p) => p.also ?? []).filter((n) => !api[n])).toEqual([]);
  expect(PART_PAGES.flatMap((p) => p.shapes).filter((s) => !vars[s])).toEqual([]);
  // and each component, each variable and each state is on a page of its own family
  const named = PART_PAGES.flatMap(namesOf),
    shown = PART_PAGES.flatMap((p) => varsOf(p, { vars } as unknown as SiteData));
  expect(
    Object.entries(api)
      .filter(([, e]) => e.kind === "component" && e.file.startsWith("components/"))
      .map(([name]) => name)
      .filter((name) => !named.includes(name)),
  ).toEqual([]);
  expect(
    PART_PAGES.flatMap((p) => p.shapes.flatMap((s) => vars[s])).filter((v) => !shown.includes(v)),
  ).toEqual([]);
  const states = Object.entries(code).flatMap(([part, all]) =>
    Object.keys(all).map((state) => [part, state] as const),
  );
  expect(
    states.filter(([part, s]) => pagesOf(part, s).every((p) => p.states && !p.states.includes(s))),
  ).toEqual([]);
  expect(
    PART_PAGES.flatMap((p) => (p.states ?? []).map((s) => [p, s] as const))
      .filter(([p, s]) => !code[p.part][s])
      .map(([p, s]) => `${p.id}: ${s}`),
  ).toEqual([]);
});

test("the compiled code on the framework page is what a bundler makes", async () => {
  // a project of its own, with the settings the page gives
  const dir = await mkdtemp(join(tmpdir(), "dicranum-compiled-"));
  await Bun.write(join(dir, "tsconfig.json"), SETTINGS);
  await Bun.write(join(dir, "counter.tsx"), SOURCE);
  const out = await Bun.build({
    entrypoints: [join(dir, "counter.tsx")],
    external: ["dicranum"],
    jsx: { development: false },
  });
  await rm(dir, { recursive: true });
  // a bundler puts comments in and spaces out as it likes, and gives the imports in an order of its own
  const plain = (s: string) =>
    s
      .replace(/^\/\/.*$|\/\* @__PURE__ \*\//gm, "")
      .replace(/\bvar\b/g, "const")
      .replace(/^import .*$/gm, "")
      .replace(/\s+/g, "")
      .replace(/,(?=[}\]])/g, "");
  const imports = (s: string) => (s.match(/^import .*$/gm) ?? []).sort();
  const js = await out.outputs[0].text();
  expect(plain(js)).toBe(plain(COMPILED));
  expect(imports(js)).toEqual(imports(COMPILED));
});

test("a file is known by its path in lower case too, as TypeScript has it on a Mac", () => {
  const of = filesOf("/Users/ada/dicranum/src", ["components/button.tsx", "ui/Big.ts"]);
  expect([
    of("/users/ada/dicranum/src/components/button.tsx"),
    of("/Users/ada/dicranum/src/ui/Big.ts"),
    of("/users/ada/dicranum/src/ui/big.ts"),
    of("/users/ada/other/x.ts"),
  ]).toEqual(["components/button.tsx", "ui/Big.ts", "ui/Big.ts", null]);
});

const component = (members: Export["members"]): Export => ({
  kind: "component",
  file: "components/x",
  sig: "<X>",
  members,
});
const between = (a: Export, b: Export) => diffApi({ X: a }, { X: b })[0];

test("what may break code written before is marked, what cannot is not", () => {
  const was = component({
    title: { type: "string", optional: true },
    size: { type: "() => number" },
  });
  const care = (now: Export["members"]) =>
    between(was, component({ ...was.members, ...now }))?.care;
  expect(care({ more: { type: "string", optional: true } })).toBeUndefined();
  expect(care({ more: { type: "string" } })).toBe(true);
  expect(care({ title: { type: "string" } })).toBe(true);
  expect(care({ title: { type: "Child", optional: true } })).toBeUndefined();
  expect(care({ size: { type: "number | (() => number)" } })).toBe(true); // written another way: not judged
  expect(care({ size: { type: "number | () => number" } })).toBeUndefined();
  expect(care({ size: { type: "() => string" } })).toBe(true);
  expect(between(was, component({ size: was.members!.size })).lines).toEqual([
    { what: "removed", name: "title", was: "string (optional)", care: true },
  ]);
  expect(between(was, was)).toBeUndefined();
  // a type that a page is given back may not even grow
  const type = (t: string): Export => ({
    kind: "type",
    file: "x",
    sig: "interface X",
    members: { a: { type: t } },
  });
  expect(between(type("string"), type("string | null")).care).toBe(true);
});

test("changes are matched with CHANGES.md by whole names, and props are told with their component", () => {
  const api: Api = {
    Tab: component({}),
    Tabs: component({}),
    TabsProps: { kind: "type", file: "x", sig: "interface TabsProps" },
  };
  expect(diffApi({}, api, "`<Tabs>` is new").map((c) => [c.name, c.told])).toEqual([
    ["Tab", false],
    ["Tabs", true],
  ]);
  expect(diffApi(api, {}).every((c) => c.what === "removed" && c.care)).toBe(true);
  expect(
    splitNotes("# x\n\nwords\n\n## 未发布\n\nnew\n\n### more\n\n## 0.1.0 · 2027-01-05\n\nold\n"),
  ).toEqual({ next: "new\n\n### more", "0.1.0": "old" });
  expect(diffVars({ a: "1", b: "2" }, { a: "1", b: "3", c: "4" })).toEqual([
    { what: "changed", name: "b", was: "2", now: "3" },
    { what: "added", name: "c", now: "4" },
  ]);
});

test("two texts are compared word by word, not from the first difference to the last", () => {
  expect(words("Table<R>", "Table<R, A>")).toEqual([
    { text: "Table<R", in: "both" },
    { text: ", A", in: "now" },
    { text: ">", in: "both" },
  ]);
  const was = "<R>(o: Options<R>) => Table<R>",
    now = "<R, A>(o: Options<R, A>) => Table<R, A>",
    bits = words(was, now),
    side = (s: string) =>
      bits
        .filter((b) => b.in !== s)
        .map((b) => b.text)
        .join("");
  expect([side("now"), side("was")]).toEqual([was, now]);
  expect(bits.filter((b) => b.in === "now").map((b) => b.text)).toEqual([", A", ", A", ", A"]);
});

test("every state has a name in Chinese, every page a size", async () => {
  const { code, sizes } = await readCheckout(root);
  expect(
    Object.values(code)
      .flatMap((states) => Object.keys(states))
      .filter((s) => !/\p{Script=Han}/u.test(stateName(s))),
  ).toEqual([]);
  expect(
    PART_PAGES.filter((p) => {
      const size = sizeOf(p);
      return size !== null && !sizes[size];
    }).map((p) => p.id),
  ).toEqual([]);
});

test("a version whose number is written down but has no tag yet is that version already", () => {
  const notes = { next: "", "0.1.0": "words" };
  expect(pending(notes, "0.1.0", ["0.0.0"])).toEqual({
    version: "0.1.0",
    notes: "words",
    pending: true,
  });
  expect(pending({ ...notes, next: "more" }, "0.1.0", ["0.0.0"]).notes).toBe("more\n\nwords");
  expect(pending({ ...notes, next: "more" }, "0.1.0", ["0.0.0", "0.1.0"])).toEqual({
    version: "next",
    notes: "more",
  });
  expect(pending({ next: "more" }, "0.2.0", ["0.1.0"])).toEqual({ version: "next", notes: "more" });
});

test("what CHANGES.md asks to look at, and what the types say, is a list to tick off", () => {
  const notes =
    "Words.\n\n- 要核对：用了 `PageHead` 的页面会改标题。\n  不想要就写 `tabTitle={false}`。\n- `Table` 新增 `answer`。\n\n- 要核对：一行。\n";
  expect(points(notes)).toHaveLength(3);
  expect(lookAt(notes)).toEqual([
    "用了 `PageHead` 的页面会改标题。 不想要就写 `tabTitle={false}`。",
    "一行。",
  ]);
  expect(lookAt("- To check: a page's title.\n")).toEqual(["A page's title."]);
  expect([names("`TableWords`", "Table"), names("`Table`", "Table")]).toEqual([false, true]);
});

test("a component's page for an AI has its props, its states and how it is used", async () => {
  const { api, code, heads, vars, sizes } = await readCheckout(root),
    p = PART_PAGES.find((x) => x.id === "table")!;
  const md = pageForAI(
    p,
    {
      version: "next",
      repo: "R",
      api,
      code,
      heads,
      vars,
      sizes,
      uses: { table: { react: "A", preact: "B", vue: "C", svelte: "D" } },
    } as unknown as SiteData,
    [
      ["DataTable", api.DataTable],
      ["createTable", api.createTable],
    ],
    stateName,
  );
  expect(md).toStartWith("# 数据表格: DataTable\n");
  expect(md).toContain("### <DataTable>");
  expect(md).toContain('| `filters` | `"head" \\| "none"` | `"head"` |');
  expect(md).toContain("### 没有数据\n\n```tsx\n<Orders");
  expect((md.match(/^```/gm) ?? []).length % 2).toBe(0);
});

test("the measurements on the pages are those of bench/README.md and README.md", async () => {
  // a table by its caption: the numbers of each line, the page by hand last as on the pages, without the scripts alone in brackets
  const text = await Bun.file(join(root, "bench/README.md")).text(),
    table = (caption: string) =>
      text
        .split(caption)[1]
        .trim()
        .split("\n\n")[0]
        .split("\n")
        .slice(2)
        .map((l) => {
          const [hand, ...rest] = l.split("|").slice(2, -1).map(Number.parseFloat);
          return [...rest, hand];
        });
  const numbers = (lines: readonly Line[]) => lines.map(([, ...v]) => v as number[]);
  expect(numbers([...ROWS, WHOLE[0], BUNDLES[0], MEMORY])).toEqual(
    table("The keyed table (`rows`):"),
  );
  expect(numbers([...ORDERS, WHOLE[1], BUNDLES[1]])).toEqual(
    table("The page of orders (`orders`):"),
  );
  expect(await Bun.file(join(root, "README.md")).text()).toContain(
    `dicranum ${AGENTS.right} of ${AGENTS.of} with [AGENTS.md](AGENTS.md) to read, Preact ${AGENTS.preact} of ${AGENTS.of} without`,
  );
});

test("every comment and document the site shows is written in both languages", async () => {
  const files = await checkWords(await readCheckout(root), (f) => Bun.file(join(root, f)).text());
  // after a change of one: bun run translate, and write the new lines in the other language
  expect(files.flatMap((f) => f.missing.map((p) => `${f.name}: ${p}`))).toEqual([]);
  expect(files.flatMap((f) => f.gone.map((p) => `${f.name}: ${p}`))).toEqual([]);
});

test("a document is translated piece by piece: its code stays, and its headings keep their addresses", () => {
  const pieces: string[] = [];
  const md = sayMarkdown(
    "# A table\n\nWords\nof two lines.\n\n- one\n\n```ts\nconst a = 1;\n```\n",
    (p) => {
      pieces.push(p);
      return "字";
    },
  );
  expect(pieces).toEqual(["A table", "Words of two lines.", "one"]);
  expect(md).toContain("# 字 {#a-table}\n");
  expect(md).toContain("- 字");
  expect(md).toContain("```ts\nconst a = 1;\n```");
});

test("every file of examples/blocks has a page, takes all it needs from dicranum, and is drawn by app.tsx the way its page says", async () => {
  const at = join(root, "examples/blocks"),
    ids = [...new Bun.Glob("*.tsx").scanSync(at)]
      .map((f) => f.replace(".tsx", ""))
      .filter((id) => id !== "app");
  expect(BLOCK_PAGES.map((b) => b.id).sort()).toEqual(ids.sort());
  const app = await Bun.file(join(at, "app.tsx")).text();
  for (const b of BLOCK_PAGES) {
    const code = await Bun.file(join(at, `${b.id}.tsx`)).text();
    expect([b.id, [...code.matchAll(/ from "([^"]+)"/g)].map((m) => m[1])]).toEqual([
      b.id,
      ["dicranum"],
    ]);
    expect(code).toMatch(/^export default function \w+/m);
    expect(partsIn(code).length).toBeGreaterThan(1);
    const line = app.split("\n").find((l) => l.includes(`import("./${b.id}")`))!;
    expect([b.id, line.includes("whole: true")]).toEqual([b.id, !!b.whole]);
  }
});

test("every page of examples/sets/game can be copied: it is listed, takes all it needs from dicranum, and has the same words in five languages", async () => {
  const at = join(root, "examples/sets/game"),
    files = [...new Bun.Glob("*.tsx").scanSync(at)]
      .map((f) => f.replace(".tsx", ""))
      .filter((f) => f !== "app" && f !== "art");
  expect(GAME_FILES.map(([f]) => f).sort()).toEqual([...files, "input"].sort());
  for (const [, , file] of GAME_PAGES) expect(files).toContain(file);
  for (const file of files) {
    const code = await Bun.file(join(at, `${file}.tsx`)).text(),
      from = [...code.matchAll(/ from "([^"]+)"/g)].map((m) => m[1]!);
    expect([file, from.filter((f) => !/^dicranum(\/game)?$/.test(f))]).toEqual([file, []]);
    const words = ["zh", "en", "fr", "de", "pt"].map((lang) => {
      const its = new RegExp(`^  ${lang}: \\{\\n([^]*?)^  \\}`, "m").exec(code)?.[1] ?? "";
      return [...its.matchAll(/^    (\w+):/gm)].map((m) => m[1]);
    });
    expect([file, words[0]!.length > 0]).toEqual([file, true]);
    for (const its of words) expect([file, its]).toEqual([file, words[0]]);
  }
});
