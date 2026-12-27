# Buttons, dialogs, tips, menus: <Button>, <Dialog>, ask, <Tip>, <Menu>, <Popup>, toast, popover, dropdown

Every prop with its type and a comment: `components/button`, `components/dialog`, `components/tip`, `components/menu`, `ui/toast`, `ui/popover`. Nothing else of dicra needs reading to use what is on this page.

```tsx
import { ask, Button, Dialog, Menu, Popup, signal, Tip, toast } from "dicra";

<Button kind="main" busy={() => rename.busy.value} onClick={save}>Save</Button>      // kind: main, danger, quiet, or none
<Button label="Close" icon={<X />} />                                                // only an icon: label says what it does
<Button href="/orders/new">New order</Button>                                        // a link that looks like a button
<Tip text="Refreshed every hour"><Button label="Refresh" icon={<Turn />} /></Tip>

const open = signal(false);
<Dialog open={open} title="Rename" actions={<Button kind="main" type="submit" form="rename">Save</Button>}>{() => <form id="rename">...</form>}</Dialog>
<Dialog open={details} title="Order 1042" side="right">{() => <Order />}</Dialog>    // a panel along the edge

if (await ask({ title: "Delete 3 orders?", text: "They cannot be brought back.", yes: "Delete", danger: true })) await remove.run(ids);

<Menu label="Order 1042" button={<Button>More</Button>} items={[
  { label: "Open", href: "/orders/1042" },
  { label: "Copy", hint: <Kbd keys="Mod+C" />, run: copy },
  "-",                                                                               // a line; { title: "Sort by" }: words over what follows
  { label: "Show", items: [{ label: "Customer", on: () => shown.value, run: flip }] },   // a menu within; on: a tick, one: a dot
  { label: "Delete", danger: true, run: remove },
]} />
<Popup label="Filters" button={<Button>Filters</Button>}>{() => <TextFilter label="Name" value={name} />}</Popup>

toast("Saved");  toast("3 orders deleted", { action: { label: "Undo", run: undo } });  toast("Could not send", { tone: "bad" });
```

- `Button` is `type="button"`. In a form the one that sends is `type="submit"`; outside its form it names it, `form="rename"`.
- One `main` button in a view. `danger` takes something away, and asks first with `ask()`. Never `window.confirm` or `alert`.
- `disabled` and `busy` of a `<Button>` take a function for what changes.
- The child of `<Dialog>` is a **function**: a dialog is made anew each time it opens.
- Open and close a dialog by its signal. `mayClose={() => !changed.value}` keeps one with changes open. Do not write a `<Portal>` for a dialog.
- A form in a dialog: `<Form id="rename" actions="none">` and the dialog's own `<Button type="submit" form="rename">` (agents/form.md).
- What a reader must know stands on the page, not in a `<Tip>`: a finger cannot point.
- `toast()` says for a moment that something happened. What went wrong with a form or a list stays on the page, beside what it is about (`<Alert>`).
- `button` of `<Menu>` and `<Popup>` is one `<Button>`, with no `onClick` of its own. The child of `<Popup>` is a **function**. `items` may be a function, asked each time it opens.
- A menu is for things to do. To choose a value: `<Field options>`, `<Segmented>` or `createSelect`.
- `open={signal}` on a `<Popup>` closes it from inside.
- For markup of your own: `popover({ button, panel })`, or `dropdown(...)` for a menu of buttons (ui/popover.ts). Do not write the outside-press, Escape and focus code again.
