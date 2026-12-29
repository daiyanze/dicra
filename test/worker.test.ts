/** Cloudflare's builder bundles a Worker with the conditions workerd, worker and browser. It is a server: dicranum/react and the others must write HTML there. */
import { expect, test } from "bun:test";
import { join } from "node:path";

const built = async (conditions: string[]) => {
  const made = await Bun.build({
    entrypoints: [join(import.meta.dir, "../src/frameworks/hooks.ts")],
    target: "browser",
    conditions,
  });
  return await made.outputs[0].text();
};
test("a Worker gets what writes HTML, a browser does not", async () => {
  expect(await built(["workerd", "worker"])).toContain("function renderToString");
  expect(await built([])).not.toContain("function renderToString");
});
