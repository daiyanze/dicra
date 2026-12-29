/** The finger: a sheet pulled down, a page pulled for news, a row pushed aside, a wheel turned, a picture made larger. */
import { expect, test } from "bun:test";
import {
  Carousel,
  Item,
  List,
  LoadMore,
  PullRefresh,
  render,
  Screen,
  Sheet,
  signal,
  SwipeActions,
  TabBar,
  viewImages,
  Wheel,
  type Child,
} from "../../src/index";
import appbar from "../../src/shapes/appbar.css" with { type: "text" };
import base from "../../src/shapes/base.css" with { type: "text" };
import button from "../../src/shapes/button.css" with { type: "text" };
import dialog from "../../src/shapes/dialog.css" with { type: "text" };
import item from "../../src/shapes/item.css" with { type: "text" };
import notice from "../../src/shapes/notice.css" with { type: "text" };
import sheet from "../../src/shapes/sheet.css" with { type: "text" };
import slides from "../../src/shapes/slides.css" with { type: "text" };
import touching from "../../src/shapes/touch.css" with { type: "text" };
import wheel from "../../src/shapes/wheel.css" with { type: "text" };
import soft from "../../src/themes/soft.css" with { type: "text" };
import { chrome, scrolls } from "./shim";

const wait = (ms = 60) => new Promise((ok) => setTimeout(ok, ms));
async function make(draw: () => Child) {
  const style = document.createElement("style"),
    el = document.createElement("div");
  style.textContent = [
    appbar,
    base,
    button,
    dialog,
    item,
    notice,
    sheet,
    slides,
    touching,
    wheel,
    soft,
    "*{animation:none!important}body{margin:0}",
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

type Point = [x: number, y: number];
const touch = (type: string, ...at: Point[]) =>
  chrome("Input.dispatchTouchEvent", {
    type,
    touchPoints: at.map(([x, y], id) => ({ x, y, id })),
  });
/** One finger from here to there, in steps. */
const drag = async (from: Point, to: Point, up = true, steps = 8) => {
  await touch("touchStart", from);
  for (let i = 1; i <= steps; i++) {
    await touch("touchMove", [
      from[0] + ((to[0] - from[0]) * i) / steps,
      from[1] + ((to[1] - from[1]) * i) / steps,
    ]);
    await wait(16);
  }
  if (up) await touch("touchEnd");
};
const safari = !scrolls && /Version\//.test(navigator.userAgent);
/** A finger that pushes what the browser itself scrolls. A WebDriver's finger scrolls nothing: there the box goes as far by itself, and what dicranum does then is the same. */
const push = async (el: Element, from: Point, to: Point) => {
  if (scrolls) return drag(from, to);
  el.scrollBy({ left: from[0] - to[0], top: from[1] - to[1], behavior: "smooth" });
};
const until = async (ok: () => boolean, ms = 2500) => {
  for (const end = Date.now() + ms; !ok() && Date.now() < end; ) await wait(30);
  return ok();
};

test("Sheet: a short pull springs back, a long one closes it, and mayClose is asked", async () => {
  // narrow: on a wide screen with a mouse it stands in the middle
  await chrome("Emulation.setDeviceMetricsOverride", {
    width: 600,
    height: 800,
    deviceScaleFactor: 1,
    mobile: false,
  });
  const open = signal(true);
  let may = true;
  const { $, end } = await make(() => (
    <Sheet open={open} title="Filters" mayClose={() => may}>
      {() => <div style="height:240px">Here</div>}
    </Sheet>
  ));
  const dlg = $("dialog"),
    r = dlg.getBoundingClientRect();
  expect(r.height < 420 && innerHeight - r.bottom < 20).toBe(true); // as high as what is in it, at the foot
  const head = $(".dlg-head").getBoundingClientRect(),
    at: Point = [head.left + 60, head.top + 20];
  await drag(at, [at[0], at[1] + 40], false, 12);
  // Chrome may hand over the last move a frame later
  const down = () => Number.parseFloat(dlg.style.translate.split(" ")[1]);
  expect(await until(() => Math.abs(down() - 40) < 3)).toBe(true);
  await wait(80);
  await touch("touchMove", [at[0], at[1] + 39]); // slowly: no flick
  await touch("touchEnd");
  expect([open.value, dlg.style.translate]).toEqual([true, ""]);
  may = false;
  await wait(400);
  await drag(at, [at[0], at[1] + 220]);
  expect(open.value).toBe(true);
  may = true;
  await wait(400);
  await drag(at, [at[0], at[1] + 220]);
  expect(open.value).toBe(false);
  end();
  await chrome("Emulation.clearDeviceMetricsOverride", {});
});

test("PullRefresh: a long pull runs it once, a short one does not, and the list still scrolls", async () => {
  // Safari on a Mac has no touch events: only its phones have
  if (safari) throw new Error("touch events: not in WebDriver");
  let ran = 0;
  const { $, end } = await make(() => (
    <div id="box" style="height:300px;width:320px;overflow-y:auto">
      <PullRefresh
        run={async () => {
          ran++;
          await wait(150);
        }}
      >
        <div style="height:900px">List</div>
      </PullRefresh>
    </div>
  ));
  const pull = $(".pull");
  await drag([100, 40], [100, 100]);
  expect(ran).toBe(0);
  await drag([100, 40], [100, 220]);
  expect(ran).toBe(1);
  expect(pull.hasAttribute("data-busy")).toBe(true);
  expect(await until(() => !pull.hasAttribute("data-busy"))).toBe(true);
  await push($("#box"), [100, 250], [100, 60]);
  expect(await until(() => $("#box").scrollTop > 100)).toBe(true);
  await drag([100, 40], [100, 160]); // not at its top: it scrolls back
  expect(ran).toBe(1);
  end();
});

test("SwipeActions: pushed aside they show, a press beside puts the row back", async () => {
  const did: string[] = [];
  const row = (n: string) => (
    <Item
      title={n}
      onClick={() => did.push(n)}
      swipe={<SwipeActions items={[{ label: "Delete", run: () => did.push(`delete ${n}`) }]} />}
    />
  );
  const { end } = await make(() => (
    <div style="width:320px">
      <List>
        {row("One")}
        {row("Two")}
      </List>
    </div>
  ));
  const [one, two] = [...document.querySelectorAll("li")];
  expect([one.scrollLeft, one.offsetWidth]).toEqual([0, 320]);
  const [, y] = middle(one);
  await push(one, [280, y], [120, y]);
  expect(await until(() => one.scrollLeft > 60)).toBe(true);
  await wait(300);
  const b = one.querySelector(".swipe button")!.getBoundingClientRect();
  expect(Math.abs(b.right - one.getBoundingClientRect().right) < 2).toBe(true);
  await click(two);
  expect(await until(() => one.scrollLeft === 0)).toBe(true);
  expect(did).toEqual(["Two"]);
  one.scrollLeft = 80;
  await wait();
  await click(one.querySelector(".swipe button")!);
  expect(did).toEqual(["Two", "delete One"]);
  end();
});

test("Wheel: it stands where its value is, and takes what it comes to rest on", async () => {
  const v = signal("5");
  const { $, end } = await make(() => (
    <Wheel
      label="Hour"
      value={v}
      options={Array.from({ length: 12 }, (_, i) => ({ value: `${i}`, label: `${i}` }))}
    />
  ));
  const w = $(".wheel"),
    h = $("[role=option]").offsetHeight;
  const middleOne = () => {
    const [x, y] = middle(w);
    return document.elementFromPoint(x, y)!.textContent;
  };
  expect([w.scrollTop, middleOne()]).toEqual([5 * h, "5"]);
  const [x, y] = middle(w);
  await push(w, [x, y], [x, y - h * 2 - 4]);
  expect(await until(() => v.value !== "5")).toBe(true);
  await wait(200);
  expect(middleOne()).toBe(v.value);
  v.value = "0";
  expect(await until(() => w.scrollTop === 0)).toBe(true);
  await wait(150);
  expect(v.value).toBe("0");
  end();
});

test("Carousel: pushed on, by its signal, and the last of a row where the next looks in", async () => {
  const at = signal(0);
  const { $, end } = await make(() => (
    <div style="width:300px">
      <Carousel
        label="Hills"
        at={at}
        part={0.8}
        slides={[1, 2, 3].map((n) => <div style="height:120px">{n}</div>)}
      />
    </div>
  ));
  const row = $(".slides-row");
  await push(row, [250, 60], [60, 60]);
  expect(await until(() => at.value === 1)).toBe(true);
  at.value = 2;
  expect(await until(() => row.scrollLeft >= row.scrollWidth - row.clientWidth - 1)).toBe(true);
  await wait(200);
  expect(at.value).toBe(2);
  end();
});

test("viewImages: two fingers make it larger, pulled down it goes", async () => {
  const src = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="600" height="400"><rect width="600" height="400"/></svg>')}`;
  const { end } = await make(() => null);
  let over = false;
  void viewImages(
    [
      { src, alt: "One" },
      { src, alt: "Two" },
    ],
    1,
  ).then(() => {
    over = true;
  });
  await wait(150);
  const row = document.querySelector<HTMLElement>(".viewer .slides-row")!,
    one = document.querySelectorAll<HTMLElement>(".viewer-one")[1],
    [x, y] = [innerWidth / 2, innerHeight / 2];
  const tell = (type: string, ...at: Point[]) =>
    at.forEach(([clientX, clientY], i) => {
      const pointerId = 71 + i;
      one.dispatchEvent(
        new PointerEvent(type, {
          pointerId,
          clientX,
          clientY,
          pointerType: "touch",
          bubbles: true,
        }),
      );
    });
  expect(row.scrollLeft > 100 ? "the second" : `at ${row.scrollLeft}`).toBe("the second");
  if (safari) {
    // its WebDriver has one finger, and calls it a mouse: they are told to the page as events
    tell("pointerdown", [x - 40, y], [x + 40, y]);
    for (let i = 1; i <= 6; i++) tell("pointermove", [x - 40 - i * 10, y], [x + 40 + i * 10, y]);
    tell("pointerup", [x - 100, y], [x + 100, y]);
  } else {
    await touch("touchStart", [x - 40, y], [x + 40, y]);
    for (let i = 1; i <= 6; i++) {
      await touch("touchMove", [x - 40 - i * 10, y], [x + 40 + i * 10, y]);
      await wait(16);
    }
    await touch("touchEnd");
  }
  const scale = Number(/scale\(([\d.]+)\)/.exec(one.querySelector("img")!.style.transform)?.[1]);
  expect(scale > 2 && scale < 3 ? "larger" : `scale ${scale}`).toBe("larger");
  // twice pressed: as it was
  for (const _ of [1, 2]) {
    await touch("touchStart", [x, y]);
    await touch("touchEnd");
    await wait(60);
  }
  expect(one.hasAttribute("data-large")).toBe(false);
  if (safari) {
    tell("pointerdown", [x, y - 100]);
    tell("pointermove", [x, y + 80]);
    tell("pointerup", [x, y + 80]);
  } else await drag([x, y - 100], [x, y + 80]);
  expect(await until(() => over)).toBe(true);
  expect(document.querySelectorAll("dialog").length).toBe(0);
  end();
});

test("Screen: the page scrolls between its bars; LoadMore fills a tall one by itself", async () => {
  const n = signal(5);
  let loads = 0;
  const { $, end } = await make(() => (
    <Screen foot={<TabBar path={() => "/"} links={[{ href: "/", label: "Today" }]} />}>
      {() => Array.from({ length: n.value }, (_, i) => <div style="height:60px">{i}</div>)}
      <LoadMore
        more={() => n.value < 100}
        load={async () => {
          loads++;
          await wait(20);
          n.value += 5;
        }}
      />
    </Screen>
  ));
  const main = $("main");
  expect(await until(() => main.scrollHeight > main.clientHeight + 400)).toBe(true);
  await wait(200);
  expect(n.value < 100).toBe(true); // no more than it takes
  const was = loads;
  main.scrollTop = 9999;
  expect(await until(() => loads > was)).toBe(true);
  expect(Math.round($(".tabbar").getBoundingClientRect().bottom)).toBe(innerHeight);
  end();
});
