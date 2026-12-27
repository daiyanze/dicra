/**
 * What comes up over a place on the page: the menu of a right press, and more about a link while it is pointed at.
 *
 *   <ContextMenu label="Order" items={(at) => [{ label: "Copy", run: () => copy(at.closest("tr")!.id) }]}><OrdersTable /></ContextMenu>
 *   <HoverCard card={() => <Person id={7} />}><a href="/people/7">Ada</a></HoverCard>
 *
 * Neither is found by everyone: what a menu of a right press does is there in another way too, and what a card tells stands on the page the link goes to. Looks:
 * shapes/pop.css.
 */
/** @jsxRuntime automatic */
/** @jsxImportSource dicra */
import type { MenuBehaviour } from "../headless/menu";
import type { Child } from "../jsx-runtime";
import { onCleanup, onMount, signal, untrack } from "../reactive";
import { listen } from "../ui/dom";
import { away, MenuPanel, type MenuEntry } from "./menu";

/** A right press, the menu key, or a finger held on it opens the menu there. */
export function ContextMenu({
  label,
  items,
  children,
}: {
  label: string;
  /** Asked each time, with what was pressed. */
  items: readonly MenuEntry[] | ((at: Element) => readonly MenuEntry[]);
  children: Child;
}) {
  let m!: MenuBehaviour,
    on!: Element,
    was: HTMLElement | null = null,
    held = 0,
    offs: (() => void)[] = [];
  const close = (refocus: boolean) => {
    m.hide();
    if (refocus) was?.focus({ preventScroll: true });
  };
  const show = (at: Element, x: number, y: number) => {
    clearTimeout(held);
    if (m.isOpen()) m.hide();
    else was = document.activeElement as HTMLElement | null;
    on = at;
    m.show({ rect: new DOMRect(x, y - 4, 0, 0) }, "first");
  };
  onCleanup(() => clearTimeout(held));
  return (
    <div
      class="ctx"
      onContextMenu={(e) => {
        if ((e.target as Element).closest("[role=menu]")) return e.preventDefault();
        // with Shift the browser's own is wanted; in a field it has what the field needs
        if (e.shiftKey || (e.target as Element).closest("input,textarea,[contenteditable]")) return;
        e.preventDefault();
        const at = e.target as Element,
          b = at.getBoundingClientRect(),
          keys = e.button !== 2 && !e.clientX && !e.clientY;
        show(at, keys ? b.left : e.clientX, keys ? b.bottom : e.clientY);
      }}
      onPointerDown={(e) => {
        // an iPhone sends no contextmenu
        if (e.pointerType !== "touch" || (e.target as Element).closest("[role=menu]")) return;
        clearTimeout(held);
        held = window.setTimeout(() => {
          if (!m.isOpen()) show(e.target as Element, e.clientX, e.clientY);
        }, 550);
      }}
      onPointerMove={(e) => {
        if (Math.abs(e.movementX) + Math.abs(e.movementY) > 3) clearTimeout(held);
      }}
      onPointerUp={() => clearTimeout(held)}
      onPointerCancel={() => clearTimeout(held)}
    >
      {children}
      <MenuPanel
        label={label}
        items={() => (typeof items === "function" ? items(on) : items)}
        close={close}
        menu={(make) =>
          (m = make({
            close,
            onShow() {
              // the panel itself is inside; what it was asked for is not
              queueMicrotask(() => {
                const panel = document.activeElement?.closest("[role=menu]");
                if (panel && m.isOpen()) offs = away(panel, () => close(false));
              });
            },
            onHide() {
              for (const off of offs.splice(0)) off();
            },
          }))
        }
      />
    </div>
  );
}

/** More about a link, after a moment under the pointer or with the keyboard's focus on it. A finger just follows the link. */
export function HoverCard({
  card,
  children,
}: {
  /** Made when it is first shown, and then kept. */
  card: () => Child;
  /** One link or button. */
  children: Child;
}) {
  const seen = signal(false);
  return (
    <span
      class="pop-at"
      ref={(at) =>
        onMount(() => {
          const box = at.lastElementChild as HTMLElement,
            on = at.firstElementChild as HTMLElement,
            top = typeof box.showPopover === "function";
          if (top) box.popover = "manual";
          let timer = 0,
            offs: (() => void)[] = [];
          const hide = () => {
            clearTimeout(timer);
            if (box.hidden) return;
            if (top && box.isConnected) box.hidePopover();
            box.hidden = true;
            for (const off of offs.splice(0)) off();
          };
          const show = () => {
            if (!box.hidden) return;
            seen.value = true;
            box.hidden = false;
            if (top) box.showPopover();
            const b = on.getBoundingClientRect(),
              w = box.offsetWidth,
              h = box.offsetHeight;
            box.style.position = "fixed";
            box.style.margin = "0";
            box.style.left = `${Math.max(8, Math.min(b.left, innerWidth - w - 8))}px`;
            box.style.top = `${b.bottom + 6 + h > innerHeight - 8 && b.top - 6 - h > 8 ? b.top - 6 - h : b.bottom + 6}px`;
            offs = [
              ...away(at, hide),
              listen(
                document,
                "keydown",
                (e) => {
                  if (e.key !== "Escape") return;
                  e.stopPropagation();
                  hide();
                },
                true,
              ),
            ];
          };
          const later = (fn: () => void, ms: number) => {
            clearTimeout(timer);
            timer = window.setTimeout(fn, ms);
          };
          at.addEventListener("pointerenter", (e) => {
            if (e.pointerType !== "touch") later(show, 400);
          });
          at.addEventListener("pointerleave", () => {
            if (!at.contains(document.activeElement)) later(hide, 200);
          });
          on.addEventListener("focus", () => {
            if (on.matches(":focus-visible")) later(show, 400);
          });
          at.addEventListener("focusout", (e) => {
            if (!at.contains(e.relatedTarget as Node | null)) hide();
          });
          onCleanup(hide);
        })
      }
    >
      {children}
      <div class="pop" hidden>
        {() => seen.value && untrack(card)}
      </div>
    </span>
  );
}
