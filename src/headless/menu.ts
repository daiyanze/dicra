/**
 * What a menu does, with no looks: the arrows, Home, End and letters move, Enter chooses, Escape and the left arrow go back, the right arrow and a resting
 * pointer open a menu within. <Menu>, <ContextMenu> and <Menubar> (components/menu.tsx) are it ready made.
 *
 *   const m = createMenu({ close });          <div {...m.panel}>, <button {...m.item({ choose })}>, <button {...m.sub(label)}> and its own <div {...inner.panel}>
 *
 * The one who draws the menu puts it in place and says when it is open.
 */
import type { JSX } from "../jsx-runtime";
import { onCleanup } from "../reactive";
import { onEscape, stepKey } from "../ui/dom";

type Tag<K extends keyof HTMLElementTagNameMap> = Omit<JSX.IntrinsicElements[K], "children">;

export interface MenuBehaviour {
  panel: Tag<"div">;
  /** The way into a menu within: its button. inner is that menu; it lies in the panel, after the button. */
  sub(inner: MenuBehaviour): Tag<"button">;
  /** Shows it at a place, in the browser's top layer: under a button, at a point, beside the item it belongs to. */
  show(at: { rect: DOMRect; beside?: boolean }, focus?: "first" | "last"): void;
  hide(): void;
  isOpen(): boolean;
}
const EDGE = 8;

export function createMenu(o: {
  /** All of the menu goes away. refocus: back to what opened it. */
  close: (refocus: boolean) => void;
  /** Runs before it shows, and after it is gone. */
  onShow?: () => void;
  onHide?: () => void;
  /** ArrowLeft or Escape in a menu within: made by sub(). */
  back?: () => void;
  /** ArrowLeft and ArrowRight where there is nothing to open or go back to: the menu beside it, in a bar. */
  aside?: (way: 1 | -1) => void;
}): MenuBehaviour {
  let el!: HTMLElement,
    open: { menu: MenuBehaviour; at: HTMLElement } | undefined,
    rest = 0,
    typed = "",
    typedAt = 0,
    off = () => {};
  const items = () =>
    [...el.querySelectorAll<HTMLElement>("[role^=menuitem]")].filter(
      (b) => b.closest("[role=menu]") === el && !b.matches(":disabled"),
    );
  const shut = () => {
    clearTimeout(rest);
    open?.menu.hide();
    open = undefined;
  };
  const me: MenuBehaviour = {
    panel: {
      role: "menu",
      tabindex: -1,
      hidden: true,
      ref: (x) => {
        el = x;
        if (typeof x.showPopover === "function") x.popover = "manual";
        onCleanup(() => me.hide());
      },
      onKeyDown: (e) => {
        if (e.isComposing) return;
        const all = items(),
          i = all.indexOf(document.activeElement as HTMLElement),
          to = stepKey(e.key, i < 0 && e.key === "ArrowUp" ? 0 : i, all.length);
        // a menu within has heard it first: what it used does not reach the one around it
        const used = () => {
          e.preventDefault();
          e.stopPropagation();
        };
        if (to !== null) {
          used();
          shut();
          all[to].focus();
        } else if (e.key === "Tab") {
          e.stopPropagation();
          o.close(true);
        } else if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
          used();
          if (e.key === "ArrowLeft" && o.back) o.back();
          else o.aside?.(e.key === "ArrowLeft" ? -1 : 1);
        } else if (
          e.key.length === 1 &&
          !e.metaKey &&
          !e.ctrlKey &&
          !e.altKey &&
          (e.key !== " " || Date.now() - typedAt < 700)
        ) {
          typed = Date.now() - typedAt > 700 ? e.key : typed + e.key;
          typedAt = Date.now();
          used();
          all
            .find((b) => b.textContent!.trim().toLowerCase().startsWith(typed.toLowerCase()))
            ?.focus();
        }
      },
      // the pointer and the keys share one place, as in a system's menu
      onPointerMove: (e) => {
        if (e.pointerType === "touch") return;
        const at = (e.target as Element).closest<HTMLElement>("[role^=menuitem]");
        if (!at || at.closest("[role=menu]") !== el || at === document.activeElement) return;
        if (open && open.at !== at) shut();
        if (!at.matches(":disabled")) at.focus({ preventScroll: true });
      },
    },
    sub(inner) {
      let at!: HTMLElement;
      const go = (focus?: "first") => {
        clearTimeout(rest);
        if (open?.menu !== inner) {
          shut();
          open = { menu: inner, at };
          inner.show({ rect: at.getBoundingClientRect(), beside: true }, focus);
          at.setAttribute("aria-expanded", "true");
        } else if (focus) inner.show({ rect: at.getBoundingClientRect(), beside: true }, focus);
      };
      return {
        type: "button",
        role: "menuitem",
        "aria-haspopup": "menu",
        "aria-expanded": "false",
        ref: (x) => {
          at = x;
        },
        onClick: () => go("first"),
        onKeyDown: (e) => {
          if (e.key !== "ArrowRight") return;
          e.preventDefault();
          e.stopPropagation();
          go("first");
        },
        onPointerEnter: (e) => {
          if (e.pointerType === "touch") return;
          clearTimeout(rest);
          rest = window.setTimeout(go, 120);
        },
        onPointerLeave: () => clearTimeout(rest),
      };
    },
    show({ rect: b, beside }, focus) {
      if (el.hidden) {
        o.onShow?.();
        el.hidden = false;
        off = onEscape(
          () => (o.back ? o.back() : o.close(true)),
          (t) => el.contains(t),
        );
        if (el.popover) el.showPopover();
        const w = el.offsetWidth,
          h = el.offsetHeight,
          within = (v: number, size: number, room: number) =>
            Math.max(EDGE, Math.min(v, room - size - EDGE)),
          right = b.right - 2 + w + EDGE <= innerWidth,
          below = b.bottom + 4 + h + EDGE <= innerHeight || b.top - 4 - h < EDGE;
        el.style.position = "fixed";
        el.style.margin = "0";
        el.style.right = el.style.bottom = "auto";
        el.style.left = `${within(beside ? (right ? b.right - 2 : b.left + 2 - w) : b.left, w, innerWidth)}px`;
        el.style.top = `${within(beside ? b.top - 4 : below ? b.bottom + 4 : b.top - 4 - h, h, innerHeight)}px`;
      }
      if (focus) {
        const all = items();
        (focus === "last" ? all.at(-1) : all[0])?.focus({ preventScroll: true });
      }
    },
    hide() {
      shut();
      if (el.hidden) return;
      if (el.popover && el.isConnected) el.hidePopover();
      el.hidden = true;
      off();
      o.onHide?.();
    },
    isOpen: () => !el.hidden,
  };
  return me;
}
