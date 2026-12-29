/**
 * The DOM tests again, in a real Chrome: bun run test:chrome. happy-dom has no input methods, no real focus,
 * and its own HTML parser, so what dicranum says about those is checked here: every test in test/dom (which bun test
 * runs too) and those in test/chrome (only here).
 *
 * The page is pages.ts; here it is opened in headless Chrome and driven over its DevTools protocol. CHROME names the browser when it is not
 * google-chrome. webdriver.ts runs the same tests in Firefox and Safari.
 */
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { serveTests } from "./pages";

const tmp = await mkdtemp(join(tmpdir(), "dom-chrome-")),
  server = await serveTests(tmp);
const chrome = Bun.spawn(
  [
    process.env.CHROME ?? "google-chrome",
    "--headless=new",
    "--no-sandbox",
    "--disable-gpu",
    "--no-first-run",
    `--user-data-dir=${join(tmp, "profile")}`,
    "--remote-debugging-port=0",
    "about:blank",
  ],
  { stdout: "ignore", stderr: "pipe" },
);
let failed = 1;
try {
  let log = "",
    ws = "";
  const dec = new TextDecoder();
  for await (const chunk of chrome.stderr) {
    log += dec.decode(chunk);
    const m = /ws:\/\/[^\s]+/.exec(log);
    if (m) {
      ws = m[0];
      break;
    }
  }
  if (!ws) throw new Error(`Chrome did not start: ${log}`);
  const pages = (await (await fetch(`http://${new URL(ws).host}/json`)).json()) as {
    type: string;
    webSocketDebuggerUrl: string;
  }[];
  const sock = new WebSocket(pages.find((p) => p.type === "page")!.webSocketDebuggerUrl);
  await new Promise((ok, no) => {
    sock.onopen = ok;
    sock.onerror = no;
  });
  let id = 0;
  const waits = new Map<number, (r: { result?: unknown; error?: { message: string } }) => void>();
  const send = (method: string, params: object = {}) =>
    new Promise<{ result?: unknown; error?: { message: string } }>((ok) => {
      waits.set(++id, ok);
      sock.send(JSON.stringify({ id, method, params }));
    });
  const done = new Promise<number>((ok, no) => {
    setTimeout(() => no(new Error("no answer from the page in 5 minutes")), 300_000);
    sock.onmessage = async (e) => {
      const m = JSON.parse(String(e.data));
      if (m.id) {
        waits.get(m.id)?.(m);
        waits.delete(m.id);
        return;
      }
      if (m.method === "Runtime.exceptionThrown")
        no(
          new Error(
            m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text,
          ),
        );
      if (m.method !== "Runtime.bindingCalled") return;
      const msg = JSON.parse(m.params.payload) as {
        say?: string;
        end?: number;
        call?: number;
        method: string;
        params: object;
      };
      if (msg.say !== undefined) console.log(msg.say);
      if (msg.end !== undefined) ok(msg.end);
      // a test asks for real input: a key, an input method, a click
      if (msg.call) {
        const r = await send(msg.method, msg.params);
        await send("Runtime.evaluate", {
          expression: `answer(${msg.call}, ${JSON.stringify(r.error?.message ?? null)})`,
        });
      }
    };
  });
  await send("Runtime.enable");
  await send("Page.enable");
  await send("Runtime.addBinding", { name: "tell" });
  await send("Page.navigate", { url: `http://localhost:${server.port}/` });
  await Bun.sleep(200);
  await send("Page.bringToFront");
  await send("Emulation.setFocusEmulationEnabled", { enabled: true });
  await send("Runtime.evaluate", { expression: 'import("/all.js"); 0' });
  failed = await done;
} catch (e) {
  console.error(e);
} finally {
  chrome.kill();
  await chrome.exited;
  server.stop(true);
  await rm(tmp, { recursive: true, force: true });
}
process.exit(failed ? 1 : 0);
