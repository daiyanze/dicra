/**
 * dicranum's table in React, Preact, Vue and Svelte, with cells the page draws: how long another page takes. bun bench/cells/run.ts [rounds] [names...].
 * CHROME names another browser. Each step is timed until the rows are right, once with scripts alone and once with styles and layout; painting
 * is not in it. After the last page every row is looked at: its cells have to be its own.
 */
import { join } from "node:path";
import { sveltePlugin } from "../../examples/frameworks/svelte/plugin";
import { shortPlugin, takeover } from "../../scripts/short";
import { KINDS } from "./page";

const [rounds = "15", ...names] = process.argv.slice(2),
  NAMES = names.length ? names : ["react", "preact", "vue", "svelte"],
  short = await shortPlugin(),
  source: Record<string, string> = {};
for (const name of NAMES) {
  const built = await Bun.build({
    entrypoints: [
      join(import.meta.dir, `${name}.${name === "vue" || name === "svelte" ? "ts" : "tsx"}`),
    ],
    target: "browser",
    conditions: ["browser", "production"],
    format: "iife",
    minify: true,
    define: {
      "process.env.NODE_ENV": '"production"',
      __VUE_OPTIONS_API__: "false",
      __VUE_PROD_DEVTOOLS__: "false",
      __VUE_PROD_HYDRATION_MISMATCH_DETAILS__: "false",
    },
    plugins: [sveltePlugin(), short, takeover],
  });
  source[name] = await built.outputs[0].text();
}
const css = await Bun.build({ entrypoints: [join(import.meta.dir, "../../src/shapes/data.css")] }),
  style = await css.outputs[0].text();
type Times = Record<string, [number, number]> & { error?: string };
let done!: (r: Times) => void;
const server = Bun.serve({
  port: 0,
  async fetch(r) {
    const path = new URL(r.url).pathname.slice(1),
      // isolated pages get a clock of 5 microseconds
      headers = {
        "Cross-Origin-Opener-Policy": "same-origin",
        "Cross-Origin-Embedder-Policy": "require-corp",
      };
    if (path === "done") {
      done((await r.json()) as Times);
      return new Response();
    }
    if (path.endsWith(".js"))
      return new Response(source[path.slice(0, -3)], {
        headers: { ...headers, "content-type": "text/javascript" },
      });
    return new Response(
      `<!DOCTYPE html><meta charset="utf-8"><style>${style}</style><body><script src="/${path}.js"></script>`,
      { headers: { ...headers, "content-type": "text/html" } },
    );
  },
});
const all: Record<string, Times> = {};
for (const name of NAMES) {
  const answer = new Promise<Times>((ok) => (done = ok)),
    chrome = Bun.spawn(
      [
        process.env.CHROME ?? "google-chrome",
        "--headless=new",
        "--no-sandbox",
        "--disable-gpu",
        "--no-first-run",
        "--js-flags=--expose-gc",
        `--user-data-dir=/tmp/bench-${Date.now()}`,
        "--remote-debugging-port=0",
        `${server.url.href}${name}?rounds=${rounds}`,
      ],
      { stdout: "ignore", stderr: "ignore" },
    );
  all[name] = await Promise.race([
    answer,
    Bun.sleep(300_000).then(() => ({ error: "no answer in 5 minutes" }) as unknown as Times),
  ]);
  chrome.kill();
  if (all[name].error) throw new Error(`${name}: ${all[name].error}`);
}
await server.stop(true);
console.log(`| | rows | ${NAMES.flatMap((n) => KINDS.map((k) => `${n}, ${k}`)).join(" | ")} |`);
console.log(`| --- | ---: |${" ---: |".repeat(NAMES.length * KINDS.length)}`);
for (const step of ["open", "next page"])
  for (const size of [50, 200])
    console.log(
      `| ${step} | ${size} | ${NAMES.flatMap((n) =>
        KINDS.map((k) => {
          const [js, both] = all[n][`${step}|${size}|${k}`];
          return `${both.toFixed(1)} (${js.toFixed(1)})`;
        }),
      ).join(" | ")} |`,
    );
process.exit(0);
