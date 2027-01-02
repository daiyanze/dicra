/** The gallery shows every component there is: one that is added to src/index.ts without a part in examples/gallery fails here. */
import { expect, test } from "bun:test";
import { readdirSync } from "node:fs";
import { join } from "node:path";

const read = (path: string) => Bun.file(join(import.meta.dir, "..", path)).text();

test("every component that index.ts or game.ts exports is in the gallery, and told about in agents/, in the page AGENTS.md names for it", async () => {
  const names = [
    ...((await read("src/index.ts")) + (await read("src/game.ts"))).matchAll(
      /export \{([^}]*)\} from "\.\/components\//g,
    ),
  ]
    .flatMap((m) => m[1].split(",").map((s) => s.trim()))
    .filter((s) => /^[A-Z]/.test(s));
  const shown =
      (await read("examples/gallery/parts.tsx")) + (await read("examples/gallery/app.tsx")),
    index = await read("AGENTS.md"),
    pages = Object.fromEntries(
      await Promise.all(
        [...index.matchAll(/^\| (.+) \| \[(agents\/.+\.md)\]\(\2\) \|$/gm)].map(
          async ([, row, file]) => [file, { row, text: await read(file) }] as const,
        ),
      ),
    );
  // the row of agents/game.md names its entry, not each of its parts: they are only for games
  const games = await read("src/game.ts");
  const told = (n: string) =>
    (pages["agents/game.md"]!.row.includes("dicranum/game") &&
      new RegExp(`\\b${n}\\b`).test(games) &&
      pages["agents/game.md"]!.text.includes(`<${n}`)) ||
    Object.values(pages).some((p) => p.row.includes(`<${n}>`) && p.text.includes(`<${n}`));
  expect(Object.keys(pages).sort()).toEqual(
    readdirSync(join(import.meta.dir, "../agents"))
      .map((f) => `agents/${f}`)
      .sort(),
  );
  // read whole for every task: what only one kind of page needs goes in agents/
  expect(index.length).toBeLessThan(18_000);
  expect(names.length).toBeGreaterThan(20);
  expect(names.filter((n) => !new RegExp(`<${n}[\\s>]`).test(shown))).toEqual([]);
  expect(names.filter((n) => !told(n))).toEqual([]);
});
