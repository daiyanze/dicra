/**
 * How things stand: a message that stays, work on its way, and nothing there yet.
 *
 *   <Alert tone="warn" title="Your card runs out this month" actions={<Button size="small" href="/billing">Renew</Button>}>Orders stop on 1 January.</Alert>
 *   <Spinner label="Loading orders" />
 *   <Progress label="Uploading" value={() => sent.value} />                     0 to 1; null while nobody knows
 *   <Empty title="No orders yet" actions={<Button kind="main" href="/new">New order</Button>}>They show here as they come in.</Empty>
 *
 * What went well and needs nothing is toast(). Rows, cards and pages on their way are better as <Skeleton>. Looks: shapes/notice.css.
 */
/** @jsxRuntime automatic */
/** @jsxImportSource dicranum */
import type { Child } from "../jsx-runtime";
import { signal } from "../reactive";
import { DIALOG_WORDS, type DialogWords } from "../words";
import { Button } from "./button";
import type { Tone } from "./page";

const MARKS: Record<Tone | "info", Child> = { info: "i", good: "✓", warn: "!", bad: "!" };
/** A message that stays where it is. It is read out when it comes later than the page. */
export function Alert({
  tone,
  title,
  icon,
  actions,
  onClose,
  words,
  children,
}: {
  /** Left out: something to know. */
  tone?: Tone;
  title?: Child;
  /** In place of the mark; false: none. */
  icon?: Child;
  actions?: Child;
  /** It can be put away, by a cross; runs when it was. */
  onClose?: () => void;
  words?: Partial<Pick<DialogWords, "close">>;
  children?: Child;
}) {
  const gone = signal(false);
  return (
    <>
      {() =>
        !gone.value && (
          <div
            class="alert"
            data-tone={tone}
            role={tone === "bad" || tone === "warn" ? "alert" : "status"}
          >
            {icon !== false && (
              <span class="alert-mark" aria-hidden="true">
                {icon ?? MARKS[tone ?? "info"]}
              </span>
            )}
            <div class="alert-text">
              {title && <b>{title}</b>}
              {children && <div>{children}</div>}
              {actions && <div class="alert-foot">{actions}</div>}
            </div>
            {onClose && (
              <Button
                kind="quiet"
                size="small"
                label={words?.close ?? DIALOG_WORDS.close}
                icon="×"
                onClick={() => {
                  gone.value = true;
                  onClose();
                }}
              />
            )}
          </div>
        )
      }
    </>
  );
}

/** Work that takes a moment, in a small place. A <Button busy> has its own. */
export const Spinner = ({
  label,
  size,
}: {
  /** Says so to a screen reader. */
  label: string;
  size?: "small" | "large";
}) => (
  <span class="spin" role="status" data-size={size}>
    <span class="ui-sr">{label}</span>
  </span>
);

const part = (v: number | null) => (v === null ? null : Math.max(0, Math.min(1, v)));
/** How far it is: a line, or a ring with the number in it. */
export function Progress({
  label,
  hideLabel,
  value,
  text = (v) => `${Math.round(v * 100)}%`,
  ring,
  tone,
}: {
  label: string;
  /** The label is only for screen readers. */
  hideLabel?: boolean;
  /** From 0 to 1; null while nobody knows. */
  value: number | null | (() => number | null);
  /** What stands beside it: "3 of 8". Default: the percentage. */
  text?: (value: number) => string;
  ring?: boolean;
  tone?: Tone;
}) {
  const now = () => part(typeof value === "function" ? value() : value),
    words = () => {
      const v = now();
      return v === null ? "" : text(v);
    };
  return (
    <div class="prog" data-ring={ring} data-tone={tone}>
      <span class={{ "prog-label": true, "ui-sr": hideLabel }} aria-hidden="true">
        {label}
      </span>
      <span class="prog-value" aria-hidden="true">
        {words}
      </span>
      <div
        class="prog-bar"
        role="progressbar"
        aria-label={label}
        aria-valuemin="0"
        aria-valuemax="100"
        aria-valuenow={() => {
          const v = now();
          return v === null ? undefined : Math.round(v * 100);
        }}
        aria-valuetext={() => words() || undefined}
        style={() => `--prog:${now() ?? 0.3}`}
      />
    </div>
  );
}

/** Where rows, cards or an answer would be, and there are none: why, and what to do. */
export const Empty = ({
  title,
  icon,
  actions,
  children,
}: {
  title: Child;
  icon?: Child;
  actions?: Child;
  children?: Child;
}) => (
  <div class="empty">
    {icon && (
      <span class="empty-icon" aria-hidden="true">
        {icon}
      </span>
    )}
    <b>{title}</b>
    {children && <div>{children}</div>}
    {actions && <div class="empty-foot">{actions}</div>}
  </div>
);
