/** The gallery shows every component there is: one that is added to src/index.ts without a part in examples/gallery fails here. */
import { expect, test } from "bun:test";
import { join } from "node:path";

const read = (path: string) => Bun.file(join(import.meta.dir, "..", path)).text();

test("every component that index.ts exports is in the gallery, and in AGENTS.md", async () => {
  const names = [
    ...(await read("src/index.ts")).matchAll(/export \{([^}]*)\} from "\.\/components\//g),
  ]
    .flatMap((m) => m[1].split(",").map((s) => s.trim()))
    .filter((s) => /^[A-Z]/.test(s));
  const shown =
      (await read("examples/gallery/parts.tsx")) + (await read("examples/gallery/app.tsx")),
    told = await read("AGENTS.md");
  expect(names.length).toBeGreaterThan(20);
  expect(names.filter((n) => !new RegExp(`<${n}[\\s>]`).test(shown))).toEqual([]);
  expect(names.filter((n) => !told.includes(`<${n}`))).toEqual([]);
});
