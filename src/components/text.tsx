/**
 * Text and what holds it: writing with headings and lists, a box that scrolls, a box of one shape, a button that copies.
 *
 *   <Prose>{() => <Html html={markdown(post).html} />}</Prose>
 *   <ScrollArea label="Changes" style="max-height:240px">...</ScrollArea>
 *   <Ratio of={16 / 9}><img src="/a.jpg" alt="" /></Ratio>
 *   <CopyButton text={key} />
 *
 * Looks: shapes/text.css.
 */
/** @jsxRuntime automatic */
/** @jsxImportSource dicranum */
import type { Child } from "../jsx-runtime";
import { onCleanup, onMount, signal } from "../reactive";
import { ENTRY_WORDS, type EntryWords } from "../words";
import { Button, type ButtonProps } from "./button";

/** Writing that came as plain HTML, from markdown() or an editor: every heading, list, table, quote and piece of code in it gets its look. */
export const Prose = ({ children }: { children: Child }) => <div class="prose">{children}</div>;

/** A box of the page that scrolls by itself. Where more lies its edge fades, and the keys reach it. */
export const ScrollArea = ({
  label,
  style,
  across,
  children,
}: {
  /** What is in it, for a screen reader. */
  label: string;
  /** How high it gets at most: "max-height:240px". */
  style?: string;
  /** Side to side. */
  across?: boolean;
  children: Child;
}) => (
  <div
    class="scroll-box"
    role="region"
    aria-label={label}
    tabindex="0"
    data-across={across}
    style={style}
    ref={(el) =>
      onMount(() => {
        const look = () => {
          const at = across ? Math.abs(el.scrollLeft) : el.scrollTop,
            rest = across
              ? el.scrollWidth - el.clientWidth - at
              : el.scrollHeight - el.clientHeight - at;
          el.toggleAttribute("data-before", at > 1);
          el.toggleAttribute("data-after", rest > 1);
        };
        el.addEventListener("scroll", look, { passive: true });
        if (typeof ResizeObserver === "function") {
          const o = new ResizeObserver(look);
          for (const x of [el, ...el.children]) o.observe(x);
          onCleanup(() => o.disconnect());
        }
        look();
      })
    }
  >
    {children}
  </div>
);

/** Keeps its shape at any width, so that nothing jumps when what is in it comes. A picture or a film fills it. */
export const Ratio = ({ of, children }: { of: number; children: Child }) => (
  <div class="ratio" style={`aspect-ratio:${of}`}>
    {children}
  </div>
);

/** Text to the clipboard. False when the browser did not let it. */
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // a page without https has no clipboard, and some a WebView neither
    const t = document.createElement("textarea"),
      was = document.activeElement as HTMLElement | null;
    t.value = text;
    t.style.cssText = "position:fixed;opacity:0";
    (was?.closest("dialog") ?? document.body).append(t);
    t.select();
    const ok = document.execCommand("copy");
    t.remove();
    was?.focus({ preventScroll: true });
    return ok;
  }
}
export function CopyButton({
  text,
  words: said,
  children,
  ...rest
}: Omit<ButtonProps, "onClick" | "href" | "busy"> & {
  text: string | (() => string);
  words?: Partial<EntryWords>;
}) {
  const words = { ...ENTRY_WORDS, ...said },
    state = signal<"" | "copied" | "copyFailed">("");
  let timer = 0;
  onCleanup(() => clearTimeout(timer));
  return (
    <>
      <Button
        {...rest}
        onClick={async () => {
          const ok = await copyText(typeof text === "function" ? text() : text);
          state.value = ok ? "copied" : "copyFailed";
          clearTimeout(timer);
          timer = window.setTimeout(() => {
            state.value = "";
          }, 2000);
        }}
      >
        {() => (state.value ? words[state.value] : (children ?? words.copy))}
      </Button>
      <span class="ui-sr" role="status">
        {() => state.value && words[state.value]}
      </span>
    </>
  );
}
