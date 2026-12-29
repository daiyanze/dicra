/**
 * What opens from a button: a menu of things to do, or a small box with anything in it.
 *
 *   <Menu label="Order 1042" button={<Button>More</Button>} items={[
 *     { label: "Open", href: "/orders/1042" },
 *     { label: "Copy", hint: "⌘C", run: copy },
 *     "-",
 *     { label: "Columns", items: [{ label: "Customer", on: () => shown.value, run: flip }] },
 *     { label: "Delete", danger: true, run: remove },
 *   ]} />
 *   <Popup label="Filters" button={<Button>Filters</Button>}>{() => <TextFilter label="Name" value={name} />}</Popup>
 *
 * The button is one of yours, and stays what it is. Escape and a press outside close either, and the focus goes back. A value to choose belongs in a select,
 * a few words about a control in <Tip>. Looks: shapes/pop.css.
 */
/** @jsxRuntime automatic */
/** @jsxImportSource dicranum */
import { oops } from "../dev";
import { createMenu, type MenuBehaviour } from "../headless/menu";
import type { Child } from "../jsx-runtime";
import { effect, onCleanup, onMount, signal, untrack, type Signal } from "../reactive";
import { listen } from "../ui/dom";
import { popover, type Popover } from "../ui/popover";

export interface MenuItem {
  label: string;
  icon?: Child;
  /** At its end, small: the keys that do the same. */
  hint?: Child;
  /** What it does. */
  run?: () => void;
  /** Or where it goes. */
  href?: string;
  /** It is on or off: a tick, and the menu stays open. */
  on?: () => boolean;
  /** With on: one of several, as a radio. */
  one?: boolean;
  /** It takes something away: ask() before it does. */
  danger?: boolean;
  disabled?: boolean;
  /** A menu within. */
  items?: readonly MenuEntry[];
}
/** "-": a line. { title }: words over the items after it. */
export type MenuEntry = MenuItem | "-" | { title: string };
export type MenuItems = readonly MenuEntry[] | (() => readonly MenuEntry[]);

let made = 0;
/** One menu, drawn anew each time it opens. */
export function MenuPanel({
  label,
  items,
  close,
  menu,
}: {
  label: string;
  items: MenuItems;
  close: (refocus: boolean) => void;
  /** Hands out what shows and hides it. */
  menu: (make: (o: Parameters<typeof createMenu>[0]) => MenuBehaviour) => MenuBehaviour;
}) {
  const open = signal(false);
  const m = menu((o) =>
    createMenu({
      ...o,
      onShow() {
        open.value = true;
        o.onShow?.();
      },
      onHide() {
        open.value = false;
        o.onHide?.();
      },
    }),
  );
  return (
    <div {...m.panel} class="mnu" aria-label={label}>
      {() =>
        open.value &&
        untrack(() =>
          (typeof items === "function" ? items() : items).map((x) => (
            <Entry x={x} m={m} close={close} />
          )),
        )
      }
    </div>
  );
}
function Entry({
  x,
  m,
  close,
}: {
  x: MenuEntry;
  m: MenuBehaviour;
  close: (refocus: boolean) => void;
}) {
  if (x === "-") return <hr />;
  if ("title" in x)
    return (
      <div class="mnu-title" role="presentation">
        {x.title}
      </div>
    );
  const inside = (
    <>
      <span class="mnu-icon" aria-hidden="true">
        {x.icon}
      </span>
      <span class="mnu-text">{x.label}</span>
      {x.hint && <small aria-hidden="true">{x.hint}</small>}
    </>
  );
  if (x.items) {
    let way!: HTMLElement, inner!: MenuBehaviour;
    const panel = (
      <MenuPanel
        label={x.label}
        items={x.items}
        close={close}
        menu={(make) =>
          (inner = make({
            close,
            back() {
              inner.hide();
              way.focus();
            },
            onHide: () => way.setAttribute("aria-expanded", "false"),
          }))
        }
      />
    );
    const set = m.sub(inner);
    return (
      <>
        <button
          {...set}
          class="mnu-item"
          data-sub
          disabled={x.disabled}
          ref={(el) => {
            way = el;
            (set.ref as (el: HTMLElement) => void)(el);
          }}
        >
          {inside}
        </button>
        {panel}
      </>
    );
  }
  const run = () => {
    // a dialog that it opens takes the focus from the button, and gives it back there
    if (!x.on) close(true);
    x.run?.();
  };
  if (x.href !== undefined && !x.disabled)
    return (
      <a class="mnu-item" role="menuitem" tabindex="-1" href={x.href} onClick={run}>
        {inside}
      </a>
    );
  return (
    <button
      type="button"
      class="mnu-item"
      role={x.on ? (x.one ? "menuitemradio" : "menuitemcheckbox") : "menuitem"}
      tabindex="-1"
      aria-checked={x.on && (() => x.on!())}
      data-kind={x.danger && "danger"}
      disabled={x.disabled}
      onClick={run}
    >
      {inside}
    </button>
  );
}

const PRESS = "button,a[href],[role=button]";
/** The button among what was handed in. */
function buttonIn(at: HTMLElement, what: string) {
  const b = at.querySelector<HTMLElement>(PRESS);
  if (!b)
    throw oops(
      `<${what}> has no button to open it. Give it one: <${what} button={<Button>More</Button>} ...>.`,
    );
  return b;
}

export interface MenuProps {
  /** What the menu is of, for a screen reader. */
  label: string;
  /** One button. */
  button: Child;
  /** A function is asked each time it opens. */
  items: MenuItems;
}
export function Menu({ label, button, items }: MenuProps) {
  let b!: HTMLElement, m!: MenuBehaviour;
  let offs: (() => void)[] = [];
  const close = (refocus: boolean) => {
    m.hide();
    if (refocus) b.focus();
  };
  const show = (focus: "first" | "last") => {
    if (m.isOpen()) return close(false);
    m.show({ rect: b.getBoundingClientRect() }, focus);
  };
  return (
    <span
      class="pop-at"
      ref={(at) =>
        onMount(() => {
          b = buttonIn(at, "Menu");
          b.setAttribute("aria-haspopup", "menu");
          b.setAttribute("aria-expanded", "false");
          b.addEventListener("click", () => show("first"));
          b.addEventListener("keydown", (e) => {
            if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
            e.preventDefault();
            show(e.key === "ArrowUp" ? "last" : "first");
          });
        })
      }
    >
      {button}
      <MenuPanel
        label={label}
        items={items}
        close={close}
        menu={(make) =>
          (m = make({
            close,
            onShow() {
              b.setAttribute("aria-expanded", "true");
              offs = away(b.parentElement!, () => close(false));
            },
            onHide() {
              b.setAttribute("aria-expanded", "false");
              for (const off of offs.splice(0)) off();
            },
          }))
        }
      />
    </span>
  );
}
/** A press or a scroll anywhere else. */
export const away = (inside: Element, gone: () => void) => {
  const since = performance.now(),
    out = (e: Event) => {
      if (inside.contains(e.target as Node)) return;
      // Safari scrolls what takes the focus into view
      if (e.type !== "scroll" || performance.now() - since > 150) gone();
    };
  return [listen(document, "pointerdown", out, true), listen(document, "scroll", out, true)];
};

export interface PopupProps {
  /** What is in it, for a screen reader. */
  label: string;
  /** One button. */
  button: Child;
  /** Whether it is open: to close it when something in it is done. */
  open?: Signal<boolean>;
  id?: string;
  /** Made each time it opens. */
  children: () => Child;
}
export function Popup({ label, button, open: asked, id = `pop-${++made}`, children }: PopupProps) {
  if (typeof children !== "function")
    throw oops(
      `<Popup label="${label}"> needs a function as its child, <Popup ...>{() => <p>...</p>}</Popup>: it is made anew each time it opens.`,
    );
  const open = asked ?? signal(false);
  let panel!: HTMLElement;
  return (
    <span
      class="pop-at"
      ref={(at) =>
        onMount(() => {
          const b = buttonIn(at, "Popup");
          b.setAttribute("aria-haspopup", "dialog");
          b.setAttribute("aria-controls", id);
          const p: Popover = popover({
            button: b,
            panel,
            fixed: true,
            onOpen() {
              open.value = true;
              p.place();
              (
                panel.querySelector<HTMLElement>(
                  "[autofocus],input:not([type=hidden]),select,textarea,button,a[href]",
                ) ?? panel
              ).focus({ preventScroll: true });
            },
            onClose() {
              open.value = false;
            },
          });
          effect(() => {
            if (open.value) p.open();
            else p.close(true);
          });
          panel.addEventListener("focusout", (e) => {
            const to = e.relatedTarget as Node | null;
            if (to && !at.contains(to)) p.close();
          });
          onCleanup(() => p.close());
        })
      }
    >
      {button}
      <div
        class="pop"
        role="dialog"
        aria-label={label}
        id={id}
        tabindex="-1"
        hidden
        ref={(el) => {
          panel = el;
        }}
      >
        {() => open.value && untrack(children)}
      </div>
    </span>
  );
}
