/** toast(): a short line at the foot of the window that says an action happened, then leaves. */
import { single } from "./dom";

let timer = 0;
export function toast(text: string, ms = 2200) {
  const el = single("toast", "status");
  el.textContent = text;
  // in the browser's top layer, put there anew each time: over a dialog that opened since
  if (typeof el.showPopover === "function") {
    if (el.popover) el.hidePopover();
    else el.popover = "manual";
    el.showPopover();
  }
  el.classList.add("on");
  clearTimeout(timer);
  timer = window.setTimeout(() => el.classList.remove("on"), ms);
}
