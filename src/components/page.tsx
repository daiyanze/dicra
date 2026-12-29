/**
 * What stands on a page round its data.
 *
 *   <PageHead title="Order 1042" back={{ href: "/orders", label: "Orders" }} actions={<Button>Refund</Button>}>Placed on 5 December</PageHead>
 *   <Facts items={[["Customer", order.customer], ["Status", <Badge tone="good">Paid</Badge>]]} />
 *
 * Looks: shapes/page.css.
 */
/** @jsxRuntime automatic */
/** @jsxImportSource dicranum */
import type { Child } from "../jsx-runtime";
import { effect, onCleanup, onMount } from "../reactive";

/** What the document was called before a page named it, and the page that names it now. */
let site = "",
  naming: object | undefined;
/** The title of a page, once on it, with the way back and what can be done here. The child is a line under the title. It names the browser's tab too: "Order 1042 · Shop". */
export const PageHead = ({
  title,
  back,
  actions,
  tabTitle,
  children,
}: {
  title: Child;
  back?: { href: string; label: string };
  actions?: Child;
  /** Another name for the browser's tab, a function when it changes; false leaves the tab alone. */ tabTitle?:
    | string
    | false
    | (() => string);
  children?: Child;
}) => {
  let h1!: HTMLElement;
  if (tabTitle !== false)
    onMount(() => {
      if (!naming) site = document.title;
      const me = (naming = {});
      effect(() => {
        const t = (typeof tabTitle === "function" ? tabTitle() : tabTitle) ?? h1.textContent;
        document.title = t && site && t !== site ? `${t} · ${site}` : t || site;
      });
      // the next page has named itself by the time this one goes
      onCleanup(() => {
        if (naming === me) {
          naming = undefined;
          document.title = site;
        }
      });
    });
  return (
    <header class="head">
      <div class="head-text">
        {back && (
          <a class="head-back" href={back.href}>
            <span aria-hidden="true">‹ </span>
            {back.label}
          </a>
        )}
        <h1
          ref={(el) => {
            h1 = el;
          }}
        >
          {title}
        </h1>
        {children && <p>{children}</p>}
      </div>
      {actions && <div class="head-actions">{actions}</div>}
    </header>
  );
};

/** Names and what they are: the fields of one thing. What is null, undefined or "" shows as a dash. */
export const Facts = ({ items }: { items: readonly (readonly [name: string, value: Child])[] }) => (
  <dl class="facts">
    {items.map(([name, value]) => (
      <div>
        <dt>{name}</dt>
        <dd>{value ?? "–"}</dd>
      </div>
    ))}
  </dl>
);

export type Tone = "good" | "warn" | "bad";
/** A state in a word. The word says it; the colour only helps. */
export const Badge = ({ tone, children }: { tone?: Tone; children: Child }) => (
  <span class="badge" data-tone={tone}>
    {children}
  </span>
);
