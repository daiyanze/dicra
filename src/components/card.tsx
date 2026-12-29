/**
 * What an overview is made of: a box with a title, a number that stands for itself, and the grey shapes that wait for either.
 *
 *   <Card title="Orders" actions={<Button size="small">Export</Button>}><LineChart ... /></Card>
 *   <StatCard label="Revenue" value="$12.4K" change={0.12} note="than last month" trend={[3, 5, 4, 8]} />
 *   <Wait for={load("/api/day")} fallback={<Skeleton lines={3} />}>{(day) => <Day day={day} />}</Wait>
 *
 * <div class="cards"> sets cards side by side, as many as fit. Looks: shapes/card.css.
 */
/** @jsxRuntime automatic */
/** @jsxImportSource dicranum */
import type { Child } from "../jsx-runtime";
import { CARD_WORDS, type CardWords } from "../words";
import { Sparkline } from "./charts";

let made = 0;
/** A part of the page with its own heading. level: 2 unless the page is deeper in. */
export function Card({
  title,
  actions,
  level = 2,
  id = `card-${++made}`,
  children,
}: {
  title?: Child;
  actions?: Child;
  level?: 2 | 3 | 4;
  /** One of a kind on the page. Give it when the page is drawn on a server first. */ id?: string;
  children?: Child;
}) {
  const H = `h${level}` as "h2";
  return (
    <section class="card" aria-labelledby={title ? id : undefined}>
      {(title || actions) && (
        <div class="card-head">
          {title && <H id={id}>{title}</H>}
          {actions}
        </div>
      )}
      {children}
    </section>
  );
}

export interface StatCardProps {
  label: string;
  /** Written out: "1,284", "$12.4K". A function for one that changes. */
  value: Child;
  /** How much it moved, as a part of 1: 0.12 is 12% up. null when there is nothing to compare with. */
  change?: number | null | (() => number | null);
  /** Which way is good news. "none" leaves the colour out. */
  good?: "up" | "down" | "none";
  /** Compared with what: "than last month". */
  note?: string;
  /** The numbers behind it, for a small line. */
  trend?: readonly (number | null)[];
  /** The whole card leads there. */
  href?: string;
  /** Grey shapes in the size of the card, while its number is on its way. */
  loading?: () => boolean;
  words?: Partial<CardWords>;
}
export function StatCard(p: StatCardProps) {
  const words = { ...CARD_WORDS, ...p.words },
    good = p.good ?? "up";
  // a function in the live part, not a component: it is worked out again when what it reads changes
  const change = () => {
    const n = typeof p.change === "function" ? p.change() : p.change;
    if (n === undefined || n === null || !Number.isFinite(n)) return <>{p.note}</>;
    const part = Math.abs(n),
      text = part.toLocaleString(words.locale, {
        style: "percent",
        maximumFractionDigits: part < 0.1 ? 1 : 0,
      }),
      flat = !Number(text.replace(/\D/g, ""));
    const tone = flat || good === "none" ? undefined : n > 0 === (good === "up") ? "good" : "bad";
    return (
      <>
        <b data-tone={tone}>
          {!flat && <span aria-hidden="true">{n > 0 ? "▲ " : "▼ "}</span>}
          <span class="ui-sr">{flat ? words.same : n > 0 ? words.up : words.down} </span>
          {text}
        </b>{" "}
        {p.note}
      </>
    );
  };
  const wait = () => !!p.loading?.();
  return (
    <div class="stat" aria-busy={wait}>
      <div class="stat-label">
        {p.href === undefined ? p.label : <a href={p.href}>{p.label}</a>}
      </div>
      <div class="stat-value">{() => (wait() ? <Skeleton width="5em" /> : p.value)}</div>
      {(p.change !== undefined || p.note) && (
        <div class="stat-change">{() => (wait() ? <Skeleton width="8em" /> : change())}</div>
      )}
      {p.trend && (
        <Sparkline label={p.label} values={p.trend} area words={{ locale: words.locale }} />
      )}
    </div>
  );
}

/** Grey shapes where something will be: lines of text, or a box with a height. A screen reader hears label once. */
export const Skeleton = ({
  lines = 1,
  width,
  height,
  label,
}: {
  lines?: number;
  width?: string;
  height?: string;
  label?: string;
}) => (
  <span class="skel" role={label ? "status" : undefined}>
    {label && <span class="ui-sr">{label}</span>}
    {Array.from({ length: height ? 1 : lines }, (_, i) => (
      <i
        aria-hidden="true"
        style={`width:${width ?? (lines > 1 && i === lines - 1 ? "60%" : "100%")}${height ? `;height:${height}` : ""}`}
      />
    ))}
  </span>
);
