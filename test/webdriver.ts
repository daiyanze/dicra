/**
 * The same tests as chrome.ts, in Firefox or Safari: bun run test:firefox, bun run test:safari (on a Mac, after "safaridriver --enable" once).
 * They are driven over WebDriver, which has real keys, a real pointer and real fingers, but no input method: the tests that write with one are
 * left out, and said to be. Its fingers scroll nothing: where the browser scrolls, the test does it (push in chrome/touch.tsx). DRIVER names another geckodriver, FIREFOX another Firefox.
 */
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { serveTests } from "./pages";

const name = process.argv[2] ?? "firefox",
  port = 4500 + Math.floor(Math.random() * 1000);
if (name !== "firefox" && name !== "safari") {
  console.error(`There is no driver for ${name} here: firefox or safari.`);
  process.exit(1);
}
const tmp = await mkdtemp(join(tmpdir(), "dom-wd-"));
const driver = Bun.spawn(
  name === "safari"
    ? ["safaridriver", "-p", String(port)]
    : [
        process.env.DRIVER ?? "geckodriver",
        "--port",
        String(port),
        "--websocket-port",
        String(port + 1000),
      ],
  { stdout: "ignore", stderr: "ignore" },
);

let session = "";
async function wd(path: string, body?: object, method = body ? "POST" : "GET") {
  const r = await fetch(`http://localhost:${port}${session && `/session/${session}`}${path}`, {
    method,
    headers: { "content-type": "application/json" },
    body: body && JSON.stringify(body),
  });
  const { value } = (await r.json()) as {
    value: Record<string, unknown> & { error?: string; message?: string };
  };
  if (value?.error) throw new Error(`${value.error}: ${value.message}`);
  return value;
}

const KEYS: Record<string, string> = {
  Enter: "\uE007",
  Tab: "\uE004",
  Escape: "\uE00C",
  Backspace: "\uE003",
  ArrowLeft: "\uE012",
  ArrowUp: "\uE013",
  ArrowRight: "\uE014",
  ArrowDown: "\uE015",
  Home: "\uE011",
  End: "\uE010",
  PageUp: "\uE00E",
  PageDown: "\uE00F",
};
const act = (type: "key" | "pointer", actions: object[], pointerType?: string) =>
  wd("/actions", {
    actions: [
      {
        type,
        id: pointerType ?? type,
        ...(pointerType && { parameters: { pointerType } }),
        actions,
      },
    ],
  });
/** Safari goes on before the page has had the key or the press. */
const settle = async (v: Promise<unknown>) => {
  await v;
  if (name === "safari") await Bun.sleep(80);
};
const move = (p: { x: number; y: number }) => ({
  type: "pointerMove",
  duration: 0,
  x: Math.round(p.x),
  y: Math.round(p.y),
});
/** One finger or more, each going down, moving or going up: those that are down stay down between the calls. */
let fingers: number[] = [];
function touch(type: string, points: { x: number; y: number; id?: number }[]) {
  const all = type === "touchEnd" ? fingers.map((id) => ({ id })) : points;
  if (type === "touchStart") fingers = points.map((p, i) => p.id ?? i);
  return wd("/actions", {
    actions: all.map((p, i) => ({
      type: "pointer",
      id: `finger-${p.id ?? i}`,
      parameters: { pointerType: "touch" },
      actions:
        type === "touchEnd"
          ? [{ type: "pointerUp", button: 0 }]
          : [
              move(p as { x: number; y: number }),
              ...(type === "touchStart" ? [{ type: "pointerDown", button: 0 }] : []),
            ],
    })),
  });
}
/** What the tests ask of Chrome, said to WebDriver. */
const DO: Record<string, (p: Record<string, unknown>) => Promise<unknown>> = {
  "Input.dispatchKeyEvent": (p) => {
    const value = KEYS[p.key as string] ?? p.key;
    if (name !== "safari") return act("key", [{ type: p.type, value }]);
    // safaridriver loses a key that goes down in one call and up in the next: both go with the first. Its Tab stops at fields only; with Option
    // at buttons and links too, which is how Safari's users reach them
    if (p.type === "keyUp") return Promise.resolve();
    const both = [
        { type: "keyDown", value },
        { type: "keyUp", value },
      ],
      alt = "\uE00A";
    return settle(
      act(
        "key",
        p.key === "Tab"
          ? [{ type: "keyDown", value: alt }, ...both, { type: "keyUp", value: alt }]
          : both,
      ),
    );
  },
  "Input.insertText": (p) =>
    settle(
      act(
        "key",
        [...(p.text as string)].flatMap((value) => [
          { type: "keyDown", value },
          { type: "keyUp", value },
        ]),
      ),
    ),
  "Input.dispatchMouseEvent": (p) => {
    // with Shift held: all of it in one call with the release, as safaridriver loses a key held from one call to the next
    if (p.modifiers) {
      if (p.modifiers !== 8) throw new Error("only Shift can be held with the mouse here");
      if (p.type !== "mouseReleased") return Promise.resolve();
      const pause = { type: "pause", duration: 0 },
        value = "\uE008";
      return settle(
        wd("/actions", {
          actions: [
            {
              type: "key",
              id: "key",
              actions: [{ type: "keyDown", value }, pause, pause, pause, { type: "keyUp", value }],
            },
            {
              type: "pointer",
              id: "mouse",
              parameters: { pointerType: "mouse" },
              actions: [
                pause,
                move(p as { x: number; y: number }),
                { type: "pointerDown", button: 0 },
                { type: "pointerUp", button: 0 },
                pause,
              ],
            },
          ],
        }),
      );
    }
    return settle(
      act(
        "pointer",
        [
          move(p as { x: number; y: number }),
          ...(p.type === "mouseMoved"
            ? []
            : [
                {
                  type: p.type === "mousePressed" ? "pointerDown" : "pointerUp",
                  button: p.button === "right" ? 2 : 0,
                },
              ]),
        ],
        "mouse",
      ),
    );
  },
  "Input.dispatchTouchEvent": (p) =>
    touch(p.type as string, p.touchPoints as { x: number; y: number }[]),
  "Emulation.setTouchEmulationEnabled": async () => {},
  // the size asked for is the page's, the one set is the window's
  "Emulation.setDeviceMetricsOverride": async (p) => {
    const [w, h] = (await wd("/execute/sync", {
      script: "return [outerWidth - innerWidth, outerHeight - innerHeight]",
      args: [],
    })) as unknown as [number, number];
    await wd("/window/rect", { width: (p.width as number) + w, height: (p.height as number) + h });
  },
  "Emulation.clearDeviceMetricsOverride": () => wd("/window/rect", { width: 1280, height: 900 }),
};

let failed = 1;
let end!: (n: number) => void;
const done = new Promise<number>((ok, no) => {
  end = ok;
  setTimeout(() => no(new Error("no answer from the page in 150 seconds")), 150_000).unref();
});
const server = await serveTests(tmp, {
  say: (line) => console.log(line),
  end,
  ask: async (method, params) => {
    if (!DO[method]) return `not in WebDriver`;
    try {
      await DO[method](params);
      return null;
    } catch (e) {
      return String(e);
    }
  },
});
try {
  for (let i = 0; ; i++) {
    try {
      await wd("/status");
      break;
    } catch (e) {
      if (i > 50) throw e;
      await Bun.sleep(100);
    }
  }
  const always =
    name === "safari"
      ? { browserName: "safari" }
      : {
          browserName: "firefox",
          "moz:firefoxOptions": {
            args: ["-headless"],
            ...(process.env.FIREFOX && { binary: process.env.FIREFOX }),
          },
        };
  const made = await wd("/session", { capabilities: { alwaysMatch: always } });
  session = made.sessionId as string;
  console.log(
    `${(made.capabilities as Record<string, string>).browserName} ${(made.capabilities as Record<string, string>).browserVersion}`,
  );
  await DO["Emulation.clearDeviceMetricsOverride"]({});
  await wd("/url", { url: `http://localhost:${server.port}/` });
  failed = await done;
} catch (e) {
  console.error(e);
} finally {
  if (session) await wd("", undefined, "DELETE").catch(() => {});
  driver.kill();
  server.stop(true);
  await rm(tmp, { recursive: true, force: true });
}
process.exit(failed ? 1 : 0);
