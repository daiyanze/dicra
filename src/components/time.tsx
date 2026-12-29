/**
 * What happened one after another, and an address for a phone to read off a screen.
 *
 *   <Timeline label="Order 1042" items={[{ title: "Sent", time: "2 Dec, 09:14", note: "With DHL", tone: "good" }, { title: "Packed", time: "1 Dec" }]} />
 *   <QrCode label="Open this page on your phone" text={location.href} />
 *
 * What is still to come, in order, is <Steps>. Looks: shapes/time.css.
 */
/** @jsxRuntime automatic */
/** @jsxImportSource dicranum */
import type { Child } from "../jsx-runtime";
import { computed } from "../reactive";
import { qrCode } from "../qr";

export interface TimelineItem {
  title: Child;
  time?: Child;
  /** More under it: a sentence, a picture, a button. */
  note?: Child;
  /** In the place of the dot. */
  icon?: Child;
  tone?: "good" | "warn" | "bad";
}
export const Timeline = ({
  label,
  items,
}: {
  label?: string;
  items: readonly TimelineItem[] | (() => readonly TimelineItem[]);
}) => (
  <ol class="time" aria-label={label}>
    {() =>
      (typeof items === "function" ? items() : items).map((x) => (
        <li data-tone={x.tone}>
          <span class="time-dot" data-icon={!!x.icon} aria-hidden="true">
            {x.icon}
          </span>
          <div class="time-head">
            <span>{x.title}</span>
            {x.time && <small>{x.time}</small>}
          </div>
          {x.note && <div class="time-note">{x.note}</div>}
        </li>
      ))
    }
  </ol>
);

/** Black on white in every theme, with its white edge: a camera needs both. The address stands beside it in text too, for who has no second device. */
export const QrCode = ({
  text,
  label,
  size = 160,
}: {
  text: string | (() => string);
  /** What it opens, for a screen reader. */
  label: string;
  /** In px, with its edge. */
  size?: number;
}) => {
  const m = computed(() => qrCode(typeof text === "function" ? text() : text));
  return (
    <svg
      class="qr"
      role="img"
      aria-label={label}
      width={size}
      height={size}
      viewBox={() => `-4 -4 ${m.value.length + 8} ${m.value.length + 8}`}
      shape-rendering="crispEdges"
    >
      <path
        d={() =>
          m.value
            .flatMap((row, y) => {
              // a run of dark squares is one piece
              const out: string[] = [];
              for (let x = 0; x < row.length; x++) {
                const from = x;
                while (row[x]) x++;
                if (x > from) out.push(`M${from} ${y}h${x - from}v1h${from - x}z`);
              }
              return out;
            })
            .join("")
        }
      />
    </svg>
  );
};
