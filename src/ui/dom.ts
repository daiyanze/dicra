/** Small pieces several parts share. */
import { onCleanup } from "../reactive";

/** The index a list key moves to among n items (wrapping), or null for any other key. */
export function stepKey(key: string, at: number, n: number): number | null {
  const to = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: n - 1 }[key] ?? null;
  return to === null || !n ? null : (to + n) % n;
}

/** The one element with this id, made at the foot of the page the first time it is asked for. */
export function single(id: string, role: string) {
  let el = document.getElementById(id);
  if (!el) {
    el = document.createElement("div");
    el.id = id;
    el.setAttribute("role", role);
    document.body.append(el);
  }
  return el;
}

/** The platform's store under its older name. */
export { store as kept } from "../platform";

/** A new element with attributes (class, role, aria-*, hidden ...) and text or children. */
export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attrs: Record<string, string | boolean> = {},
  ...kids: (Node | string)[]
) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs))
    if (v !== false) e.setAttribute(k, v === true ? "" : v);
  e.append(...kids);
  return e;
}

/**
 * addEventListener that is taken off again when the page that called it is left (onCleanup, reactive.ts), for a
 * listener on document or window that a page puts up: without it every visit adds one more. Outside a page it
 * stays. Returns the function that takes it off now.
 */
export function listen<K extends keyof DocumentEventMap>(
  target: Document,
  type: K,
  fn: (e: DocumentEventMap[K]) => void,
  opts?: AddEventListenerOptions | boolean,
): () => void;
export function listen<K extends keyof WindowEventMap>(
  target: Window,
  type: K,
  fn: (e: WindowEventMap[K]) => void,
  opts?: AddEventListenerOptions | boolean,
): () => void;
export function listen(
  target: EventTarget,
  type: string,
  fn: (e: Event) => void,
  opts?: AddEventListenerOptions | boolean,
): () => void;
export function listen(
  target: EventTarget,
  type: string,
  fn: (e: Event) => void,
  opts?: AddEventListenerOptions | boolean,
) {
  target.addEventListener(type, fn, opts);
  const off = () => target.removeEventListener(type, fn, opts);
  onCleanup(off);
  return off;
}

/** Who waits for Escape, the last to ask at the end. */
const waiting: { fn: () => void; hears: (t: Node) => boolean }[] = [];
function escape(e: KeyboardEvent) {
  if (e.key !== "Escape" || e.isComposing) return;
  // not e.target: seen from the window, that is the host of a shadow tree
  const t = e.composedPath()[0] as Node,
    top = [...waiting].reverse().find((w) => w.hears(t));
  if (!top) return;
  e.preventDefault();
  e.stopPropagation();
  top.fn();
}
/**
 * fn runs when Escape is pressed where hears(target) is true, and nobody else hears that press: of those that wait, the last to ask. It is
 * taken at the window, before it reaches the document: there the dialogs of Radix and others listen first (capture), and would close with what
 * is open in them. Returns the function that ends it; a page that is left ends it too.
 */
export function onEscape(fn: () => void, hears: (t: Node) => boolean = () => true): () => void {
  const me = { fn, hears };
  waiting.push(me);
  addEventListener("keydown", escape, true);
  const off = () => {
    const i = waiting.indexOf(me);
    if (i >= 0) waiting.splice(i, 1);
    if (!waiting.length) removeEventListener("keydown", escape, true);
  };
  onCleanup(off);
  return off;
}
