/**
 * Putting components on the page.
 *
 *   const stop = render(el, () => <App />);     draws into el, in place of what was there
 *   const stop = hydrate(el, () => <App />);    takes over the HTML renderToString (server.ts) wrote for the same components
 *
 * hydrate (hydrate.ts) keeps every element that is there and adds the listeners, the live parts, the refs and the effects. What
 * the reader did before the code arrived stays: a field typed in keeps its text and focus, and then gets an input and
 * a change event, so the signals behind it catch up. A text that differs is set right. If the elements differ, a message
 * says where and el is drawn again from scratch: the page is always right, only the head start is lost.
 *
 * Both run what they make as one unit: stop() ends its effects (the elements stay).
 */
import { type Child, nodes } from "./jsx-runtime";
import { currentOwner, Owner, untrack } from "./reactive";

/** An owner that also ends with the page it was made in. */
export function begin() {
  const up = currentOwner(),
    root = new Owner(up);
  up?.add(root);
  return root;
}

export function render(el: Element, fn: () => Child): () => void {
  const root = begin();
  el.replaceChildren(...root.run(() => untrack(() => nodes(fn()))));
  return () => root.stop();
}

/** The data dataTag(id, ...) (server.ts) put in the page. */
export const readData = <T>(id: string): T =>
  JSON.parse(document.getElementById(id)?.textContent || "null") as T;
