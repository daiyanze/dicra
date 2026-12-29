/**
 * The same two pages written with dicranum, React, Preact and Vue, and by hand: how long each step takes, how much memory rows hold and how
 * big the bundles are. bun bench/frameworks/run.ts [rounds] [--json file]. CHROME names another browser.
 *
 * Every round opens each page anew in a tab of its own, in another order, warms it up and then takes 5 times of each step. A step is a real
 * click() or input event. Two times are taken: when the scripts are done (with what the framework put off to a microtask), and when the
 * browser has also worked out styles and layout. Painting is not in them: the pages are the same, so it is too. That they are the same is
 * checked: after every step the table has to be what the page written by hand has.
 */
import { join } from "node:path";
import type { BunPlugin } from "bun";
import { compileScript, parse } from "vue/compiler-sfc";
import { shortPlugin, takeover } from "../../scripts/short";

const args = process.argv.slice(2),
  json = args.includes("--json") ? args.splice(args.indexOf("--json"), 2)[1] : undefined,
  rounds = Number(args[0] ?? 6);
const NAMES = ["vanilla", "dicranum", "react", "preact", "vue"] as const;
type Name = (typeof NAMES)[number];
type Page = "rows" | "orders";

const vuePlugin: BunPlugin = {
  name: "vue",
  setup(b) {
    b.onLoad({ filter: /\.vue$/ }, async ({ path }) => {
      const { descriptor, errors } = parse(await Bun.file(path).text(), { filename: path });
      if (errors.length) throw errors[0];
      const { content } = compileScript(descriptor, {
        id: path,
        inlineTemplate: true,
        isProd: true,
      });
      return { contents: content, loader: "ts" };
    });
  },
};
const short = await shortPlugin();
const bundle = async (file: string) => {
  const built = await Bun.build({
    entrypoints: [join(import.meta.dir, file)],
    target: "browser",
    format: "iife",
    minify: true,
    define: {
      "process.env.NODE_ENV": '"production"',
      __VUE_OPTIONS_API__: "false",
      __VUE_PROD_DEVTOOLS__: "false",
      __VUE_PROD_HYDRATION_MISMATCH_DETAILS__: "false",
    },
    jsx: { runtime: "automatic", importSource: "dicranum", development: false },
    plugins: [vuePlugin, short, takeover],
  });
  return built.outputs[0].text();
};
const source: Record<string, string> = { data: await bundle("data.ts") };
for (const page of ["rows", "orders"] as const)
  for (const name of NAMES)
    source[`${page}/${name}`] = await bundle(
      `${page}/${name}.${name === "vanilla" || name === "vue" ? "ts" : "tsx"}`,
    );

const CSS = `body{font:14px sans-serif;margin:8px}table{border-collapse:collapse;width:100%}td,th{padding:6px;border-top:1px solid #ddd;text-align:left}
.n{text-align:right}.rest{width:50%}.danger{background:#fdd}.tag{padding:1px 6px;border-radius:4px;background:#eee}.paid{background:#cfc}.x::before{content:"x"}`;
const server = Bun.serve({
  port: 0,
  fetch(r) {
    // isolated pages get a clock of 5 microseconds
    const headers = {
        "Cross-Origin-Opener-Policy": "same-origin",
        "Cross-Origin-Embedder-Policy": "require-corp",
      },
      path = new URL(r.url).pathname.slice(1);
    if (source[path])
      return new Response(source[path], {
        headers: { ...headers, "content-type": "text/javascript" },
      });
    return new Response(
      `<!DOCTYPE html><meta charset="utf-8"><style>${CSS}</style><div id="main"></div>`,
      { headers: { ...headers, "content-type": "text/html" } },
    );
  },
});

const chrome = Bun.spawn(
  [
    process.env.CHROME ?? "google-chrome",
    "--headless=new",
    "--no-sandbox",
    "--disable-gpu",
    "--no-first-run",
    "--js-flags=--expose-gc",
    "--window-size=1200,800",
    `--user-data-dir=/tmp/bench-${Date.now()}`,
    "--remote-debugging-port=0",
    "about:blank",
  ],
  { stdout: "ignore", stderr: "pipe" },
);
let log = "",
  ws = "";
for await (const x of chrome.stderr) {
  log += new TextDecoder().decode(x);
  ws = /ws:\/\/\S+/.exec(log)?.[0] ?? "";
  if (ws) break;
}
const socket = new WebSocket(ws),
  waits = new Map<number, (m: { result?: any; error?: { message: string } }) => void>();
await new Promise((ok) => (socket.onopen = ok));
socket.onmessage = (e) => {
  const m = JSON.parse(String(e.data));
  waits.get(m.id)?.(m);
  waits.delete(m.id);
};
let id = 0;
const send = (method: string, params = {}, sessionId?: string) =>
  new Promise<any>((ok, no) => {
    waits.set(++id, (m) =>
      m.error ? no(new Error(`${method}: ${m.error.message}`)) : ok(m.result),
    );
    socket.send(JSON.stringify({ id, method, params, sessionId }));
  });

/** What runs in the page. */
const inPage = `
  const times = {}, seen = [];
  const task = () => new Promise((ok) => { const c = new MessageChannel(); c.port1.onmessage = () => ok(performance.now()); c.port2.postMessage(0); });
  const $ = (s) => document.querySelector(s);
  // the table as a reader has it: frameworks may write an empty class or not, and a field's attributes in another order
  const now = () => ($("#count")?.textContent ?? "") + [...document.querySelectorAll("tbody input")].map((x) => +x.checked).join("") + $("tbody").innerHTML.replace(/<!--.*?-->|<input[^>]*>| class=""/g, "");
  const hash = (s) => { let h = 0; for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h + ":" + s.length; };
  const click = (s) => () => $(s).click();
  const cell = (row, s) => () => $("tbody").children[row].querySelector(s).click();
  const type = (v) => () => { const f = $("#word"); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(f, v); f.dispatchEvent(new Event("input", { bubbles: true })); };
  // every framework here has drawn by the end of the microtasks a step leaves behind; the browser cannot draw in between. The table is read at
  // once, before the next task, so one that drew later would be caught
  const step = async (name, act) => {
    gc(); document.body.offsetHeight; await task(); await task();
    const a = performance.now(); act(); for (let i = 0; i < 10; i++) await null; const b = performance.now(); document.body.offsetHeight; const c = performance.now();
    (times[name] ??= []).push([b - a, c - a]); seen.push([name, hash(now())]);
    await task();
  };
  const rest = async (act) => { act(); await task(); };
  const open = async (path) => {
    const code = await (await fetch("/" + path)).text(), s = document.createElement("script"); s.textContent = code;
    gc(); await task(); await task();
    const a = performance.now(); document.body.append(s); while (!$("table")) await task(); const b = performance.now(); document.body.offsetHeight; const c = performance.now();
    times["open the page"] = [[b - a, c - a]];
  };
  const ROUND = {
    rows: async () => {
      await rest(click("#clear"));
      await step("create 1,000 rows", click("#run"));
      await step("replace 1,000 rows", click("#run"));
      await step("change every 10th row", click("#update"));
      await rest(cell(5, "a"));
      await step("select a row", cell(50, "a"));
      await step("swap two rows", click("#swap"));
      await step("remove a row", cell(20, "td:nth-child(3) a"));
      await step("append 1,000 rows", click("#add"));
      await rest(click("#run"));
      await step("clear 1,000 rows", click("#clear"));
    },
    orders: async () => {
      await rest(type("")); await rest(click("#by-id"));
      await step("10 prices change", click("#tick"));
      await step("pick a row", cell(3, "input"));
      await step("next page", click("#next"));
      await rest(click("#by-id"));
      prepare();
      await step("read all again", click("#refetch"));
      await step("sort by customer", click("#by-customer"));
      await rest(click("#by-id"));
      await step("search", type("kim"));
    },
  };
  const LOTS = async () => { await rest(click("#clear")); await step("create 10,000 rows", click("#runlots")); };
`;

type Times = Record<string, [number, number][]>;
const all: Record<Page, Record<string, Times>> = { rows: {}, orders: {} },
  memory: Record<string, number[]> = {},
  tables: Record<string, string> = {};
const visit = async (page: Page, name: Name) => {
  const { targetId } = await send("Target.createTarget", { url: "about:blank" }),
    { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });
  const run = async (expression: string) => {
    const r = await send(
      "Runtime.evaluate",
      { expression, awaitPromise: true, returnByValue: true },
      sessionId,
    );
    if (r.exceptionDetails)
      throw new Error(`${page}/${name}: ${JSON.stringify(r.exceptionDetails.exception)}`);
    return r.result.value;
  };
  const heap = async () => {
    await send("HeapProfiler.collectGarbage", {}, sessionId);
    return (await send("Runtime.getHeapUsage", {}, sessionId)).usedSize as number;
  };
  await send("Page.enable", {}, sessionId);
  await send("Page.navigate", { url: server.url.href }, sessionId);
  while (!(await run(`document.readyState === "complete" && !!document.querySelector("#main")`)))
    await Bun.sleep(20);
  await run(`(async () => { (0, eval)(await (await fetch("/data")).text()); })()`);
  await run(inPage.replace(/^ {2}const /gm, "  var "));
  await run(`open(${JSON.stringify(`${page}/${name}`)})`);
  // 5 times to warm up, 5 that count
  let got: Times = await run(`(async () => {
    const first = times; times = {}; for (let i = 0; i < 5; i++) await ROUND.${page}();
    times = {}; for (let i = 0; i < 5; i++) await ROUND.${page}();
    return { ...first, ...times }; })()`);
  if (page === "rows") {
    await run(`rest(click("#clear"))`);
    const before = await heap();
    got = await run(
      `(async () => { times = {}; await LOTS(); await LOTS(); return times; })()`,
    ).then((lots) => ({ ...got, ...lots }));
    (memory[name] ??= []).push((await heap()) - before);
  }
  const table = JSON.stringify(await run("seen"));
  tables[page] ??= table;
  if (tables[page] !== table) {
    const [a, b] = [JSON.parse(tables[page]), JSON.parse(table)],
      i = a.findIndex((x: string[], i: number) => x[1] !== b[i]?.[1]);
    throw new Error(`${page}/${name} does not show the same table after "${a[i]}": ${b[i]}`);
  }
  for (const [k, v] of Object.entries(got)) ((all[page][name] ??= {})[k] ??= []).push(...v);
  await send("Target.closeTarget", { targetId });
};

try {
  for (const page of ["rows", "orders"] as const)
    for (let i = 0; i < rounds; i++)
      // the page by hand goes first in the first round: the others are held against it
      for (const name of i ? [...NAMES].sort(() => Math.random() - 0.5) : NAMES)
        await visit(page, name);
} finally {
  chrome.kill();
  await server.stop(true);
}

const middle = (v: number[]) => [...v].sort((a, b) => a - b)[v.length >> 1],
  show = (n: number) => (n < 10 ? n.toFixed(2) : n.toFixed(1)),
  out: Record<string, unknown> = {};
for (const page of ["rows", "orders"] as const) {
  const steps = Object.keys(all[page].vanilla),
    ratios: Record<string, [number, number][]> = {},
    result: Record<string, Record<string, [number, number]>> = {};
  console.log(`\n### ${page}: ms to styles and layout done (scripts alone)\n`);
  console.log(`| | ${NAMES.join(" | ")} |\n| --- |${" ---: |".repeat(NAMES.length)}`);
  for (const s of steps) {
    const m = NAMES.map((n) => [0, 1].map((k) => middle(all[page][n][s].map((t) => t[k]))));
    NAMES.forEach((n, i) => {
      (ratios[n] ??= []).push([m[i][0] / m[0][0], m[i][1] / m[0][1]]);
      (result[s] ??= {})[n] = [m[i][0], m[i][1]];
    });
    console.log(`| ${s} | ${m.map(([js, both]) => `${show(both)} (${show(js)})`).join(" | ")} |`);
  }
  // the geometric mean of the times over those of the page by hand
  const mean = (n: string, k: 0 | 1) =>
    Math.exp(ratios[n].reduce((a, r) => a + Math.log(r[k]), 0) / steps.length);
  console.log(
    `| the whole, by hand = 1 | ${NAMES.map((n) => `${mean(n, 1).toFixed(2)} (${mean(n, 0).toFixed(2)})`).join(" | ")} |`,
  );
  const sizes = NAMES.map((n) => Bun.gzipSync(source[`${page}/${n}`], { level: 9 }).length);
  console.log(`| bundle, gzip | ${sizes.map((b) => `${(b / 1000).toFixed(1)} KB`).join(" | ")} |`);
  out[page] = {
    steps: result,
    whole: Object.fromEntries(NAMES.map((n) => [n, [mean(n, 0), mean(n, 1)]])),
    gzip: Object.fromEntries(NAMES.map((n, i) => [n, sizes[i]])),
  };
}
out.memory = Object.fromEntries(NAMES.map((n) => [n, middle(memory[n])]));
console.log(
  `\nJavaScript memory that 10,000 rows hold: ${NAMES.map((n) => `${n} ${(middle(memory[n]) / 1e6).toFixed(1)} MB`).join(", ")}`,
);
if (json) await Bun.write(json, JSON.stringify(out, null, 2));
process.exit(0);
