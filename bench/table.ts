/**
 * How long the data table takes over 100,000 rows in a real Chrome: bun bench/table.ts [times]. Each step is done in examples/table, from
 * just before the press to the first frame after the rows are drawn (two animation frames), and once fresh and then again and again.
 * Prints the first, the middle and the slowest time in ms. CHROME names another browser.
 */
import { join } from "node:path";

const times = Number(process.argv[2] ?? 15), root = join(import.meta.dir, "..");
const built = await Bun.build({ entrypoints: [join(root, "examples/table/index.html")], minify: true });
const files = new Map(built.outputs.map((f) => [`/${f.path.replace(/^\.\//, "")}`, f]));
const page = built.outputs.find((f) => f.path.endsWith(".html"))!;
const server = Bun.serve({ port: 0, fetch: (r) => { const f = files.get(new URL(r.url).pathname); return new Response(f ?? page, { headers: { "content-type": (f ?? page).type } }); } });
const chrome = Bun.spawn([process.env.CHROME ?? "google-chrome", "--headless=new", "--no-sandbox", "--no-first-run", `--user-data-dir=/tmp/bench-${Date.now()}`, "--remote-debugging-port=0", "about:blank"], { stdout: "ignore", stderr: "pipe" });
let log = "", ws = "";
for await (const x of chrome.stderr) { log += new TextDecoder().decode(x); const m = /ws:\/\/\S+/.exec(log); if (m) { ws = m[0]; break; } }
const tabs = (await (await fetch(`http://${new URL(ws).host}/json`)).json()) as { type: string; webSocketDebuggerUrl: string }[];
const socket = new WebSocket(tabs.find((t) => t.type === "page")!.webSocketDebuggerUrl), waits = new Map<number, (v: { result?: { result?: { value?: unknown }; exceptionDetails?: unknown } }) => void>();
await new Promise((ok) => (socket.onopen = ok));
socket.onmessage = (e) => { const m = JSON.parse(String(e.data)); waits.get(m.id)?.(m); };
let id = 0;
const send = (method: string, params = {}) => new Promise<{ result?: { result?: { value?: unknown }; exceptionDetails?: unknown } }>((ok) => { waits.set(++id, ok); socket.send(JSON.stringify({ id, method, params })); });

/** In the page: do step, wait until what it changes has changed and been drawn. */
const run = async (kind: string, step: string, n: number) => {
  await send("Page.navigate", { url: `${server.url}?kind=${kind}` });
  for (let i = 0; i < 100; i++) { await Bun.sleep(100); if ((await send("Runtime.evaluate", { expression: "document.querySelectorAll('tbody th').length > 5", returnByValue: true })).result?.result?.value) break; }
  await Bun.sleep(300);
  const r = await send("Runtime.evaluate", { awaitPromise: true, returnByValue: true, expression: `(async () => {
    const $ = (s) => document.querySelector(s), button = (t) => [...document.querySelectorAll("button")].find((b) => b.textContent === t);
    const type = (label, v) => { const f = $('[aria-label="' + label + '"]'); f.value = v; f.dispatchEvent(new Event("input", { bubbles: true })); };
    const frame = () => new Promise((ok) => requestAnimationFrame(ok)), step = ${step}, out = [];
    for (let i = 0; i < ${n}; i++) { await frame(); const t = performance.now(); const rest = step(i) || 0; if (rest) await new Promise((ok) => setTimeout(ok, rest)); await frame(); await frame(); out.push(performance.now() - t - rest); }
    return out; })()` });
  if (r.result?.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails));
  const all = r.result!.result!.value as number[], rest = all.slice(1).sort((a, b) => a - b), f = (x = 0) => x.toFixed(0).padStart(5);
  return [f(all[0]), f(rest[rest.length >> 1]), f(rest.at(-1))].join(" |");
};
const STEPS: [string, string, string][] = [
  ["another page", "local", `() => { button("Next").click(); }`],
  ["sort by a name", "local", `() => { button("Customer").click(); }`],
  ["sort by a number", "local", `() => { button("Total").click(); }`],
  // typing rests 250 ms first: that is taken off, and a timer may come a few ms late
  ["filter by a word", "local", `(i) => { type("Filter Customer", ["ada", "bo", "kim", "ito"][i % 4]); return 250; }`],
  ["filter by a number", "local", `(i) => { type("Filter Total, min", String(100 + i * 50)); return 250; }`],
  ["scroll 20,000 px, all on one page", "virtual", `(i) => { $(".tbl-box").scrollTop = (i + 1) * 20000; }`],
];
console.log(`100,000 rows, ${times} times each, ms\n| Step | first | middle | slowest |\n| --- | ---: | ---: | ---: |`);
try { for (const [name, kind, step] of STEPS) console.log(`| ${name} | ${await run(kind, step, times)} |`); } finally { chrome.kill(); await server.stop(true); }
process.exit(0);
