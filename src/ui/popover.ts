/**
 * A panel that a button opens and closes: the one way dicra does menus, pickers and small boxes.
 *
 *   const p = popover({ button, panel })                 click the button to open and close it
 *   const m = dropdown({ button, panel, current })       the same, as a menu of buttons with list keys
 *
 * popover: aria-expanded on the button; closes on a press outside, on Escape (focus back on the button), and with
 * fixed on any scroll outside it. It listens to the document only while open. flip: classes up and end keep a
 * panel that hangs under its button inside the window. fixed: the panel sits on the page at the button, out of any
 * scrolling box that would cut it off.
 *
 * dropdown adds what a menu needs: opening puts the focus on the current item (ArrowDown on the button: the first,
 * ArrowUp: the last, unless arrowsOpenOn is "current"); the arrows, Home and End move and wrap; letters jump to the item that starts with them; Tab
 * closes. The items are the panel's buttons.
 */
import { listen, stepKey } from "./dom";

export interface PopoverOptions {
  button: HTMLElement;
  panel: HTMLElement;
  /** What counts as inside, for a press outside: by default the button and the panel. */
  inside?: Node;
  /** Keep the panel inside the window by classes up (above the button) and end (right edges in line). */
  flip?: boolean;
  /**
   * Place the panel over the page at the button, out of every box that scrolls or clips (the browser's top layer), and close it when anything
   * else scrolls. The browser gives such a panel its own text colour: set color in its style.
   */
  fixed?: boolean;
  /** button is a text field: a click on it does not close the panel and the code opens it. With fixed, scrolling moves the panel along. */
  manual?: boolean;
  onOpen?: () => void;
  /** dismissed: closed by a press outside, Escape or a scroll; false when the code closed it (a choice made). */
  onClose?: (dismissed: boolean) => void;
}

export interface Popover {
  open(): void;
  /** refocus: give the focus back to the button. */
  close(refocus?: boolean): void;
  toggle(): void;
  isOpen(): boolean;
  /** Put the panel in place again (after its size changed). */
  place(): void;
}

export function popover(o: PopoverOptions): Popover {
  const { button, panel } = o;
  const inside = (t: EventTarget | null) =>
    o.inside
      ? o.inside.contains(t as Node)
      : button.contains(t as Node) || panel.contains(t as Node);
  let offs: (() => void)[] = [],
    since = 0;
  const isOpen = () => !panel.hidden;
  button.setAttribute("aria-expanded", "false");
  panel.hidden = true;
  // in the top layer, where no parent can cut it off; a browser without it still has position: fixed
  const top = o.fixed && typeof panel.showPopover === "function";
  if (top) panel.popover = "manual";

  function place() {
    if (!isOpen()) return;
    const b = button.getBoundingClientRect();
    if (o.fixed) {
      const w = panel.offsetWidth,
        h = panel.offsetHeight;
      panel.style.position = "fixed";
      panel.style.margin = "0";
      panel.style.right = panel.style.bottom = "auto";
      panel.style.left = `${Math.max(16, Math.min(b.left, innerWidth - w - 16))}px`;
      panel.style.top = `${b.bottom + 6 + h > innerHeight - 8 && b.top - 6 - h > 8 ? b.top - 6 - h : b.bottom + 6}px`;
    } else if (o.flip) {
      panel.classList.remove("up", "end");
      const m = { width: panel.offsetWidth, height: panel.offsetHeight }; // not its rect: that is smaller while it opens
      if (b.bottom + m.height + 12 > innerHeight && b.top > m.height + 12)
        panel.classList.add("up");
      if (b.left + m.width + 12 > innerWidth) panel.classList.add("end");
    }
  }
  function end(dismissed: boolean, refocus: boolean) {
    if (!isOpen()) return;
    if (top && panel.isConnected) panel.hidePopover();
    panel.hidden = true;
    button.setAttribute("aria-expanded", "false");
    offs.splice(0).forEach((off) => off());
    if (refocus) button.focus();
    o.onClose?.(dismissed);
  }
  function open() {
    if (isOpen()) return;
    panel.hidden = false;
    since = performance.now();
    if (top) panel.showPopover();
    button.setAttribute("aria-expanded", "true");
    place();
    offs.push(
      listen(document, "pointerdown", (e) => {
        if (!inside(e.target)) end(true, false);
      }),
    );
    if (o.fixed)
      offs.push(
        listen(
          document,
          "scroll",
          (e) => {
            if (panel.contains(e.target as Node)) return;
            // a scroll right after opening is not the reader's: Safari brings a field that takes the focus into view, preventScroll or not
            if (o.manual || performance.now() - since < 150) place();
            else end(true, false);
          },
          true,
        ),
      );
    o.onOpen?.();
  }
  // Safari leaves the focus where it was when a button is pressed: the keys would go nowhere
  if (!o.manual)
    button.addEventListener("click", (e) => {
      if (e.detail) button.focus({ preventScroll: true });
      if (isOpen()) end(false, false);
      else open();
    });
  // the focus may still be on the button that opened it
  for (const at of [button, panel])
    at.addEventListener("keydown", (e) => {
      if (e.key !== "Escape" || !isOpen()) return;
      e.preventDefault();
      e.stopPropagation();
      end(true, true);
    });
  return {
    open,
    close: (refocus = false) => end(false, refocus),
    toggle: () => (isOpen() ? end(false, false) : open()),
    isOpen,
    place,
  };
}

export interface DropdownOptions extends Omit<PopoverOptions, "onOpen"> {
  /** The item that holds the choice now: the focus goes there when the menu opens. */
  current?: () => HTMLElement | null | undefined;
  /** Before the menu shows: fill it, say. */
  onOpen?: () => void;
  /** What ArrowDown and ArrowUp on the closed button open on: the first and the last item (a menu, the default), or
   * the current one (a list to choose from, as a select does). */
  arrowsOpenOn?: "ends" | "current";
}

export function dropdown(o: DropdownOptions): Popover {
  const items = () => [...o.panel.querySelectorAll<HTMLButtonElement>("button:not([disabled])")];
  let want: "current" | "first" | "last" = "current";
  const p = popover({
    ...o,
    onOpen() {
      o.onOpen?.();
      p.place();
      const all = items();
      (want === "first"
        ? all[0]
        : want === "last"
          ? all[all.length - 1]
          : (o.current?.() ?? all[0])
      )?.focus();
      want = "current";
    },
  });
  o.button.addEventListener("keydown", (e) => {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    e.preventDefault();
    if (p.isOpen()) {
      const all = items();
      (e.key === "ArrowDown" ? all[0] : all[all.length - 1])?.focus();
      return;
    }
    want = o.arrowsOpenOn === "current" ? "current" : e.key === "ArrowDown" ? "first" : "last";
    p.open();
  });
  let typed = "",
    typedAt = 0;
  o.panel.addEventListener("keydown", (e) => {
    const all = items(),
      i = all.indexOf(document.activeElement as HTMLButtonElement);
    const to = stepKey(e.key, i, all.length);
    if (to !== null) {
      e.preventDefault();
      all[to].focus();
    } else if (e.key === "Tab") p.close();
    else if (e.key.length === 1 && !e.metaKey && !e.ctrlKey && !e.altKey) {
      // typing a few letters jumps to the item that starts with them, as a system menu does
      typed = Date.now() - typedAt > 700 ? e.key : typed + e.key;
      typedAt = Date.now();
      const hit = all.find((b) =>
        b.textContent!.trim().toLowerCase().startsWith(typed.toLowerCase()),
      );
      if (hit) {
        e.preventDefault();
        e.stopPropagation();
        hit.focus();
      }
    }
  });
  return p;
}
