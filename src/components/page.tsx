/**
 * What stands on a page round its data.
 *
 *   <PageHead title="Order 1042" back={{ href: "/orders", label: "Orders" }} actions={<Button>Refund</Button>}>Placed on 5 December</PageHead>
 *   <Facts items={[["Customer", order.customer], ["Status", <Badge tone="good">Paid</Badge>]]} />
 *
 * Looks: shapes/page.css.
 */
import type { Child } from "../jsx-runtime";

/** The title of a page, once on it, with the way back and what can be done here. The child is a line under the title. */
export const PageHead = ({ title, back, actions, children }: { title: Child; back?: { href: string; label: string }; actions?: Child; children?: Child }) => (
  <header class="head">
    <div class="head-text">{back && <a class="head-back" href={back.href}><span aria-hidden="true">‹ </span>{back.label}</a>}<h1>{title}</h1>{children && <p>{children}</p>}</div>
    {actions && <div class="head-actions">{actions}</div>}
  </header>
);

/** Names and what they are: the fields of one thing. What is null, undefined or "" shows as a dash. */
export const Facts = ({ items }: { items: readonly (readonly [name: string, value: Child])[] }) => (
  <dl class="facts">{items.map(([name, value]) => <div><dt>{name}</dt><dd>{value ?? "–"}</dd></div>)}</dl>
);

export type Tone = "good" | "warn" | "bad";
/** A state in a word. The word says it; the colour only helps. */
export const Badge = ({ tone, children }: { tone?: Tone; children: Child }) => <span class="badge" data-tone={tone}>{children}</span>;
