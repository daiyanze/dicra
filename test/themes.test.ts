/**
 * The styles are rotalacss's, whose own tests hold the rules of a theme. Here: that they and the components still fit together, and that THEMES.md
 * says what rotalacss's does.
 */
import { expect, test } from "bun:test";
import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";

const src = join(import.meta.dir, "../src"),
  kit = join(import.meta.dir, "../node_modules/rotalacss");

test("src/shapes and src/themes lead to rotalacss", () => {
  // a checkout without links (git on Windows, core.symlinks off) has a text file there
  for (const dir of ["shapes", "themes"])
    expect([dir, existsSync(join(src, dir, dir === "shapes" ? "all.css" : "soft.css"))]).toEqual([
      dir,
      true,
    ]);
});

test("THEMES.md names the variables that rotalacss has", async () => {
  const tables = async (file: string) =>
    [
      ...new Set(
        (await Bun.file(file).text()).split("## For everything")[1].match(/`--[a-z0-9-]+`/g),
      ),
    ].sort();
  expect(await tables(join(src, "../THEMES.md"))).toEqual(await tables(join(kit, "THEMES.md")));
});

test("shapes/data.css has all that the table, the filters and the charts draw", async () => {
  const shapes = Object.fromEntries(
    await Promise.all(
      readdirSync(join(src, "shapes")).map(
        async (f) =>
          [f.replace(".css", ""), await Bun.file(join(src, "shapes", f)).text()] as const,
      ),
    ),
  );
  const data = [...shapes.data.matchAll(/@import "\.\/(.+)\.css"/g)].map((m) => m[1]),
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
