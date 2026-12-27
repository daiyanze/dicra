/** Menus, small boxes, the day field: the focus, the keys, the pointer and where they stand, which only a browser has. */
import { expect, test } from "bun:test";
import {
  Button,
  DateField,
  Dialog,
  Menu,
  NumberField,
  Popup,
  readForm,
  render,
  Segmented,
  signal,
  type Child,
} from "../../src/index";
import base from "../../src/shapes/base.css" with { type: "text" };
import button from "../../src/shapes/button.css" with { type: "text" };
import choice from "../../src/shapes/choice.css" with { type: "text" };
import date from "../../src/shapes/date.css" with { type: "text" };
import dialog from "../../src/shapes/dialog.css" with { type: "text" };
import field from "../../src/shapes/field.css" with { type: "text" };
import input from "../../src/shapes/input.css" with { type: "text" };
import pop from "../../src/shapes/pop.css" with { type: "text" };
import soft from "../../src/themes/soft.css" with { type: "text" };
import { closeTop } from "../../src/webview";
import { chrome } from "./shim";

const wait = (ms = 60) => new Promise((ok) => setTimeout(ok, ms));
async function make(draw: () => Child) {
  const style = document.createElement("style"),
    el = document.createElement("div");
  style.textContent = [
    base,
    button,
    choice,
    date,
    dialog,
    field,
    input,
    pop,
    soft,
    "*{animation:none!important}",
  ].join("\n");
  document.body.append(style, el);
  const stop = render(el, draw);
  await wait();
  return {
    $: <E extends HTMLElement = HTMLElement>(s: string) => el.querySelector<E>(s)!,
    end: () => {
      stop();
      el.remove();
      style.remove();
    },
  };
}
const CODES: Record<string, number> = {
  Escape: 27,
  Tab: 9,
  Enter: 13,
  ArrowDown: 40,
  ArrowUp: 38,
  ArrowRight: 39,
  ArrowLeft: 37,
};
const key = async (...keys: string[]) => {
  for (const k of keys) {
    for (const type of ["keyDown", "keyUp"])
      await chrome("Input.dispatchKeyEvent", {
        type,
        key: k,
        code: CODES[k] ? k : undefined,
        windowsVirtualKeyCode: CODES[k],
        text:
          type === "keyDown" ? (k === "Enter" ? "\r" : k.length === 1 ? k : undefined) : undefined,
      });
    await wait(20);
  }
};
const mouse = (type: string, x: number, y: number) =>
  chrome("Input.dispatchMouseEvent", {
    type,
    x,
    y,
    button: type === "mouseMoved" ? "none" : "left",
    clickCount: type === "mouseMoved" ? 0 : 1,
  });
const middle = (el: Element) => {
  const r = el.getBoundingClientRect();
  return [r.left + r.width / 2, r.top + r.height / 2] as const;
};
const click = async (el: Element) => {
  await mouse("mousePressed", ...middle(el));
  await mouse("mouseReleased", ...middle(el));
  await wait(20);
};
const at = () => document.activeElement!.textContent;

test("Menu: arrows, letters, a menu within, a tick that keeps it open, and the focus comes back", async () => {
  const did: string[] = [],
    on = signal(false);
  const { $, end } = await make(() => (
    <Menu
      label="Order"
      button={<Button>More</Button>}
      items={[
        { label: "Open", run: () => did.push("open") },
        { label: "Off", disabled: true },
        "-",
        {
          label: "Show",
          items: [
            { label: "Name", on: () => on.value, run: () => (on.value = !on.value) },
            { label: "Total", run: () => did.push("total") },
          ],
        },
        { label: "Delete", danger: true, run: () => did.push("delete") },
      ]}
    />
  ));
  try {
    const b = $("button"),
      menu = $("[role=menu]");
    b.focus();
    await key("ArrowDown");
    expect([at(), b.getAttribute("aria-expanded"), menu.matches(":popover-open")]).toEqual([
      "Open",
      "true",
      true,
    ]);
    await key("ArrowDown");
    expect(at()).toBe("Show");
    await key("ArrowRight");
    expect(at()).toBe("Name");
    await key("Enter");
    const name = document.activeElement!;
    expect([on.value, name.getAttribute("aria-checked"), name.getAttribute("role")]).toEqual([
      true,
      "true",
      "menuitemcheckbox",
    ]);
    // the menu within goes, the one around it stays
    await key("Escape");
    expect([at(), menu.hidden]).toEqual(["Show", false]);
    await key("ArrowRight", "ArrowLeft");
    expect([at(), menu.hidden]).toEqual(["Show", false]);
    await key("d");
    expect(at()).toBe("Delete");
    await key("ArrowDown");
    expect(at()).toBe("Open");
    await key("ArrowUp", "Enter");
    expect([did, menu.hidden, document.activeElement === b]).toEqual([["delete"], true, true]);
    // from the menu within, all of it goes
    await key("ArrowUp", "ArrowUp", "Enter", "ArrowDown", "Enter");
    expect([did, menu.hidden, document.activeElement === b]).toEqual([
      ["delete", "total"],
      true,
      true,
    ]);
    await key("Enter", "Escape");
    expect([menu.hidden, document.activeElement === b]).toEqual([true, true]);
  } finally {
    end();
  }
});

test("Menu: a resting pointer opens the menu within, a press outside closes both, and both stay in the window", async () => {
  const { $, end } = await make(() => (
    <div style="position:fixed;right:4px;bottom:4px">
      <Menu
        label="Order"
        button={<Button>More</Button>}
        items={[{ label: "Open" }, { label: "Show", items: [{ label: "Name" }] }]}
      />
    </div>
  ));
  try {
    await click($("button"));
    const menu = $("[role=menu]"),
      show = $("[aria-haspopup=menu][role=menuitem]"),
      sub = menu.querySelector<HTMLElement>("[role=menu]")!;
    await mouse("mouseMoved", ...middle(show));
    await wait(220);
    expect([sub.hidden, show.getAttribute("aria-expanded")]).toEqual([false, "true"]);
    for (const m of [menu, sub]) {
      const r = m.getBoundingClientRect();
      expect([r.left >= 8, r.right <= innerWidth - 8, r.top >= 0, r.bottom <= innerHeight]).toEqual(
        [true, true, true, true],
      );
    }
    await mouse("mousePressed", 2, 2);
    await mouse("mouseReleased", 2, 2);
    await wait(20);
    expect([menu.hidden, sub.hidden]).toEqual([true, true]);
    // the phone's Back button
    await click($("button"));
    expect([closeTop(), menu.hidden, closeTop()]).toEqual([true, true, false]);
  } finally {
    end();
  }
});

test("Popup: the first field has the focus, Escape gives it back, the signal closes it, a dialog around it stays", async () => {
  const open = signal(false),
    around = signal(true);
  const { $, end } = await make(() => (
    <Dialog open={around} title="D">
      {() => (
        <>
          <Popup label="Filters" open={open} button={<Button>Filters</Button>}>
            {() => <input id="first" />}
          </Popup>
          <button id="after">after</button>
        </>
      )}
    </Dialog>
  ));
  try {
    const b = $(".pop-at button");
    await click(b);
    expect([document.activeElement!.id, open.value, $(".pop").matches(":popover-open")]).toEqual([
      "first",
      true,
      true,
    ]);
    await key("Escape");
    expect([open.value, document.activeElement === b, around.value, !!$("#first")]).toEqual([
      false,
      true,
      true,
      false,
    ]);
    open.value = true;
    await wait();
    expect(document.activeElement!.id).toBe("first");
    await key("Tab");
    expect([open.value, document.activeElement!.id]).toEqual([false, "after"]);
    open.value = true;
    await wait();
    open.value = false;
    await wait();
    expect([$(".pop").hidden, document.activeElement === b]).toEqual([true, true]);
  } finally {
    end();
  }
});

test("DateField: the calendar opens at the day a form was filled with, one press takes it, and the form and the signal hear", async () => {
  const day = signal("2026-12-24"),
    heard: string[] = [];
  const { $, end } = await make(() => (
    <form onInput={(e) => heard.push((e.target as HTMLInputElement).value)}>
      <DateField name="day" label="Day" value={day} min="2026-12-05" />
    </form>
  ));
  try {
    const f = $<HTMLInputElement>("input"),
      b = $(".inp button");
    f.value = "2026-12-10"; // as fillForm does: nothing is told
    await click(b);
    expect(document.activeElement!.getAttribute("data-day")).toBe("2026-12-10");
    await key("ArrowRight", "Enter");
    expect([f.value, day.value, heard, document.activeElement === b]).toEqual([
      "2026-12-11",
      "2026-12-11",
      ["2026-12-11"],
      true,
    ]);
    await key("ArrowDown", "ArrowUp", "ArrowUp");
    // the first day that can be picked
    expect(document.activeElement!.getAttribute("data-day")).toBe("2026-12-05");
    await key("Escape");
    expect([readForm($<HTMLFormElement>("form")), $(".date").hidden]).toEqual([
      { day: "2026-12-11" },
      true,
    ]);
    day.value = "";
    expect(f.value).toBe("");
    await click(b);
    expect($(".date").hidden).toBe(false);
    await key("Escape");
  } finally {
    end();
  }
});

test("NumberField goes on while its button is held; Segmented is chosen with the arrows", async () => {
  const n = signal<number | null>(0),
    v = signal("a");
  const { $, end } = await make(() => (
    <>
      <NumberField label="N" value={n} max={5} />
      <Segmented
        label="V"
        value={v}
        options={[
          { value: "a", label: "A" },
          { value: "b", label: "B" },
        ]}
      />
    </>
  ));
  try {
    const more = $(".inp button:last-child");
    await click(more);
    expect(n.value).toBe(1);
    await mouse("mousePressed", ...middle(more));
    await wait(900);
    await mouse("mouseReleased", ...middle(more));
    expect(n.value).toBe(5);
    $(".segm input").focus();
    await key("ArrowRight");
    expect(v.value).toBe("b");
  } finally {
    end();
  }
});
