/** The documentation site: what it reads from the source, what it finds between two versions, and that every component has a page. */
import { expect, test } from "bun:test";
import { join } from "node:path";
import { diffApi, diffVars, splitNotes } from "../site/diff";
import { between as words } from "../site/words";
import type { Api, Export } from "../site/model";
import { FACES, PART_PAGES, stateName } from "../site/parts";
import { filesOf, readCheckout } from "../site/read";

const root = join(import.meta.dir, "..");

test("every file of components, and every part of the gallery, is on a page", async () => {
  const paged = PART_PAGES.flatMap((p) => p.files), files = [...new Bun.Glob("*.tsx").scanSync(join(root, "src/components"))].map((f) => `components/${f.replace(".tsx", "")}`);
  expect(files.filter((f) => !paged.includes(f))).toEqual([]);
  const parts = [...(await Bun.file(join(root, "examples/gallery/parts.tsx")).text()).matchAll(/^ {2}\{ id: "([\w-]+)"/gm)].map((m) => m[1]);
  expect(parts.length).toBeGreaterThan(5);
  expect(parts.filter((id) => !PART_PAGES.some((p) => p.id === id))).toEqual([]);
});

test("a checkout is read: props with their types, defaults and words, the code of a state, the variables", async () => {
  const { api, code, vars, sizes } = await readCheckout(root);
  expect(api.Button.kind).toBe("component");
  expect(api.Button.html).toBe(true);
  expect(api.Button.members!.kind).toEqual({ type: `"main" | "danger" | "quiet"`, optional: true, doc: expect.stringContaining("the one thing to do here") });
  expect(Object.keys(api.Button.members!)).not.toContain("onClick"); // those of <button> are not listed one by one
  expect(api.DataTable.members!.filters.first).toBe(`"head"`);
  expect(api.signal).toMatchObject({ kind: "function", file: "reactive" });
  expect(api.TableOptions.members!.columns.optional).toBeUndefined();
  expect(code.button.kinds.code).toStartWith("<Row>");
  expect(code.filters["of a table, and the ones that are on"].uses).toContain("function Filtered()");
  expect(vars.button).toContain("--btn-bg");
  expect(sizes.everything).toBeGreaterThan(0);
  // each export that a page names is there
  expect(PART_PAGES.flatMap((p) => p.also ?? []).filter((n) => !api[n])).toEqual([]);
  expect(PART_PAGES.flatMap((p) => p.shapes).filter((s) => !vars[s])).toEqual([]);
});

test("a file is known by its path in lower case too, as TypeScript has it on a Mac", () => {
  const of = filesOf("/Users/ada/dicra/src", ["components/button.tsx", "ui/Big.ts"]);
  expect([of("/users/ada/dicra/src/components/button.tsx"), of("/Users/ada/dicra/src/ui/Big.ts"), of("/users/ada/dicra/src/ui/big.ts"), of("/users/ada/other/x.ts")]).toEqual(["components/button.tsx", "ui/Big.ts", "ui/Big.ts", null]);
});

const component = (members: Export["members"]): Export => ({ kind: "component", file: "components/x", sig: "<X>", members });
const between = (a: Export, b: Export) => diffApi({ X: a }, { X: b })[0];

test("what may break code written before is marked, what cannot is not", () => {
  const was = component({ title: { type: "string", optional: true }, size: { type: "() => number" } });
  const care = (now: Export["members"]) => between(was, component({ ...was.members, ...now }))?.care;
  expect(care({ more: { type: "string", optional: true } })).toBeUndefined();
  expect(care({ more: { type: "string" } })).toBe(true);
  expect(care({ title: { type: "string" } })).toBe(true);
  expect(care({ title: { type: "Child", optional: true } })).toBeUndefined();
  expect(care({ size: { type: "number | (() => number)" } })).toBe(true); // written another way: not judged
  expect(care({ size: { type: "number | () => number" } })).toBeUndefined();
  expect(care({ size: { type: "() => string" } })).toBe(true);
  expect(between(was, component({ size: was.members!.size })).lines).toEqual([{ what: "removed", name: "title", was: "string（可不写）", care: true }]);
  expect(between(was, was)).toBeUndefined();
  // a type that a page is given back may not even grow
  const type = (t: string): Export => ({ kind: "type", file: "x", sig: "interface X", members: { a: { type: t } } });
  expect(between(type("string"), type("string | null")).care).toBe(true);
});

test("changes are matched with CHANGES.md by whole names, and props are told with their component", () => {
  const api: Api = { Tab: component({}), Tabs: component({}), TabsProps: { kind: "type", file: "x", sig: "interface TabsProps" } };
  expect(diffApi({}, api, "`<Tabs>` is new").map((c) => [c.name, c.told])).toEqual([["Tab", false], ["Tabs", true]]);
  expect(diffApi(api, {}).every((c) => c.what === "removed" && c.care)).toBe(true);
  expect(splitNotes("# x\n\nwords\n\n## 未发布\n\nnew\n\n### more\n\n## 0.1.0 · 2027-01-05\n\nold\n")).toEqual({ next: "new\n\n### more", "0.1.0": "old" });
  expect(diffVars({ a: "1", b: "2" }, { a: "1", b: "3", c: "4" })).toEqual([{ what: "changed", name: "b", was: "2", now: "3" }, { what: "added", name: "c", now: "4" }]);
});

test("two texts are compared word by word, not from the first difference to the last", () => {
  expect(words("Table<R>", "Table<R, A>")).toEqual([{ text: "Table<R", in: "both" }, { text: ", A", in: "now" }, { text: ">", in: "both" }]);
  const was = "<R>(o: Options<R>) => Table<R>", now = "<R, A>(o: Options<R, A>) => Table<R, A>", bits = words(was, now), side = (s: string) => bits.filter((b) => b.in !== s).map((b) => b.text).join("");
  expect([side("now"), side("was")]).toEqual([was, now]);
  expect(bits.filter((b) => b.in === "now").map((b) => b.text)).toEqual([", A", ", A", ", A"]);
});

test("the first page shows states that are there, and every state has a name in Chinese", async () => {
  const { code, sizes } = await readCheckout(root);
  expect(FACES.flatMap((f) => f.states.filter((s) => !code[f.id]?.[s]))).toEqual([]);
  expect(Object.values(code).flatMap((states) => Object.keys(states)).filter((s) => stateName(s) === s)).toEqual([]);
  expect(PART_PAGES.filter((p) => !sizes[p.size]).map((p) => p.id)).toEqual([]);
});
