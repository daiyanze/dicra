/**
 * Long things in little room: parts that open one by one.
 *
 *   <Accordion items={[{ title: "Shipping", panel: () => <Shipping /> }, { title: "Returns", panel: () => <Returns />, open: true }]} />
 *
 * They are the browser's own <details>. one: opening one closes the others. Parts of the same rank that a reader goes between are <Tabs>. Looks:
 * shapes/fold.css.
 */
/** @jsxRuntime automatic */
/** @jsxImportSource dicranum */
import { oops } from "../dev";
import type { Child } from "../jsx-runtime";
import { signal, untrack } from "../reactive";

let made = 0;
export interface FoldItem {
  title: Child;
  /** At the end of its line. */
  note?: Child;
  /** Made when it is first opened, and then kept. */
  panel: () => Child;
  /** Open at first. */
  open?: boolean;
}
export function Accordion({
  items,
  one,
  id = `fold-${++made}`,
}: {
  items: readonly FoldItem[];
  /** One at a time. */
  one?: boolean;
  /** One of a kind on the page. Give it, with one, when the page is drawn on a server first. */
  id?: string;
}) {
  if (items.some((x) => typeof x.panel !== "function"))
    throw oops(
      `<Accordion>: panel is a function, panel: () => <Returns />, so that a part nobody opens is never made.`,
    );
  return (
    <div class="fold">
      {items.map((x) => {
        const seen = signal(!!x.open);
        return (
          <details
            name={one ? id : undefined}
            open={x.open}
            onToggle={(e) => {
              if (e.currentTarget.open) seen.value = true;
            }}
          >
            <summary
              onClick={() => {
                // before it opens, so that it opens at its full height
                seen.value = true;
              }}
            >
              <span>{x.title}</span>
              {x.note && <small>{x.note}</small>}
            </summary>
            <div class="fold-body">{() => seen.value && untrack(x.panel)}</div>
          </details>
        );
      })}
    </div>
  );
}
