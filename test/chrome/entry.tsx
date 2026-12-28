/** Right presses, cards, bars of menus, a slider with two ends, a code: the pointer, the focus and the places, which only a browser has. */
import { expect, test } from "bun:test";
import {
  Button,
  CodeField,
  ContextMenu,
  copyText,
  HoverCard,
  Menubar,
  ScrollArea,
  signal,
  Slider,
  render,
  type Child,
} from "../../src/index";
import bars from "../../src/shapes/bars.css" with { type: "text" };
import base from "../../src/shapes/base.css" with { type: "text" };
import button from "../../src/shapes/button.css" with { type: "text" };
import entry from "../../src/shapes/entry.css" with { type: "text" };
import field from "../../src/shapes/field.css" with { type: "text" };
import pop from "../../src/shapes/pop.css" with { type: "text" };
import text from "../../src/shapes/text.css" with { type: "text" };
import soft from "../../src/themes/soft.css" with { type: "text" };
import { chrome } from "./shim";

const wait = (ms = 60) => new Promise((ok) => setTimeout(ok, ms));
async function make(draw: () => Child) {
  const style = document.createElement("style"),
    el = document.createElement("div");
  style.textContent = [
    bars,
    base,
    button,
    entry,
    field,
    pop,
    text,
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
const mouse = (type: string, x: number, y: number, button = "left", held = false) =>
  chrome("Input.dispatchMouseEvent", {
    type,
    x,
    y,
    button: type === "mouseMoved" && !held ? "none" : button,
    buttons: held ? 1 : 0,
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

const shown = () =>
  [...document.querySelectorAll<HTMLElement>("[role=menu]")].filter((m) => m.offsetWidth);

test("ContextMenu: a right press opens it there, another moves it, a press beside closes it", async () => {
  const did: string[] = [];
  const { $, end } = await make(() => (
    <ContextMenu
      label="Card"
      items={(on) => [{ label: `Copy ${on.id}`, run: () => did.push(on.id) }]}
    >
      <p id="one">One</p>
      <p id="two">Two</p>
    </ContextMenu>
  ));
  const right = async (el: Element) => {
    await mouse("mousePressed", ...middle(el), "right");
    await mouse("mouseReleased", ...middle(el), "right");
    await wait(40);
  };
  await right($("#one"));
  expect(shown().length).toBe(1);
  expect(at()).toBe("Copy one");
  const [x, y] = middle($("#one")),
    b = shown()[0].getBoundingClientRect();
  expect(Math.abs(b.left - x) < 12 && Math.abs(b.top - y) < 12).toBe(true);
  await key("Enter");
  expect(did).toEqual(["one"]);
  expect(shown().length).toBe(0);
  await right($("#two"));
  expect(at()).toBe("Copy two");
  await mouse("mousePressed", 700, 500);
  await mouse("mouseReleased", 700, 500);
  await wait(40);
  expect(shown().length).toBe(0);
  // a finger that stays
  $("#one").dispatchEvent(
    new PointerEvent("pointerdown", {
      pointerType: "touch",
      bubbles: true,
      clientX: 20,
      clientY: 20,
    }),
  );
  await wait(620);
  expect(at()).toBe("Copy one");
  await key("Escape");
  expect(shown().length).toBe(0);
  end();
});

test("Menubar: the arrows go from menu to menu, and the pointer too once one is open", async () => {
  const { $, end } = await make(() => (
    <Menubar
      label="Report"
      menus={[
        {
          label: "File",
          items: [
            { label: "New", run() {} },
            { label: "Print", run() {} },
          ],
        },
        { label: "Edit", items: [{ label: "Undo", run() {} }] },
      ]}
    />
  ));
  const [file, edit] = [...document.querySelectorAll<HTMLElement>(".mbar > span > button")];
  file.focus();
  await key("ArrowDown");
  expect(at()).toBe("New");
  await key("ArrowRight");
  expect(at()).toBe("Undo");
  expect(shown().length).toBe(1);
  await key("ArrowLeft");
  expect(at()).toBe("New");
  await mouse("mouseMoved", ...middle(edit));
  await wait(40);
  expect(shown().length).toBe(1);
  expect(edit.getAttribute("aria-expanded")).toBe("true");
  await key("Escape");
  expect(shown().length).toBe(0);
  expect(document.activeElement === edit).toBe(true);
  expect(!!$(".mbar")).toBe(true);
  end();
});

test("HoverCard: after a moment, and it stays while the pointer is on it", async () => {
  let drawn = 0;
  const { $, end } = await make(() => (
    <HoverCard
      card={() => {
        drawn++;
        return <b>Since 2019</b>;
      }}
    >
      <a href="#x">Ada</a>
    </HoverCard>
  ));
  const card = $(".pop");
  await mouse("mouseMoved", ...middle($("a")));
  await wait(150);
  expect(card.hidden).toBe(true);
  expect(drawn).toBe(0);
  await wait(400);
  expect(card.hidden).toBe(false);
  await mouse("mouseMoved", ...middle(card));
  await wait(300);
  expect(card.hidden).toBe(false);
  await mouse("mouseMoved", 700, 500);
  await wait(300);
  expect(card.hidden).toBe(true);
  end();
});

test("Slider with two ends: each knob is taken where it is drawn", async () => {
  const v = signal<[number, number]>([20, 80]);
  const { $, end } = await make(() => (
    <div style="width:320px">
      <Slider label="Price" value={v} />
    </div>
  ));
  const r = $(".slide-line").getBoundingClientRect(),
    y = r.top + r.height / 2,
    place = (n: number) => r.left + 10 + ((r.width - 20) * n) / 100;
  for (const [from, to] of [
    [20, 40],
    [80, 60],
  ]) {
    await mouse("mousePressed", place(from), y);
    await mouse("mouseMoved", place(to), y, "left", true);
    await mouse("mouseReleased", place(to), y);
  }
  expect(v.value).toEqual([40, 60]);
  end();
});

test("CodeField: in a place too narrow for it, it stays inside", async () => {
  const { $, end } = await make(() => (
    <div id="box" style="width:290px">
      <CodeField label="Code" />
    </div>
  ));
  expect([$(".fld").offsetWidth, $("#box").scrollWidth]).toEqual([290, 290]);
  end();
});

test("CodeField: the signs stand in their boxes", async () => {
  const { $, end } = await make(() => <CodeField label="Code" />);
  const input = $<HTMLInputElement>("input"),
    boxes = [...document.querySelectorAll(".code i")].map((x) => x.getBoundingClientRect());
  input.focus();
  await key("1", "2", "3", "4", "5", "6");
  expect(input.value).toBe("123456");
  // the step from sign to sign is the step from box to box
  const s = getComputedStyle(input),
    c = document.createElement("canvas").getContext("2d")!;
  c.font = s.font;
  const step = c.measureText("0").width + Number.parseFloat(s.letterSpacing);
  expect(Math.abs(step - (boxes[1].left - boxes[0].left)) < 0.5).toBe(true);
  expect(input.scrollLeft).toBe(0);
  end();
});

test("ScrollArea says where more lies; copyText leaves the focus", async () => {
  const { $, end } = await make(() => (
    <>
      <ScrollArea label="Lines" style="height:100px">
        <div style="height:300px" />
      </ScrollArea>
      <Button>Here</Button>
    </>
  ));
  const box = $(".scroll-box"),
    has = () => [box.hasAttribute("data-before"), box.hasAttribute("data-after")];
  expect(has()).toEqual([false, true]);
  box.scrollTop = 50;
  await wait();
  expect(has()).toEqual([true, true]);
  box.scrollTop = 200;
  await wait();
  expect(has()).toEqual([true, false]);
  $("button").focus();
  await copyText("x");
  expect(at()).toBe("Here");
  end();
});
