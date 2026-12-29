/**
 * Rows of things to do: the menus of an app, and the tools over what is worked on.
 *
 *   <Menubar label="Report" menus={[{ label: "File", items: [{ label: "New", run: add }] }, { label: "View", items: [...] }]} />
 *   <Toolbar label="Text"><Button kind="quiet">Bold</Button><Divider upright /><Button kind="quiet">Link</Button></Toolbar>
 *
 * Each is one stop of the Tab key; the arrows go along it. The pages of an app are links, in <Shell>. Looks: shapes/bars.css.
 */
/** @jsxRuntime automatic */
/** @jsxImportSource dicranum */
import type { MenuBehaviour } from "../headless/menu";
import type { Child } from "../jsx-runtime";
import { onMount } from "../reactive";
import { away, MenuPanel, type MenuItems } from "./menu";

export function Menubar({
  label,
  menus,
}: {
  label: string;
  menus: readonly { label: string; items: MenuItems }[];
}) {
  const buttons: HTMLElement[] = [],
    all: MenuBehaviour[] = [];
  let bar!: HTMLElement,
    offs: (() => void)[] = [];
  const n = menus.length,
    openAt = () => all.findIndex((m) => m.isOpen());
  const stop = (i: number) => {
    buttons.forEach((b, j) => {
      b.tabIndex = i === j ? 0 : -1;
    });
  };
  const show = (i: number, focus?: "first" | "last") => {
    const now = openAt();
    if (now >= 0 && now !== i) all[now].hide();
    stop(i);
    if (!focus) buttons[i].focus();
    all[i].show({ rect: buttons[i].getBoundingClientRect() }, focus);
  };
  const go = (i: number, way: number) => {
    const to = (i + way + n) % n;
    if (openAt() >= 0) show(to, "first");
    else {
      stop(to);
      buttons[to].focus();
    }
  };
  return (
    <div
      class="mbar"
      role="menubar"
      aria-label={label}
      ref={(el) => {
        bar = el;
      }}
    >
      {menus.map((m, i) => (
        <span>
          <button
            type="button"
            role="menuitem"
            aria-haspopup="menu"
            aria-expanded="false"
            tabindex={i ? -1 : 0}
            ref={(el) => {
              buttons[i] = el;
            }}
            onClick={() => {
              if (all[i].isOpen()) all[i].hide();
              else show(i, "first");
            }}
            // with one open, the others open under the pointer
            onPointerEnter={(e) => {
              const now = openAt();
              if (e.pointerType !== "touch" && now >= 0 && now !== i) show(i);
            }}
            onKeyDown={(e) => {
              const k = e.key;
              if (k === "ArrowRight" || k === "ArrowLeft") go(i, k === "ArrowRight" ? 1 : -1);
              else if (k === "ArrowDown") show(i, "first");
              else if (k === "ArrowUp") show(i, "last");
              else if (k === "Home" || k === "End") go(k === "Home" ? 0 : n - 1, 0);
              else if (k === "Escape" && all[i].isOpen()) all[i].hide();
              else return;
              e.preventDefault();
              e.stopPropagation();
            }}
          >
            {m.label}
          </button>
          <MenuPanel
            label={m.label}
            items={m.items}
            close={(refocus) => {
              all[i].hide();
              if (refocus) buttons[i].focus();
            }}
            menu={(make) =>
              (all[i] = make({
                close(refocus) {
                  all[i].hide();
                  if (refocus) buttons[i].focus();
                },
                aside: (way) => go(i, way),
                onShow() {
                  buttons[i].setAttribute("aria-expanded", "true");
                  offs.push(...away(bar, () => all[i].hide()));
                },
                onHide() {
                  buttons[i].setAttribute("aria-expanded", "false");
                  for (const off of offs.splice(0)) off();
                },
              }))
            }
          />
        </span>
      ))}
    </div>
  );
}

const STOPS = "button:not(:disabled),a[href],input:not(:disabled),select:not(:disabled),[tabindex]";
/** The tools over a text, a picture, a table. */
export function Toolbar({ label, children }: { label: string; children: Child }) {
  let bar!: HTMLElement;
  const stops = () =>
    // what lies in a menu or a box of one of them is no stop of the bar
    [...bar.querySelectorAll<HTMLElement>(STOPS)].filter(
      (x) => !x.closest("[role=menu],[role=dialog],[role=listbox],[hidden]"),
    );
  const stop = (at?: Element | null) => {
    const all = stops(),
      on = all.includes(at as HTMLElement) ? at : (all.find((x) => x.tabIndex === 0) ?? all[0]);
    for (const x of all) x.tabIndex = x === on ? 0 : -1;
  };
  return (
    <div
      class="tools"
      role="toolbar"
      aria-label={label}
      ref={(el) => {
        bar = el;
        onMount(() => stop());
      }}
      onFocusIn={(e) => {
        if (stops().includes(e.target as HTMLElement)) stop(e.target as Element);
      }}
      onKeyDown={(e) => {
        const at = e.target as HTMLElement,
          all = stops(),
          i = all.indexOf(at),
          to = { ArrowRight: i + 1, ArrowLeft: i - 1 + all.length, Home: 0, End: all.length - 1 }[
            e.key
          ];
        // in a text field the arrows move in the text
        if (
          to === undefined ||
          i < 0 ||
          e.defaultPrevented ||
          at.matches("input:not([type=checkbox],[type=radio]),select")
        )
          return;
        e.preventDefault();
        all[to % all.length].focus();
      }}
    >
      {children}
    </div>
  );
}
