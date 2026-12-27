/**
 * The frame of an app: links at the side, the page beside them. On a narrow screen the side folds away behind a button.
 *
 *   const path = signal("/");
 *   let outlet!: HTMLElement;
 *   render(document.body, () => <Shell name="Shop admin" path={() => path.value} outlet={(el) => { outlet = el; }}
 *     links={[{ href: "/", label: "Overview" }, { title: "Sales", links: [{ href: "/orders", label: "Orders" }] }]} />);
 *   startRouter({ outlet, before: (ctx) => { path.value = ctx.path; }, routes });
 *
 * The link whose address the path is, or begins with, is marked: the longest one. Looks: shapes/shell.css.
 */
/** @jsxRuntime automatic */
/** @jsxImportSource dicra */
import type { Child } from "../jsx-runtime";
import { computed, onCleanup, onMount } from "../reactive";
import { SHELL_WORDS, type ShellWords } from "../words";

export interface ShellLink {
  href: string;
  label: string;
  icon?: Child;
  /** after the label: a count */ badge?: Child;
}
export interface ShellGroup {
  title: string;
  links: readonly ShellLink[];
}
export interface ShellProps {
  name: Child;
  links: readonly (ShellLink | ShellGroup)[];
  /** The path on screen, for the link to mark. */
  path: () => string;
  /** Takes the element that pages are drawn in, for startRouter. */
  outlet?: (el: HTMLElement) => void;
  /** At the right of the bar over the page, and at the foot of the side. */
  bar?: Child;
  foot?: Child;
  words?: Partial<ShellWords>;
  /** The page, for an app without the router. */
  children?: Child;
}
/** Narrower than this the side is a panel that opens over the page (shapes/shell.css has the same number). */
const NARROW = "(max-width:760px)";

export function Shell(p: ShellProps) {
  const words = { ...SHELL_WORDS, ...p.words },
    all = p.links.flatMap((l) => ("links" in l ? l.links : [l]));
  const at = () => p.path().split(/[?#]/)[0];
  const now = computed(() => {
    const path = at();
    return all
      .filter((l) => path === l.href || (l.href !== "/" && path.startsWith(`${l.href}/`)))
      .sort((a, b) => b.href.length - a.href.length)[0]?.href;
  });
  const Link = ({ l }: { l: ShellLink }) => (
    <li>
      <a
        href={l.href}
        aria-current={() =>
          now.value === l.href ? (at() === l.href ? "page" : "true") : undefined
        }
      >
        {l.icon && (
          <span class="shell-icon" aria-hidden="true">
            {l.icon}
          </span>
        )}
        <span>{l.label}</span>
        {l.badge && <small>{l.badge}</small>}
      </a>
    </li>
  );
  let main!: HTMLElement;
  // the browser's own popover on a narrow screen: over everything, closed by Escape and a press outside; on a wide one a plain column
  const side = (el: HTMLElement) =>
    onMount(() => {
      const narrow = matchMedia(NARROW),
        set = () => {
          if (narrow.matches) el.popover = "auto";
          else el.removeAttribute("popover");
        };
      set();
      narrow.addEventListener("change", set);
      onCleanup(() => narrow.removeEventListener("change", set));
      el.addEventListener("click", (e) => {
        if ((e.target as Element).closest("a") && el.matches("[popover]:popover-open"))
          el.hidePopover();
      });
    });
  return (
    <div class="shell">
      <button type="button" class="btn shell-skip" onClick={() => main.focus()}>
        {words.skip}
      </button>
      <div class="shell-side" id="shell-side" ref={side}>
        <div class="shell-name">{p.name}</div>
        <nav aria-label={words.nav}>
          <ul>
            {p.links.map((l) =>
              "links" in l ? (
                <li>
                  <span class="shell-title">{l.title}</span>
                  <ul>
                    {l.links.map((x) => (
                      <Link l={x} />
                    ))}
                  </ul>
                </li>
              ) : (
                <Link l={l} />
              ),
            )}
          </ul>
        </nav>
        {p.foot && <div class="shell-foot">{p.foot}</div>}
      </div>
      <div class="shell-page">
        <div class="shell-bar">
          <button type="button" class="btn shell-menu" data-kind="quiet" popovertarget="shell-side">
            <span aria-hidden="true">☰</span> {words.menu}
          </button>
          {p.bar}
        </div>
        <main
          id="shell-main"
          class="ui-outlet"
          tabindex="-1"
          ref={(el) => {
            main = el;
            p.outlet?.(el);
          }}
        >
          {p.children}
        </main>
      </div>
    </div>
  );
}
