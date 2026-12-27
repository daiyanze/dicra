/**
 * A few words about a control, shown when it is pointed at or has the focus.
 *
 *   <Tip text="Refreshed every hour"><Button label="Refresh" icon={...} /></Tip>
 *
 * The child is one thing that takes the focus: a button, a link, a field. A finger cannot point, so nothing a reader must know goes in a tip. It
 * stays while the pointer is on it, and Escape puts it away. Looks: shapes/tip.css. The tips of marks in a drawing are ui/tips.ts.
 */
/** @jsxRuntime automatic */
/** @jsxImportSource dicra */
import { warn } from "../dev";
import type { Child } from "../jsx-runtime";
import { onCleanup, onMount } from "../reactive";
import { listen } from "../ui/dom";

let made = 0;
const FOCUS = "a[href],button,input,select,textarea,summary,[tabindex]";

export function Tip({
  text,
  id = `tip-${++made}`,
  children,
}: {
  text: Child;
  /** One of a kind on the page. Give it when the page is drawn on a server first. */ id?: string;
  children: Child;
}) {
  return (
    <span
      class="tip-at"
      ref={(at) =>
        onMount(() => {
          const tip = at.lastElementChild as HTMLElement,
            on = at.querySelector<HTMLElement>(FOCUS),
            top = typeof tip.showPopover === "function";
          if (!on || tip.contains(on))
            return warn(
              `<Tip> has nothing in it that takes the focus, so the keyboard cannot reach its words. Put a button, a link or a field in it, or write the words on the page.`,
            );
          on.setAttribute(
            "aria-describedby",
            [on.getAttribute("aria-describedby"), id].filter(Boolean).join(" "),
          );
          if (top) tip.popover = "manual";
          let timer = 0,
            off: (() => void) | undefined;
          const hide = () => {
            clearTimeout(timer);
            if (tip.hidden) return;
            if (top && tip.isConnected) tip.hidePopover();
            tip.hidden = true;
            off?.();
          };
          const show = () => {
            clearTimeout(timer);
            if (!tip.hidden) return;
            tip.hidden = false;
            if (top) tip.showPopover();
            const b = on.getBoundingClientRect(),
              w = tip.offsetWidth,
              h = tip.offsetHeight;
            tip.style.left = `${Math.max(8, Math.min(b.left + b.width / 2 - w / 2, innerWidth - w - 8))}px`;
            tip.style.top = `${b.top - h - 6 > 8 ? b.top - h - 6 : b.bottom + 6}px`;
            const offs = [
              listen(
                document,
                "keydown",
                (e) => {
                  if (e.key === "Escape") {
                    e.stopPropagation();
                    hide();
                  }
                },
                true,
              ),
              listen(document, "scroll", hide, true),
            ];
            off = () => offs.forEach((f) => f());
          };
          const later = (fn: () => void, ms: number) => () => {
            clearTimeout(timer);
            timer = window.setTimeout(fn, ms);
          };
          // a moment before it shows, so a passing pointer opens nothing; a moment before it goes, to reach it
          at.addEventListener("pointerenter", (e) => {
            if (e.pointerType !== "touch") later(show, 300)();
          });
          at.addEventListener("pointerleave", () => {
            if (document.activeElement !== on) later(hide, 120)();
          });
          at.addEventListener("pointerdown", (e) => {
            if (!tip.contains(e.target as Node)) hide();
          });
          on.addEventListener("focus", () => {
            if (on.matches(":focus-visible")) show();
          });
          on.addEventListener("blur", hide);
          onCleanup(hide);
        })
      }
    >
      {children}
      <span class="tip" role="tooltip" id={id} hidden>
        {text}
      </span>
    </span>
  );
}
