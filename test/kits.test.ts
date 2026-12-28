/** The samples in KITS.md are the files that test:package checks and uses (test/install/kits-*), word for word. */
import { expect, test } from "bun:test";
import { join } from "node:path";

test("every sample of kits-react and kits-vue stands in KITS.md as it is", async () => {
  const doc = await Bun.file(join(import.meta.dir, "../KITS.md")).text(),
    files = [...new Bun.Glob("kits-*/src/uses/*").scanSync(join(import.meta.dir, "install"))];
  expect(files.length).toBe(9);
  const missing: string[] = [];
  for (const f of files)
    if (!doc.includes((await Bun.file(join(import.meta.dir, "install", f)).text()).trimEnd()))
      missing.push(f);
  expect(missing).toEqual([]);
});
