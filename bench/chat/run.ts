/**
 * One more word in a long talk, in dicranum, React, Preact, Vue and Svelte: bun bench/chat/run.ts [words] [names...]. CHROME names another browser.
 * A word is timed from when it comes until it is drawn, once with scripts alone and once with styles and layout; painting and the wait for the
 * next frame are not in it. "react?memo" and "preact?memo" draw a message again only when it changed.
 */
import { join } from "node:path";
import { sveltePlugin } from "../../examples/frameworks/svelte/plugin";
import { shortPlugin, takeover } from "../../scripts/short";
import { CASES } from "./page";

const [words = "60", ...names] = process.argv.slice(2),
  NAMES = names.length
    ? names
    : ["dicranum", "react", "react?memo", "preact", "preact?memo", "vue", "svelte"],
  short = await shortPlugin(),
  source: Record<string, string> = {};
for (const name of new Set(NAMES.map((n) => n.split("?")[0]))) {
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
const css = await Bun.build({ entrypoints: [join(import.meta.dir, "../../src/shapes/ai.css")] }),
  style = await css.outputs[0].text();
type Times = Record<string, number[]> & { error?: string };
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
        `--user-data-dir=/tmp/bench-${Date.now()}`,
        "--remote-debugging-port=0",
        `${server.url.href}${name}${name.includes("?") ? "&" : "?"}words=${words}`,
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
console.log(`| messages | the answer, characters | ${NAMES.join(" | ")} |`);
console.log(`| ---: | ---: |${" ---: |".repeat(NAMES.length)}`);
for (const [what, of] of [
  ["one more word", ([, js, both]: number[]) => `${both.toFixed(1)} (${js.toFixed(1)})`],
  ["the slowest word", (t: number[]) => t[3].toFixed(1)],
  ["to open it", (t: number[]) => t[0].toFixed(0)],
] as const) {
  console.log(`| ${what} | |${" |".repeat(NAMES.length)}`);
  for (const [n, long] of CASES)
    console.log(`| ${n} | ${long} | ${NAMES.map((x) => of(all[x][`${n} ${long}`])).join(" | ")} |`);
}
process.exit(0);
