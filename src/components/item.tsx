/**
 * Small things that stand in others: a face, a line, a key, and the rows of a list that is no table.
 *
 *   <List label="People">
 *     <Item start={<Avatar name="Ada Lovelace" src="/ada.jpg" />} title="Ada Lovelace" note="Owner" href="/people/1" />
 *     <Item title="Send a mail" end={<Switch ... />} />
 *   </List>
 *   <Divider label="or" />        <Kbd keys="Mod+K" />
 *
 * Rows to sort, filter or pick are a <DataTable>. Looks: shapes/item.css.
 */
/** @jsxRuntime automatic */
/** @jsxImportSource dicranum */
import type { Child } from "../jsx-runtime";
import { signal } from "../reactive";
import { MAC } from "../ui/keys";

/** Up to two letters of a name: AL; the first sign of one written without spaces. */
export const initials = (name: string) => {
  const words = name.trim().split(/\s+/).filter(Boolean),
    first = (s: string | undefined) => [...(s ?? "")][0] ?? "";
  return (first(words[0]) + (words.length > 1 ? first(words.at(-1)) : "")).toUpperCase();
};
/** A person or a thing by its picture, or by its letters while there is none. */
export function Avatar({
  name,
  src,
  size,
  square,
  quiet,
}: {
  name: string;
  src?: string;
  size?: "small" | "large";
  /** For a thing: a shop, an app. */
  square?: boolean;
  /** The name stands beside it: a screen reader is not told twice. */
  quiet?: boolean;
}) {
  const failed = signal(!src);
  return (
    <span
      class="face"
      data-size={size}
      data-square={square}
      role={quiet ? undefined : "img"}
      aria-label={quiet ? undefined : name}
      aria-hidden={quiet || undefined}
    >
      {() =>
        failed.value ? (
          <span>{initials(name)}</span>
        ) : (
          <img
            src={src}
            alt=""
            loading="lazy"
            decoding="async"
            onError={() => {
              failed.value = true;
            }}
          />
        )
      }
    </span>
  );
}

/** A line between things, with a word in it or without; upright: between things side by side. */
export const Divider = ({ label, upright }: { label?: Child; upright?: boolean }) => (
  <div
    class="line"
    role={label ? undefined : "separator"}
    aria-orientation={upright && !label ? "vertical" : undefined}
    data-upright={upright}
  >
    {label && <span>{label}</span>}
  </div>
);

const NAMES: Record<string, [mac: string, other: string]> = {
  mod: ["⌘", "Ctrl"],
  ctrl: ["⌃", "Ctrl"],
  alt: ["⌥", "Alt"],
  shift: ["⇧", "Shift"],
  enter: ["↵", "Enter"],
  escape: ["esc", "Esc"],
  up: ["↑", "↑"],
  down: ["↓", "↓"],
  left: ["←", "←"],
  right: ["→", "→"],
};
/** Keys to press. Mod is ⌘ on a Mac and Ctrl elsewhere: "Mod+K", "Shift+Enter". */
export const Kbd = ({ keys }: { keys: string }) => (
  <kbd class="keys">
    {keys.split("+").map((k) => (
      <kbd>{NAMES[k.toLowerCase()]?.[MAC ? 0 : 1] ?? k}</kbd>
    ))}
  </kbd>
);

/** Rows under one another, in one box. */
export const List = ({ label, children }: { label?: string; children: Child }) => (
  <ul class="items" aria-label={label}>
    {children}
  </ul>
);
/** A row of a <List>: something at its start, a title with a line under it, something at its end. With href or onClick the whole row is pressed. */
export const Item = ({
  title,
  note,
  start,
  end,
  href,
  onClick,
  on,
  swipe,
}: {
  title: Child;
  note?: Child;
  start?: Child;
  /** A value, a <Badge>; a control of its own when the row itself is not pressed. */
  end?: Child;
  href?: string;
  onClick?: () => void;
  /** The one that is on show beside the list. */
  on?: boolean | (() => boolean);
  /** What a finger finds behind it: <SwipeActions>. */
  swipe?: Child;
}) => {
  const inside = (
      <>
        {start && <span class="item-start">{start}</span>}
        <span class="item-text">
          <span>{title}</span>
          {note && <small>{note}</small>}
        </span>
        {end && <span class="item-end">{end}</span>}
      </>
    ),
    now = on && (() => ((typeof on === "function" ? on() : on) ? "true" : undefined));
  return (
    <li>
      {href !== undefined ? (
        <a class="item" href={href} onClick={onClick} aria-current={now}>
          {inside}
        </a>
      ) : onClick ? (
        <button type="button" class="item" onClick={onClick} aria-current={now}>
          {inside}
        </button>
      ) : (
        <div class="item">{inside}</div>
      )}
      {swipe}
    </li>
  );
};
