/** webview.ts: the app's Back button, the room its edges and its keyboard take, and the words between the two. An app is played by window.ReactNativeWebView. */
import { expect, test as plain } from "bun:test";
import {
  address,
  Button,
  createSelect,
  Dialog,
  popover,
  render,
  Shell,
  signal,
  type Child,
} from "../../src/index";
import base from "../../src/shapes/base.css" with { type: "text" };
import dialog from "../../src/shapes/dialog.css" with { type: "text" };
import shell from "../../src/shapes/shell.css" with { type: "text" };
import soft from "../../src/themes/soft.css" with { type: "text" };
import { onApp, startWebview, tellApp } from "../../src/webview";

const wait = (ms = 60) => new Promise((ok) => setTimeout(ok, ms));
const host = window as { ReactNativeWebView?: { postMessage(text: string): void } };
const at = location.href;
let said: { dicranum: string; data?: unknown }[] = [],
  ends: (() => void)[] = [];
function app(options?: Parameters<typeof startWebview>[0]) {
  said = [];
  host.ReactNativeWebView = { postMessage: (t) => said.push(JSON.parse(t)) };
  ends.push(startWebview(options));
}
const word = async (type: string, data?: unknown) => {
  dispatchEvent(new CustomEvent("dicranum", { detail: { type, data } }));
  await wait();
};
async function draw(what: () => Child, css = "") {
  const style = document.createElement("style"),
    el = document.createElement("div");
  style.textContent = css;
  document.body.append(style, el);
  const stop = render(el, what);
  ends.push(() => {
    stop();
    el.remove();
    style.remove();
  });
  await wait();
  return el;
}
/** A test that leaves the page as it found it. */
const test = (name: string, fn: () => Promise<void>) =>
  plain(name, async () => {
    try {
      await fn();
    } finally {
      for (const end of ends.reverse()) end();
      ends = [];
      delete host.ReactNativeWebView;
      history.replaceState(null, "", at);
    }
  });
const last = () => said.at(-1)?.dicranum;

test("Back goes through the pages, and on the first one tells the app to leave", async () => {
  app();
  expect(last()).toBe("ready");
  address.push("/orders");
  address.push("/orders/5");
  address.replace("/orders/5?tab=a");
  await word("back");
  expect(address.read()).toBe("/orders");
  await word("back");
  expect(address.read()).toBe("/");
  expect(last()).toBe("ready");
  await word("back");
  expect(last()).toBe("exit");
});

test("Back closes a dialog first, and one that may not close keeps the page", async () => {
  app();
  address.push("/orders");
  const open = signal(true),
    changed = signal(true);
  await draw(() => (
    <Dialog open={open} title="Rename" mayClose={() => !changed.value}>
      {() => <input />}
    </Dialog>
  ));
  await word("back");
  expect([open.value, address.read()]).toEqual([true, "/orders"]);
  changed.value = false;
  await word("back");
  expect([open.value, address.read()]).toEqual([false, "/orders"]);
  await word("back");
  expect(address.read()).toBe("/");
});

test("Back closes a menu in a dialog, then the dialog", async () => {
  app();
  const open = signal(true);
  let menu!: ReturnType<typeof popover>;
  const el = await draw(() => (
    <Dialog open={open} title="Rename">
      {() => (
        <>
          <button id="menu-button">More</button>
          <div id="menu-panel">Menu</div>
        </>
      )}
    </Dialog>
  ));
  menu = popover({
    button: el.querySelector<HTMLElement>("#menu-button")!,
    panel: el.querySelector<HTMLElement>("#menu-panel")!,
  });
  menu.open();
  (document.activeElement as HTMLElement).blur();
  await word("back");
  expect([menu.isOpen(), open.value]).toEqual([false, true]);
  await word("back");
  expect(open.value).toBe(false);
  expect(said.map((m) => m.dicranum)).toEqual(["ready"]);
});

test("Back closes an open select, with the focus in it", async () => {
  app();
  const value = signal("a");
  const el = await draw(() => {
    const items = ["a", "b"].map((v) => ({ value: v, label: v })),
      s = createSelect({ id: "wv", value, items });
    return (
      <>
        <button {...s.trigger}>Pick</button>
        <div {...s.list}>
          {items.map((x) => (
            <div {...s.option(x)}>{x.label}</div>
          ))}
        </div>
      </>
    );
  });
  const button = el.querySelector("button")!;
  button.click();
  await wait();
  expect(button.getAttribute("aria-expanded")).toBe("true");
  await word("back");
  expect(button.getAttribute("aria-expanded")).toBe("false");
  expect(last()).toBe("ready");
});

test("the edges the app names keep the frame and a dialog clear of them", async () => {
  app();
  const open = signal(true);
  const el = await draw(
    () => (
      <>
        <Shell name="Shop" path={() => "/"} links={[{ href: "/", label: "Home" }]}>
          <p>page</p>
        </Shell>
        <Dialog open={open} title="Order" side="right">
          {() => <Button>Pay</Button>}
        </Dialog>
      </>
    ),
    [base, shell, dialog, soft, "*{animation:none!important}"].join("\n"),
  );
  await word("insets", { top: 44, bottom: 34, left: 0, right: 0 });
  const box = el.querySelector("dialog")!.getBoundingClientRect();
  expect([Math.round(box.top) >= 44, Math.round(innerHeight - box.bottom) >= 34]).toEqual([
    true,
    true,
  ]);
  expect(getComputedStyle(el.querySelector(".shell-page")!).paddingTop).toBe("44px");
  await word("insets", { top: "a", bottom: null });
  expect(document.documentElement.style.getPropertyValue("--safe-top")).toBe("44px");
});

test("the keyboard makes the frame shorter and the field stays in view; two fingers do not", async () => {
  const own = Object.getOwnPropertyDescriptor(window, "visualViewport"),
    view = Object.assign(new EventTarget(), { scale: 1, offsetTop: 0, height: innerHeight });
  Object.defineProperty(window, "visualViewport", { value: view, configurable: true });
  ends.push(() => {
    if (own) Object.defineProperty(window, "visualViewport", own);
  });
  app();
  const el = await draw(
    () => (
      <Shell name="Shop" path={() => "/"} links={[{ href: "/", label: "Home" }]}>
        <div style="height:2000px" />
        <input />
      </Shell>
    ),
    [base, shell, soft, "body{margin:0}"].join("\n"),
  );
  const field = el.querySelector("input")!;
  field.focus();
  const covers = async (px: number, scale = 1) => {
    Object.assign(view, { height: innerHeight - px, scale });
    view.dispatchEvent(new Event("resize"));
    await wait();
  };
  // Safari counts in parts of a pixel
  const high = () => Math.round(el.querySelector(".shell")!.getBoundingClientRect().height);
  await covers(200);
  expect(high()).toBe(innerHeight - 200);
  expect(field.getBoundingClientRect().bottom <= innerHeight - 200).toBe(true);
  await covers(200, 2);
  expect(high()).toBe(innerHeight);
});

test("words of the app's own go both ways; without an app nothing is sent and nothing breaks", async () => {
  app();
  const heard: unknown[] = [];
  ends.push(onApp("theme", (d) => heard.push(d)));
  await word("theme", "dark");
  expect(heard).toEqual(["dark"]);
  expect(tellApp("share", { url: "https://x.test" })).toBe(true);
  expect(said.at(-1)).toEqual({ dicranum: "share", data: { url: "https://x.test" } });
  ends.pop()!();
  ends.pop()!();
  delete host.ReactNativeWebView;
  ends.push(startWebview());
  expect(tellApp("share")).toBe(false);
});
