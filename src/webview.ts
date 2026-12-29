/**
 * dicranum inside a native app: a page in a WebView, of React Native or of the system. One call, before startRouter():
 *
 *   import { onApp, startWebview, tellApp } from "dicranum/webview";
 *   startWebview();
 *
 * - The app's address lives after the #, so no server has to answer it. With paths: true it stays a plain path, for a page whose server does.
 * - The phone's Back button: the app sends "back". What lies on top (a menu, a dialog, the side of the frame) closes; with nothing open the page goes back;
 *   on the first page the answer is "exit", and the app does what it does then. A dialog whose mayClose says no stays, and so does the page.
 * - Room for the notch, the corners and the bar at the foot: --safe-top, --safe-right, --safe-bottom, --safe-left (shapes/base.css). They hold what the browser
 *   knows (viewport-fit=cover in the viewport's meta); an app that knows better sends "insets".
 * - The keyboard: --safe-keyboard is the part of the page it covers. The frame, dialogs and toasts keep clear of it, and the field being typed in stays in view.
 * - Another site opens the app's way: "open", with its url.
 *
 * The two talk in JSON. To the app: tellApp("share", { url }) arrives as {"dicranum":"share","data":{"url":"..."}}, through React Native's
 * window.ReactNativeWebView or your own post. From the app: it runs dispatchEvent(new CustomEvent("dicranum", { detail: { type: "back" } })) in the page.
 * "ready", "open" and "exit" go out and "back" and "insets" come in by themselves; any other word is the app's and the page's own.
 * examples/react-native has the app's side. In a plain browser all of this is harmless: tellApp() answers false and nothing is sent.
 */
import { external, hashAddress, setPlatform, webAddress } from "./platform";
import { listen } from "./ui/dom";

export interface Insets {
  top: number;
  right: number;
  bottom: number;
  left: number;
}
export interface WebviewOptions {
  /** The app's address is the path, not what follows the #: for a page on a server that answers every address with it. */
  paths?: boolean;
  /** Hands a line of JSON to the app, where that is not React Native: (text) => webkit.messageHandlers.app.postMessage(text). */
  post?: (text: string) => void;
}

let post: ((text: string) => void) | undefined;
/** Sends a word to the app, with what belongs to it as JSON. False: there is no app round this page. */
export function tellApp(type: string, data?: unknown): boolean {
  post?.(JSON.stringify({ dicranum: type, data }));
  return !!post;
}
/** Hears a word from the app. Stops when the page or part that asked is left; the answer stops it sooner. */
export const onApp = <T = unknown>(type: string, fn: (data: T) => void) =>
  listen(window, "dicranum", (e) => {
    const m = (e as CustomEvent<{ type: string; data: T } | null>).detail;
    if (m?.type === type) fn(m.data);
  });

/**
 * A short knock in the hand, for something that took hold, went well or did not. The app does it (word "buzz"); without one the browser, where it can: an iPhone's
 * cannot. For what the reader did, never for what came by itself.
 */
export function buzz(kind: "light" | "success" | "error" = "light") {
  if (!tellApp("buzz", kind))
    navigator.vibrate?.({ light: 10, success: [10, 60, 20], error: [30, 60, 30] }[kind]);
}

/** True when it was heard: the default prevented, or the control closed what it had open. */
const escape = (el: Element) => {
  const was = el.getAttribute("aria-expanded"),
    e = new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true });
  return !el.dispatchEvent(e) || el.getAttribute("aria-expanded") !== was;
};
/** Closes what lies on top, as Escape would. False when nothing was open. */
export function closeTop(): boolean {
  const boxes = [...document.querySelectorAll<HTMLDialogElement>("dialog:modal")],
    box = document.activeElement?.closest<HTMLDialogElement>("dialog:modal") ?? boxes.at(-1),
    root = box ?? document;
  const at = document.activeElement;
  if (at && at !== document.body && escape(at)) return true;
  for (const el of [...root.querySelectorAll('[aria-expanded="true"]')].reverse())
    if (escape(el)) return true;
  const side = [...root.querySelectorAll<HTMLElement>("[popover=auto]:popover-open")].at(-1);
  if (side) {
    side.hidePopover();
    return true;
  }
  if (!box) return false;
  // <Dialog> hears this and asks mayClose; one of the page's own closes unless it says no
  if (box.dispatchEvent(new Event("cancel", { cancelable: true }))) box.close();
  return true;
}

/** Starts it. Returns the way to stop, for tests. */
export function startWebview(o: WebviewOptions = {}): () => void {
  const native = (window as { ReactNativeWebView?: { postMessage(text: string): void } })
    .ReactNativeWebView;
  post = o.post ?? (native && ((text) => native.postMessage(text)));
  const root = document.documentElement,
    address = o.paths ? webAddress() : hashAddress(),
    // how many pages lie under this one: kept with the entry, so it is right after Back, Forward and a reload
    depth = () => (history.state as { depth?: number } | null)?.depth ?? 0;
  const undo = setPlatform({
    address: {
      ...address,
      push(to) {
        const n = depth() + 1;
        address.push(to);
        history.replaceState({ depth: n }, "");
      },
    },
    external: post ? { open: (url) => void tellApp("open", { url }) } : { ...external },
  });
  const offs = [
    onApp("back", () => {
      if (closeTop()) return;
      if (depth()) history.back();
      else tellApp("exit");
    }),
    onApp<Partial<Insets>>("insets", (at) => {
      for (const side of ["top", "right", "bottom", "left"] as const)
        if (Number.isFinite(at?.[side])) root.style.setProperty(`--safe-${side}`, `${at[side]}px`);
    }),
  ];
  const view = window.visualViewport;
  if (view) {
    let was = 0;
    const keys = () => {
      // zoomed in with two fingers the view is smaller too, and no keyboard is there
      const px =
        view.scale > 1.01 ? 0 : Math.max(0, Math.round(innerHeight - view.height - view.offsetTop));
      if (px === was) return;
      was = px;
      root.style.setProperty("--safe-keyboard", `${px}px`);
      const at = document.activeElement;
      if (px && at?.matches("input, select, textarea, [contenteditable]"))
        at.scrollIntoView({ block: "nearest" });
    };
    for (const e of ["resize", "scroll"]) {
      view.addEventListener(e, keys);
      offs.push(() => view.removeEventListener(e, keys));
    }
    keys();
  }
  tellApp("ready");
  return () => {
    for (const off of offs) off();
    for (const v of ["top", "right", "bottom", "left", "keyboard"])
      root.style.removeProperty(`--safe-${v}`);
    undo();
    post = undefined;
  };
}
