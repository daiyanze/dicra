/**
 * What comes up from the foot of a phone: a sheet over the page, and a few things to choose from.
 *
 *   <Sheet open={open} title="Filters" actions={<Button kind="main" onClick={apply}>Show 24</Button>}>{() => <Filters />}</Sheet>       open = signal(false)
 *   const what = await choose({ title: "Photo", items: [{ label: "Take one", value: "camera" }, { label: "Remove", value: "none", danger: true }] });
 *
 * A sheet is a <Dialog side="bottom"> that a finger can pull down again. On a wide screen it stands in the middle, as a dialog. Looks: shapes/sheet.css.
 */
/** @jsxRuntime automatic */
/** @jsxImportSource dicranum */
import type { Child } from "../jsx-runtime";
import { DIALOG_WORDS, type DialogWords } from "../words";
import { Button } from "./button";
import { Dialog, once, type DialogProps } from "./dialog";

/** Pulled down by its head: past a third of it, or with a flick, it closes, if mayClose lets it. */
const pull = (el: HTMLElement) => {
  // in the page only once what is round it is
  queueMicrotask(() => {
    const dlg = el.closest("dialog");
    if (!dlg) return;
    let from = 0,
      id = -1,
      last = 0,
      speed = 0,
      when = 0;
    const heads = [el, dlg.querySelector<HTMLElement>(".dlg-head")!];
    const end = (e: PointerEvent) => {
      if (e.pointerId !== id) return;
      id = -1;
      const by = e.type === "pointerup" ? last - from : 0,
        h = dlg.offsetHeight;
      dlg.style.transition = "";
      if (by > h / 3 || (by > 24 && speed > 0.5)) {
        // <Dialog> hears this, and asks mayClose
        dlg.dispatchEvent(new Event("cancel", { cancelable: true }));
      }
      dlg.style.translate = "";
    };
    for (const x of heads) {
      x.style.touchAction = "none";
      x.addEventListener("pointerdown", (e) => {
        if (e.button || (e.target as Element).closest("button")) return;
        id = e.pointerId;
        from = last = e.clientY;
        when = e.timeStamp;
        speed = 0;
        x.setPointerCapture?.(id);
        dlg.style.transition = "none";
      });
      x.addEventListener("pointermove", (e) => {
        if (e.pointerId !== id) return;
        speed = (e.clientY - last) / Math.max(1, e.timeStamp - when);
        last = e.clientY;
        when = e.timeStamp;
        // upwards it gives only a little
        const by = last - from;
        dlg.style.translate = `0 ${by > 0 ? by : by / 8}px`;
      });
      x.addEventListener("pointerup", end);
      x.addEventListener("pointercancel", end);
    }
  });
};
export const Sheet = (p: Omit<DialogProps, "side">) => (
  <Dialog {...p} side="bottom">
    {() => (
      <>
        <span class="sheet-grab" aria-hidden="true" ref={pull} />
        {p.children()}
      </>
    )}
  </Dialog>
);

export interface ChooseOptions<T> {
  title: string;
  text?: Child;
  items: readonly {
    label: string;
    value: T;
    icon?: Child;
    danger?: boolean;
    disabled?: boolean;
  }[];
  /** The button that leaves without choosing. */
  no?: string;
  words?: Partial<DialogWords>;
}
/** A few things to do or to pick, from the foot of the page. undefined: none was chosen. */
export const choose = <T,>(o: ChooseOptions<T>): Promise<T | undefined> =>
  once<T | undefined>(undefined, (open, done) => (
    <Sheet open={open} title={o.title} words={o.words}>
      {() => (
        <>
          {o.text && <p>{o.text}</p>}
          <div class="sheet-acts">
            {o.items.map((x) => (
              <Button
                kind={x.danger ? "danger" : undefined}
                icon={x.icon}
                disabled={x.disabled}
                onClick={() => done(x.value)}
              >
                {x.label}
              </Button>
            ))}
            <Button kind="quiet" onClick={() => done(undefined)}>
              {o.no ?? o.words?.no ?? DIALOG_WORDS.no}
            </Button>
          </div>
        </>
      )}
    </Sheet>
  ));
