/**
 * The parts of dicranum/react, dicranum/preact, dicranum/vue and dicranum/svelte on a server, where there is no page. test/chrome/frameworks.tsx takes such HTML over. Each in a process of its
 * own: React and Vue keep what they are loaded in, and the DOM tests load them with a document.
 */
import { expect, test } from "bun:test";
import { join } from "node:path";

const build = JSON.stringify(join(import.meta.dir, "../examples/frameworks/build.ts"));
for (const name of ["react", "preact", "vue", "svelte"] as const)
  test(`${name}: a server writes the rows, the words of cells the page draws, the chart and the fields`, async () => {
    const run = Bun.spawn(
      [
        process.execPath,
        "-e",
        `import { writeApp } from ${build}; console.log(await writeApp("${name}"));`,
      ],
      { cwd: join(import.meta.dir, ".."), stderr: "pipe" },
    );
    const [html, said] = await Promise.all([
        new Response(run.stdout).text(),
        new Response(run.stderr).text(),
      ]),
      text = html
        .replace(/<!--.*?-->/g, "")
        .replace(/<[^>]*>/g, "|")
        .replace(/\|+/g, "|");
    expect(said).toBe("");
    expect(html.match(/type="checkbox"/g)!.length).toBe(9);
    // the page's own cell cannot be written: the value of its column stands there
    expect(text).toMatch(/\|(open|paid|shipped|refunded)\|\$\d+\.\d\d\|/);
    expect(html).toContain("cht-line");
    expect(text).toContain("1–8 of 300");
  });

test("dicranum/preact leaves the page's other elements as Preact writes them", async () => {
  // preact/compat, once loaded, moves class behind the other attributes of every element
  const run = Bun.spawn(
    [
      process.execPath,
      "-e",
      `import "./src/preact"; import { h } from "preact"; console.log(Object.keys(h("a", { class: "x", href: "/" }).props).join());`,
    ],
    { cwd: join(import.meta.dir, ".."), stderr: "pipe" },
  );
  expect(await new Response(run.stdout).text()).toBe("class,href\n");
});
