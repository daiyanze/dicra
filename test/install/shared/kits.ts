/** The walk through a page of kits-react or kits-vue, by the page itself: test:package opens it, and hears what went wrong. */
const wait = async (what: string, ok: () => unknown) => {
  for (let i = 0; i < 100; i++) {
    if (ok()) return;
    await new Promise((r) => setTimeout(r, 20));
  }
  throw new Error(`waited for: ${what}`);
};
/** As somebody presses it: the pointer first, which closes what is open elsewhere and moves the focus. */
const press = (el: HTMLElement) => {
  el.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, cancelable: true }));
  if (el.matches("button, input")) el.focus();
  el.click();
};
const escape = () => document.activeElement!.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", code: "Escape", bubbles: true, cancelable: true, composed: true }));
const all = (root: ParentNode, s: string) => [...root.querySelectorAll<HTMLElement>(s)];
const shown = (el: HTMLElement | undefined) => !!el?.isConnected && el.getClientRects().length > 0;
const button = (root: ParentNode, text: string) => all(root, "button").find((b) => b.textContent!.trim() === text)!;
const fieldIn = (root: ParentNode, text: string) => all(root, ".fld").find((f) => f.querySelector("label")?.textContent === text)!;

/** In a dialog that this opens, with a MultiSelect "Status" in it: Escape closes the list, and only then the dialog. */
export async function dialog(open: string) {
  press(button(document, open));
  const box = () => all(document, `[data-kit="${open}"]`).find(shown)!;
  await wait(`${open} to open`, box);
  const field = fieldIn(box(), "Status"), list = () => field.querySelector<HTMLElement>(".cmb")!;
  press(field.querySelector("button")!);
  await wait(`the list in ${open}`, () => shown(list()) && list().contains(document.activeElement));
  press(all(list(), "[role=option]")[0]);
  escape();
  await wait(`the list in ${open} to close`, () => !shown(list()));
  await new Promise((r) => setTimeout(r, 400));
  if (!shown(box())) throw new Error(`Escape in the list closed ${open} too`);
  if (!field.textContent!.includes("Paid")) throw new Error(`nothing was chosen in ${open}`);
  escape();
  await wait(`${open} to close`, () => !shown(box()));
}

/** A form with a MultiSelect "Status": sent empty, filled, sent, reset. */
export async function form(id: string, sent: () => string) {
  const root = document.getElementById(id)!,
    trigger = () => fieldIn(root, "Status").querySelector<HTMLElement>("button")!;
  press(button(root, "Send"));
  await wait(`${id} to say what is missing`, () => root.textContent!.includes("Choose at least one"));
  for (const f of all(root, ".fld")) {
    if (f.querySelector("label")!.textContent !== "Customer") continue;
    const input = f.querySelector("input")!;
    input.focus();
    input.value = "Bo";
    input.dispatchEvent(new InputEvent("input", { bubbles: true }));
    await wait("a customer", () => all(f, "[role=option]").length === 1);
    press(all(f, "[role=option]")[0]);
  }
  const days = all(root, ".fld").find((f) => f.querySelector("label")!.textContent === "Days");
  if (days) {
    press(days.querySelector("button")!);
    await wait("a calendar", () => all(days, "[data-day]").length > 20);
    press(all(days, "[data-day]")[8]);
    press(all(days, "[data-day]")[12]);
  }
  press(trigger());
  await wait(`the options of ${id}`, () => all(fieldIn(root, "Status"), "[role=option]").length === 2);
  press(all(fieldIn(root, "Status"), "[role=option]")[1]);
  escape();
  await wait(`the words of ${id} to go`, () => !root.textContent!.includes("Choose at least one") && !root.querySelector("[aria-invalid=true]"));
  press(button(root, "Send"));
  await wait(`${id} to be sent`, () => sent().includes('"open"'));
  press(button(root, "Reset"));
  await wait(`${id} to be reset`, () => trigger().textContent === "All");
}

/** Tells test/install.ts how it went: nothing when it went well. */
export async function walk(steps: () => Promise<void>) {
  let how = "";
  try {
    await steps();
  } catch (e) {
    how = `the walk stopped: ${(e as Error).message}`;
  }
  await fetch("/walked", { method: "POST", body: how });
}
export const same = (what: string, got: unknown, want: unknown) => {
  if (got !== want) throw new Error(`${what}: ${got}, not ${want}`);
};
