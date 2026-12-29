/**
 * The frame of an app on a phone: a bar with the title over the page, the page, the main places at the foot, and one button over it all.
 *
 *   const path = signal("/");
 *   let outlet!: HTMLElement;
 *   render(document.body, () => <Screen outlet={(el) => { outlet = el; }}
 *     foot={<TabBar path={() => path.value} links={[{ href: "/", label: "Today", icon: <Sun /> }, { href: "/orders", label: "Orders", icon: <Box />, badge: 3 }]} />} />);
 *   startRouter({ outlet, before: (ctx) => { path.value = ctx.path; }, routes });
 *   // in a page:  <NavBar title="Order 1042" back="/orders" end={<Button kind="quiet">Edit</Button>} />       <Fab label="New order" icon={<Plus />} href="/orders/new" />
 *
 * Three to five places; more, or a wide screen: <Shell>. All of it keeps clear of the notch, the foot and the keyboard. Looks: shapes/appbar.css.
 */
/** @jsxRuntime automatic */
/** @jsxImportSource dicranum */
import type { Child } from "../jsx-runtime";
import { nearest } from "../links";
import { computed } from "../reactive";
import { TOUCH_WORDS } from "../words";
import { Button, type ButtonProps } from "./button";
import type { ShellLink } from "./shell";

/** The page between two bars that stay. The page scrolls, the bars do not. */
export const Screen = ({
  top,
  foot,
  outlet,
  children,
}: {
  /** Stays on every page. A <NavBar> of one page goes into that page: it stays at its top too. */
  top?: Child;
  foot?: Child;
  /** Takes the element that pages are drawn in, for startRouter. */
  outlet?: (el: HTMLElement) => void;
  children?: Child;
}) => (
  <div class="screen">
    {top}
    <main class="ui-outlet" tabindex="-1" ref={outlet}>
      {children}
    </main>
    {foot}
  </div>
);

/** The title of a page, the way back at its left and what can be done at its right. */
export const NavBar = ({
  title,
  back,
  backLabel = TOUCH_WORDS.back,
  end,
}: {
  title: Child;
  /** The page above this one; or what to do. */
  back?: string | (() => void);
  /** What the arrow says to a screen reader. */
  backLabel?: string;
  end?: Child;
}) => (
  <header class="navbar">
    <span class="navbar-start">
      {back !== undefined && (
        <Button
          kind="quiet"
          label={backLabel}
          icon={<i class="navbar-back" />}
          {...(typeof back === "string" ? { href: back } : { onClick: back })}
        />
      )}
    </span>
    <h1>{title}</h1>
    <span class="navbar-end">{end}</span>
  </header>
);

/** The main places of an app. The one the path is in, or under, is marked; pressed again, its page goes to its top. */
export function TabBar({
  links,
  path,
  label = TOUCH_WORDS.places,
}: {
  links: readonly ShellLink[];
  /** The path on screen, for the place to mark. */
  path: () => string;
  label?: string;
}) {
  const at = () => path().split(/[?#]/)[0],
    now = computed(() => nearest(links, at()));
  return (
    <nav class="tabbar" aria-label={label}>
      {links.map((l) => (
        <a
          href={l.href}
          aria-current={() =>
            now.value === l.href ? (at() === l.href ? "page" : "true") : undefined
          }
          onClick={(e) => {
            if (at() !== l.href) return;
            const page = e.currentTarget.closest(".screen")?.querySelector("main");
            (page ?? document.scrollingElement)?.scrollTo({ top: 0, behavior: "smooth" });
          }}
        >
          <span class="tabbar-icon">
            <span aria-hidden="true">{l.icon}</span>
            {l.badge && <small>{l.badge}</small>}
          </span>
          <span>{l.label}</span>
        </a>
      ))}
    </nav>
  );
}

/** The one thing most often done here, over the page at its lower corner. Without wide only its icon shows. */
export const Fab = ({
  label,
  wide,
  ...rest
}: Omit<ButtonProps, "kind" | "size" | "children"> & { label: string; wide?: boolean }) => (
  <div class="fab">
    <Button kind="main" {...rest} label={wide ? undefined : label}>
      {wide && label}
    </Button>
  </div>
);
