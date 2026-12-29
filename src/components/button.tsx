/**
 * A button, or a link that looks like one.
 *
 *   <Button onClick={save} busy={() => rename.busy.value}>Save</Button>
 *   <Button kind="danger" onClick={remove}>Delete</Button>        <Button href="/orders">All orders</Button>
 *   <Button label="Close" icon={<svg .../>} />
 *
 * It is type="button" unless told: in a form, type="submit". Looks: shapes/button.css, on any <button class="btn" data-kind="main"> too.
 */
/** @jsxRuntime automatic */
/** @jsxImportSource dicranum */
import { oops } from "../dev";
import type { Child, JSX } from "../jsx-runtime";

export interface ButtonProps
  extends Omit<JSX.IntrinsicElements["button"], "class" | "children" | "disabled"> {
  /** main: the one thing to do here. danger: it takes something away. quiet: no box until it is pointed at. Default: an ordinary one. */
  kind?: "main" | "danger" | "quiet";
  size?: "small";
  /** Before the text; alone, with label. */
  icon?: Child;
  /** What it does in words, for a button that shows only an icon. */
  label?: string;
  disabled?: boolean | (() => boolean);
  /** While true it turns, says so to a screen reader, keeps the focus, and takes no press. */
  busy?: () => boolean;
  /** Makes it a link. */
  href?: string;
  /** On a link: the file name it is saved under, instead of being opened. */
  download?: string;
  children?: Child;
}

export function Button({
  kind,
  size,
  icon,
  label,
  busy,
  href,
  download,
  disabled,
  onClick,
  children,
  ...rest
}: ButtonProps) {
  const bare = children === undefined || children === null || children === false || children === "";
  if (bare && !label)
    throw oops(
      `<Button> shows no text, so a screen reader has nothing to say. Give it label="Close", or a text between its tags.`,
    );
  const look = {
      class: "btn",
      "data-kind": kind,
      "data-size": size,
      "data-bare": bare,
      "aria-label": label,
    },
    inner = (
      <>
        {icon && (
          <span class="btn-icon" aria-hidden="true">
            {icon}
          </span>
        )}
        {children}
      </>
    );
  if (href !== undefined)
    return (
      <a {...look} href={href} download={download}>
        {inner}
      </a>
    );
  return (
    <button
      type="button"
      {...rest}
      {...look}
      disabled={disabled}
      aria-busy={busy}
      aria-disabled={busy}
      onClick={(e) => {
        // Safari leaves the focus where it was when a button is pressed: a dialog it opens could not give it back
        if (e.detail) e.currentTarget.focus({ preventScroll: true });
        if (busy?.()) {
          e.preventDefault();
          e.stopImmediatePropagation();
        } else onClick?.(e);
      }}
    >
      {inner}
    </button>
  );
}
