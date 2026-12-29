/**
 * A box over the page that must be dealt with first, on the browser's own <dialog>: the page behind takes no focus and no press, Escape closes
 * it, and the focus goes back to where it was.
 *
 *   const open = signal(false);
 *   <Button onClick={() => { open.value = true; }}>Rename</Button>
 *   <Dialog open={open} title="Rename the shop" actions={<Button kind="main" type="submit" form="rename">Save</Button>}>{() => <form id="rename">...</form>}</Dialog>
 *
 *   if (await ask({ title: "Delete 3 orders?", yes: "Delete", danger: true })) remove.run(ids);
 *
 * The child is a function: it is made each time the dialog opens and gone when it closes. side="right" makes it a panel along the edge, for
 * the details of a row. Looks: shapes/dialog.css.
 */
/** @jsxRuntime automatic */
/** @jsxImportSource dicranum */
import { oops } from "../dev";
import type { Child } from "../jsx-runtime";
import { effect, onCleanup, onMount, signal, type Signal } from "../reactive";
import { render } from "../render";
import { DIALOG_WORDS, type DialogWords } from "../words";
import { Button } from "./button";

let made = 0;
export interface DialogProps {
  open: Signal<boolean>;
  title: string;
  /** The buttons at its foot. The first field, or else the first button, has the focus; put autofocus on another to change that. */
  actions?: Child;
  /** Along an edge; full: the whole screen, for a form on a phone. From the foot a finger pulls it down again: <Sheet>. */
  side?: "right" | "left" | "bottom" | "full";
  /** Asked before Escape, the cross or a press outside closes it: false keeps it open, for a form with changes in it. */
  mayClose?: () => boolean;
  id?: string;
  words?: Partial<DialogWords>;
  children: () => Child;
}

export function Dialog(p: DialogProps) {
  if (typeof p.children !== "function")
    throw oops(
      `<Dialog title="${p.title}"> needs a function as its child, <Dialog ...>{() => <p>...</p>}</Dialog>: it is made anew each time the dialog opens.`,
    );
  const { open } = p,
    id = p.id ?? `dlg-${++made}`,
    words = { ...DIALOG_WORDS, ...p.words };
  const leave = () => {
    if (p.mayClose?.() !== false) open.value = false;
  };
  // a press that began inside (text being selected) and ended outside is not one outside
  let outside = false;
  const out = (e: MouseEvent & { currentTarget: HTMLElement }) => {
    const r = e.currentTarget.getBoundingClientRect();
    return (
      e.target === e.currentTarget &&
      (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
    );
  };
  return (
    <dialog
      class="dlg"
      data-side={p.side}
      aria-labelledby={id}
      onCancel={(e) => {
        if (e.target === e.currentTarget) {
          e.preventDefault();
          leave();
        }
      }}
      onClose={(e) => {
        if (e.target === e.currentTarget) open.value = false;
      }}
      onPointerDown={(e) => {
        outside = out(e);
      }}
      onClick={(e) => {
        if (outside && out(e)) leave();
        outside = false;
      }}
      ref={(el) =>
        onMount(() => {
          effect(() => {
            if (open.value) {
              if (!el.open) el.showModal();
            } else if (el.open) el.close();
          });
          onCleanup(() => {
            if (el.open) el.close();
          });
        })
      }
    >
      {() =>
        open.value && (
          <>
            <div class="dlg-head">
              <h2 id={id}>{p.title}</h2>
              <Button kind="quiet" size="small" label={words.close} icon="×" onClick={leave} />
            </div>
            <div class="dlg-body">{p.children()}</div>
            {p.actions && <div class="dlg-foot">{p.actions}</div>}
          </>
        )
      }
    </dialog>
  );
}

/** Shows a dialog that is on no page, once: what done() was given, or none when it was left. For ask(), choose() and the like. */
export const once = <T,>(
  none: T,
  draw: (open: Signal<boolean>, done: (value: T) => void) => Child,
): Promise<T> =>
  new Promise((ok) => {
    const open = signal(true),
      box = document.createElement("div");
    let said = none;
    // where the question was asked from may have a theme of its own
    (document.activeElement?.closest("[data-ui]") ?? document.body).append(box);
    const stop = render(box, () => {
      effect(() => {
        if (!open.value)
          queueMicrotask(() => {
            stop();
            box.remove();
            ok(said);
          });
      });
      return draw(open, (value) => {
        said = value;
        open.value = false;
      });
    });
  });

export interface AskOptions {
  title: string;
  /** What will happen. */
  text?: Child;
  yes?: string;
  no?: string;
  /** What is done cannot be taken back: the button says so in its colour, and No has the focus. */
  danger?: boolean;
  words?: Partial<DialogWords>;
}
/** Asks before something is done: true for yes; false for no, Escape and a press outside. */
export const ask = (o: AskOptions): Promise<boolean> =>
  once(false, (open, done) => {
    const words = { ...DIALOG_WORDS, ...o.words };
    return (
      <Dialog
        open={open}
        title={o.title}
        words={words}
        actions={
          <>
            <Button autofocus={o.danger} onClick={() => done(false)}>
              {o.no ?? words.no}
            </Button>
            <Button
              autofocus={!o.danger}
              kind={o.danger ? "danger" : "main"}
              onClick={() => done(true)}
            >
              {o.yes ?? words.yes}
            </Button>
          </>
        }
      >
        {() => o.text}
      </Dialog>
    );
  });
