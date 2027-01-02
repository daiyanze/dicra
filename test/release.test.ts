/** Which version a push publishes: scripts/release.ts. */
import { expect, test } from "bun:test";
import { release, releaseNotes } from "../scripts/release";

const done = "# 更改\n\n## 0.2.0 · 2027-01-05\n\n- b\n\n## 0.1.0 · 2026-12-29\n\n- a\n",
  open = done.replace("## 0.2.0 · 2027-01-05", "## 未发布");

test("develop: a preview above the last version and below the next", () => {
  const is = release("develop", "0.1.0", ["0.0.0-stage", "0.1.0"], open, 12)!;
  expect(is).toEqual({ version: "0.1.1-preview.12", tag: "preview" });
  expect(Bun.semver.order(is.version, "0.1.0")).toBe(1);
  expect(Bun.semver.order(is.version, "0.1.1")).toBe(-1);
  expect(Bun.semver.order(is.version, "0.1.1-preview.9")).toBe(1);
  // the next number is already written down
  expect(release("develop", "0.2.0", ["0.1.0"], done, 13)?.version).toBe("0.2.0-preview.13");
  // the same run once more
  expect(release("develop", "0.1.0", ["0.1.0", "0.1.1-preview.12"], open, 12)).toBeNull();
});

test("main: the version in package.json, once", () => {
  expect(release("main", "0.2.0", ["0.1.0", "0.2.0-preview.13"], done, 14)).toEqual({
    version: "0.2.0",
    tag: "latest",
  });
  expect(release("main", "0.2.0", ["0.2.0"], done, 15)).toBeNull();
  // a heading with nothing under it yet
  const empty = done.replace("## 0.2.0", "## 未发布\n\n## 0.2.0");
  expect(release("main", "0.2.0", [], empty, 16)?.version).toBe("0.2.0");
});

test("main: changes without a version, and a version without words, stop it", () => {
  expect(() => release("main", "0.1.0", ["0.1.0"], open, 1)).toThrow("未发布");
  expect(() => release("main", "0.3.0", ["0.1.0"], done, 1)).toThrow("no words for 0.3.0");
  expect(() => release("main", "0.3.0-beta", [], done, 1)).toThrow("plain version");
  expect(() => release("claude/x", "0.2.0", [], done, 1)).toThrow("nothing is published");
});

test("the GitHub release has the words of its own version", () => {
  const said = releaseNotes(done, "0.2.0", "https://x.dev/");
  expect(said).toStartWith("- b\n\n---\n");
  expect(said).toContain("https://x.dev/en/#/changes/0.2.0");
  expect(said).not.toContain("- a");
});
