/** What an app that installs dicranum from npm relies on, and this repository alone would not notice. */
import { expect, test } from "bun:test";
import { join } from "node:path";
import { calls, short, unnumbered } from "../scripts/short";
import { splitNotes } from "../site/diff";

const root = join(import.meta.dir, "..");

test("every file with JSX says that it is dicranum's: a bundler does not read a tsconfig.json for what is in node_modules, and takes React's. Two comments: in one, TypeScript passes over the second", async () => {
  const files = [...new Bun.Glob("**/*.tsx").scanSync(join(root, "src"))],
    without: string[] = [];
  expect(files.length).toBeGreaterThan(5);
  for (const f of files)
    if (
      !(await Bun.file(join(root, "src", f)).text()).includes(
        "/** @jsxRuntime automatic */\n/** @jsxImportSource dicranum */\n",
      )
    )
      without.push(f);
  expect(without).toEqual([]);
});

test("the version in package.json has its words in CHANGES.md", async () => {
  const { version } = (await Bun.file(join(root, "package.json")).json()) as { version: string };
  expect(splitNotes(await Bun.file(join(root, "CHANGES.md")).text())[version]).toBeTruthy();
});

test("every error has its number in ERRORS.md: bun scripts/short.ts --write gives new ones theirs", async () => {
  expect(await unnumbered()).toEqual([]);
});

test("for production an error is its number, and a warning is nothing", () => {
  const code =
    'if (!x) throw oops(`"${f(")")}" is not ${a ? "a" : `b${1}`}: it\'s wrong.`); // oops("no")\nif (y) warn("(careful");\nnext();';
  expect(calls(code).map((c) => c.says)).toContain('"…" is not …: it\'s wrong.');
  expect(
    short("x.ts", code.replace(' // oops("no")', ""), new Map([['"…" is not …: it\'s wrong.', 7]])),
  ).toBe("if (!x) throw oops(7);\nif (y) void 0;\nnext();");
});
