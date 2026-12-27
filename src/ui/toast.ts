/**
 * toast(): a short line at the foot of the window that says an action happened, then leaves.
 *
 *   toast("Saved");
 *   toast("3 orders deleted", { action: { label: "Undo", run: undo } });
 *   toast("Could not send", { tone: "bad" });
 *
 * Several stand over one another, three at most. It waits while it is pointed at or has the focus. What a reader must act on stays on the page instead.
 */
import { el, single } from "./dom";

export interface ToastOptions {
  tone?: "good" | "warn" | "bad";
  /** One thing to do about it: undo it, look at it. */
  action?: { label: string; run: () => void };
  /** How long it stays, in milliseconds: 2200, or 6000 with something to do or read. */
  ms?: number;
}
const MOST = 3;
/** Returns the way to take it away before its time. */
export function toast(text: string, o: ToastOptions | number = {}): () => void {
  const {
    tone,
    action,
    ms = action || tone === "bad" ? 6000 : 2200,
  }: ToastOptions = typeof o === "number" ? { ms: o } : o;
  const box = single("toasts", "status"),
    line = el(
      "div",
      {
        class: "toast",
        ...(tone && { "data-tone": tone }),
        ...(tone === "bad" && { role: "alert" }),
      },
      el("span", {}, text),
    );
  // in the browser's top layer, put there anew each time: over a dialog that opened since
  if (typeof box.showPopover === "function") {
    if (box.popover) box.hidePopover();
    else box.popover = "manual";
    box.showPopover();
  }
  let timer = 0,
    gone = false;
  const close = () => {
    if (gone) return;
    gone = true;
    clearTimeout(timer);
    line.classList.remove("on");
    setTimeout(() => line.remove(), 200);
  };
  const wait = () => {
    clearTimeout(timer);
    if (!gone) timer = window.setTimeout(close, ms);
  };
  if (action) {
    const b = el("button", { type: "button" }, action.label);
    b.addEventListener("click", () => {
      close();
      action.run();
    });
    line.append(b);
  }
  for (const type of ["pointerenter", "focusin"])
    line.addEventListener(type, () => clearTimeout(timer));
  for (const type of ["pointerleave", "focusout"]) line.addEventListener(type, wait);
  const all = [...box.children];
  for (const old of all.slice(0, Math.max(0, all.length - MOST + 1))) old.remove();
  box.append(line);
  // its first look has to be there before the next one, for it to move between them
  void line.offsetWidth;
  line.classList.add("on");
  wait();
  return close;
}
