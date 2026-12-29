/**
 * Tabs: several panels in one place, one on show.
 *
 *   const tab = signal("sales");
 *   <Tabs label="Reports" value={tab} items={[{ value: "sales", label: "Sales", panel: () => <Sales /> }, { value: "users", label: "Users", panel: () => <Users /> }]} />
 *
 * A panel is made when it is first shown and then kept, with what was typed in it. One stop of the Tab key; the arrows, Home and End change
 * the tab. A value that no tab has (an old address) shows the first. Looks: shapes/tabs.css.
 *
 * Views with addresses of their own are links, <LinkTabs>:
 *
 *   <LinkTabs label="Lists" now="new" items={[{ value: "all", label: "All", href: "/items" }, { value: "new", label: "New", href: "/items?b=new" }]} />
 */
/** @jsxRuntime automatic */
/** @jsxImportSource dicranum */
import { oops } from "../dev";
import type { Child } from "../jsx-runtime";
import { computed, effect, signal, untrack, type Signal } from "../reactive";

export interface TabItem {
  value: string;
  label: Child;
  panel: () => Child;
  disabled?: boolean;
}
let made = 0;

export function Tabs({
  label,
  value,
  items,
  id = `tabs-${++made}`,
}: {
  label: string;
  value: Signal<string>;
  items: readonly TabItem[];
  /** One of a kind on the page. Give it when the page is drawn on a server first. */ id?: string;
}) {
  const can = items.filter((t) => !t.disabled);
  if (!can.length)
    throw oops(
      `<Tabs label="${label}"> has no tab that can be opened. Give items at least one without disabled.`,
    );
  const twice = items.find((t, i) => items.findIndex((x) => x.value === t.value) !== i);
  if (twice)
    throw oops(
      `<Tabs label="${label}"> has two tabs with the value "${twice.value}". Each needs its own.`,
    );
  if (items.some((t) => typeof t.panel !== "function"))
    throw oops(
      `<Tabs label="${label}">: panel is a function, panel: () => <Sales />, so that a tab nobody opens is never made.`,
    );
  const now = computed(() => (can.find((t) => t.value === value.value) ?? can[0]).value),
    buttons = new Map<string, HTMLElement>();
  const go = (t: TabItem) => {
    value.value = t.value;
    buttons.get(t.value)!.focus();
  };
  const key = (e: KeyboardEvent) => {
    const i = can.findIndex((t) => t.value === now.value),
      n = can.length;
    const to = { ArrowRight: i + 1, ArrowLeft: i - 1 + n, Home: 0, End: n - 1 }[e.key];
    if (to === undefined || e.altKey || e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    go(can[to % n]);
  };
  return (
    <div class="tabs">
      <div class="tabs-list" role="tablist" aria-label={label} onKeyDown={key}>
        {items.map((t) => (
          <button
            type="button"
            role="tab"
            id={`${id}-${t.value}`}
            aria-controls={`${id}-${t.value}-panel`}
            aria-selected={() => now.value === t.value}
            tabindex={() => (now.value === t.value ? 0 : -1)}
            disabled={t.disabled}
            ref={(el) => {
              buttons.set(t.value, el);
            }}
            onClick={() => go(t)}
          >
            {t.label}
          </button>
        ))}
      </div>
      {items.map((t) => {
        const seen = signal(untrack(() => now.value === t.value));
        effect(() => {
          if (now.value === t.value) seen.value = true;
        });
        return (
          <div
            class="tabs-panel"
            role="tabpanel"
            id={`${id}-${t.value}-panel`}
            aria-labelledby={`${id}-${t.value}`}
            tabindex="0"
            hidden={() => now.value !== t.value}
          >
            {() => seen.value && t.panel()}
          </div>
        );
      })}
    </div>
  );
}

export interface LinkTab {
  value: string;
  label: Child;
  /** a function when it changes: one that takes the filters along */ href: string | (() => string);
}
/** Links that look like tabs: views of one thing, each with its address. The page draws only the one that is open. */
export function LinkTabs({
  label,
  now,
  items,
  kind,
}: {
  label: string;
  /** The value of the one on screen. */ now: string | (() => string);
  items: readonly LinkTab[];
  /** "group": a row of small buttons, for a choice within a tab */ kind?: "group";
}) {
  const on = typeof now === "function" ? now : () => now;
  return (
    <nav class="tabs" aria-label={label}>
      <div class="tabs-list" data-kind={kind}>
        {items.map((t) => (
          <a href={t.href} aria-current={() => (on() === t.value ? "page" : undefined)}>
            {t.label}
          </a>
        ))}
      </div>
    </nav>
  );
}
