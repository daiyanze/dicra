/** What an app that installs dicra from npm relies on, and this repository alone would not notice. */
import { expect, test } from "bun:test";
import { join } from "node:path";
import { splitNotes } from "../site/diff";

const root = join(import.meta.dir, "..");

test("every file with JSX says that it is dicra's: a bundler does not read a tsconfig.json for what is in node_modules, and takes React's. Two comments: in one, TypeScript passes over the second", async () => {
  const files = [...new Bun.Glob("**/*.tsx").scanSync(join(root, "src"))],
    without: string[] = [];
  expect(files.length).toBeGreaterThan(5);
  for (const f of files)
    if (
      !(await Bun.file(join(root, "src", f)).text()).includes(
        "/** @jsxRuntime automatic */\n/** @jsxImportSource dicra */\n",
      )
    )
      without.push(f);
  expect(without).toEqual([]);
});

test("the version in package.json has its words in CHANGES.md", async () => {
  const { version } = (await Bun.file(join(root, "package.json")).json()) as { version: string };
  expect(splitNotes(await Bun.file(join(root, "CHANGES.md")).text())[version]).toBeTruthy();
});
