/** The parts of a game's menus by themselves, with a real pointer: what is pulled, what scrolls, what a game hands on. test/chrome/game.tsx goes through whole menus. */
import { expect, test } from "bun:test";
import {
  BarButton,
  BarGuest,
  createGameMenu,
  GameBar,
  type GameDevice,
  type GameInput,
  GameItem,
  GameList,
  type GameMenuOptions,
  GameScreen,
  KeyRow,
  NumberRow,
  PickGrid,
} from "../../src/game";
import { type Child, render, signal } from "../../src/index";
import base from "../../src/shapes/base.css" with { type: "text" };
import game from "../../src/shapes/game.css" with { type: "text" };
import { chrome, scrolls } from "./shim";

const style = document.createElement("style");
style.textContent = base + game;
const BINDS = {
  back: { key: "Escape", pad: "east" },
  start: { key: "KeyF", pad: "menu" },
  mods: { key: "KeyY", pad: "view" },
  line1: { key: "Digit1", pad: "west" },
};
let last = () => {};
/** A screen in a box of that size. The gamepad is what down and stick say. */
function put(
  what: (menu: ReturnType<typeof createGameMenu>) => Child,
  [w, h] = [900, 500],
  device: GameDevice = "keys",
  o: Partial<GameMenuOptions> = {},
) {
  // a test that failed has left its menus open, and they would hear the keys of this one
  last();
  const down = new Set<string>(),
    stick = { y: 0 };
  const input: GameInput = {
    device: () => device,
    pressed: (b) => down.has(b),
    scroll: () => stick.y,
    onChange: () => () => {},
  };
  const menu = createGameMenu({ binds: BINDS, input, ...o }),
    box = document.createElement("div");
  box.style.cssText = `position:relative;width:${w}px;height:${h}px`;
  document.head.append(style);
  document.body.replaceChildren(box);
  const end = render(box, () => what(menu));
  last = () => {
    last = () => {};
    end();
    style.remove();
  };
  return { menu, box, down, stick, end: () => last() };
}
const $ = <E extends HTMLElement = HTMLElement>(s: string) => document.querySelector<E>(s)!;
const later = () => new Promise((r) => setTimeout(r, 30));
const mouse = (type: string, x: number, y: number) =>
  chrome("Input.dispatchMouseEvent", {
    type,
    x,
    y,
    button: "left",
    buttons: type === "mouseReleased" ? 0 : 1,
    clickCount: 1,
  });
const keydown = (code: string, repeat = false) =>
  new KeyboardEvent("keydown", { code, key: code, repeat, bubbles: true, cancelable: true });

test("game parts: the bar of a number is pulled, in whole steps and to both ends", async () => {
  const n = signal(24);
  const s = put((menu) => (
    <GameScreen menu={menu} title="Race">
      <div class="gm-lines">
        <NumberRow id="racers" label="Racers" value={n} min={2} max={24} step={1} />
      </div>
    </GameScreen>
  ));
  await later();
  const r = $("#racers output").getBoundingClientRect(),
    y = r.top + r.height / 2,
    at = (v: number) => r.left + ((v - 2) / 22) * r.width;
  await mouse("mousePressed", at(4), y);
  expect(n.value).toBe(4);
  await mouse("mouseMoved", at(11.3), y);
  expect(n.value).toBe(11);
  await mouse("mouseMoved", r.left - 40, y);
  expect(n.value).toBe(2);
  await mouse("mouseMoved", r.right + 20, y);
  expect(n.value).toBe(24);
  await mouse("mouseMoved", at(7), y);
  await mouse("mouseReleased", at(7), y);
  // let go of, it stays
  await mouse("mouseMoved", at(20), y);
  expect(n.value).toBe(7);
  // and a step that does not meet the end stops there all the same
  s.end();
  const v = signal(0);
  const t = put((menu) => (
    <GameScreen menu={menu} title="Race">
      <NumberRow id="racers" label="Share" value={v} max={1} step={0.3} />
    </GameScreen>
  ));
  await later();
  const q = $("#racers output").getBoundingClientRect();
  await mouse("mousePressed", q.left + q.width * 0.62, q.top + 9);
  expect(v.value).toBe(0.6);
  await mouse("mouseMoved", q.right + 5, q.top + 9);
  expect(v.value).toBe(1);
  await mouse("mouseReleased", q.right + 5, q.top + 9);
  t.end();
});

test("game parts: a finger that moves the page changes no number", async () => {
  if (!scrolls) return;
  const n = signal(5),
    s = put(
      (menu) => (
        <GameScreen menu={menu} title="Race">
          <div style="display:grid;gap:200px">
            <NumberRow id="racers" label="Racers" value={n} max={10} step={1} />
            <p>1</p>
            <p>2</p>
            <p>3</p>
          </div>
        </GameScreen>
      ),
      [380, 360],
      "touch",
    );
  // after a page with a frame Chrome needs a while until it knows again what a finger scrolls
  await new Promise((r) => setTimeout(r, 400));
  const r = $("#racers output").getBoundingClientRect(),
    x = r.left + r.width * 0.9;
  const touch = (type: string, y?: number, to = x) =>
    chrome("Input.dispatchTouchEvent", {
      type,
      touchPoints: y === undefined ? [] : [{ x: to, y }],
    });
  await touch("touchStart", r.top + 20);
  for (let i = 1; i < 9; i++) await touch("touchMove", r.top + 20 - i * 12);
  await touch("touchEnd");
  for (let i = 0; i < 40 && $(".gm-body").scrollTop < 21; i++) await later();
  expect([n.value, $(".gm-body").scrollTop > 20]).toEqual([5, true]);
  $(".gm-body").scrollTop = 0;
  await later();
  await touch("touchStart", r.top + 20);
  for (let i = 1; i < 9; i++) await touch("touchMove", r.top + 20, x - i * 15);
  await touch("touchEnd");
  expect(n.value < 8).toBe(true);
  s.end();
});

test("game parts: the game hands its keys on, and hears which the menus took", async () => {
  let left = 0;
  const s = put(
    (menu) => (
      <GameScreen menu={menu} title="Paused">
        <GameList>
          <GameItem id="on" hot="back" onClick={() => left++}>
            Resume
          </GameItem>
          <GameItem id="anew" onClick={() => {}}>
            Restart
          </GameItem>
        </GameList>
      </GameScreen>
    ),
    [900, 640],
    "keys",
    { listen: false },
  );
  await later();
  // by itself it hears nothing
  $("#on").dispatchEvent(keydown("Escape"));
  expect(left).toBe(0);
  expect([s.menu.key(keydown("Escape")), left]).toEqual([true, 1]);
  // held down it is still the menu's, and does nothing twice
  expect([s.menu.key(keydown("Escape", true)), left]).toEqual([true, 1]);
  expect([s.menu.key(keydown("KeyP")), s.menu.key(keydown("PageDown"))]).toEqual([false, false]);
  expect([s.menu.key(keydown("ArrowDown")), document.activeElement?.id]).toEqual([true, "anew"]);
  // the gamepad says it in the same way
  expect(s.menu.read(0.016)).toBe(false);
  s.down.add("east");
  expect([s.menu.read(0.016), left]).toEqual([true, 2]);
  s.end();
  expect([s.menu.key(keydown("Escape")), s.menu.read(0.016), left]).toEqual([false, false, 2]);
});

test("game parts: a long list beside the buttons pushes none away, and keys, a stick and the arrows move it", async () => {
  for (const [w, h] of [
    [1100, 600],
    [667, 325],
    [390, 740],
    [375, 553],
    [320, 568],
  ]) {
    const s = put(
      (menu) => (
        <GameScreen menu={menu} title="Second">
          <div class="gm-split">
            <GameList>
              {["Again", "Same tower", "Other race", "All games"].map((t, i) => (
                <GameItem id={`b${i}`} onClick={() => {}}>
                  {t}
                </GameItem>
              ))}
            </GameList>
            <ol class="gm-side" id="list">
              {Array.from({ length: 80 }, (_, i) => (
                <li>Racer {i + 1}</li>
              ))}
            </ol>
          </div>
        </GameScreen>
      ),
      [w, h],
    );
    await later();
    const at = `${w}x${h}`,
      box = s.box.getBoundingClientRect(),
      list = $("#list"),
      seen = list.getBoundingClientRect();
    const out = [0, 1, 2, 3].filter((i) => {
      const r = $(`#b${i}`).getBoundingClientRect(),
        over =
          r.top < seen.bottom && r.bottom > seen.top && r.left < seen.right && r.right > seen.left;
      return r.bottom > box.bottom || r.top < box.top || over;
    });
    expect([at, out, seen.height > 90, seen.bottom <= box.bottom]).toEqual([at, [], true, true]);
    list.dispatchEvent(keydown("PageDown"));
    const first = list.scrollTop;
    s.stick.y = 1;
    for (let i = 0; i < 5; i++) s.menu.read(0.016);
    s.stick.y = 0;
    const second = list.scrollTop;
    $("#b3").focus();
    $("#b3").dispatchEvent(keydown("ArrowDown"));
    const third = list.scrollTop;
    list.dispatchEvent(keydown("PageUp"));
    expect([at, first > 40, second > first + 40, third > second, list.scrollTop < third]).toEqual([
      at,
      true,
      true,
      true,
      true,
    ]);
    s.end();
  }
});

test("game parts: several keys in a line, and one that is only read", async () => {
  const s = put((menu) => (
    <GameScreen menu={menu} title="Controls">
      <div class="gm-keys">
        <KeyRow id="walk" label="Walk" name={["W", "A", "S", "D"]} />
        <KeyRow id="jump" label="Jump" name={() => "Space"} onClick={() => {}} />
      </div>
    </GameScreen>
  ));
  await later();
  const caps = (id: string) => [...$(id).querySelectorAll("kbd")].map((k) => k.textContent);
  expect([caps("#walk"), caps("#jump")]).toEqual([["W", "A", "S", "D"], ["Space"]]);
  expect([$("#walk").tagName, $("#jump").tagName, document.activeElement?.id]).toEqual([
    "DIV",
    "BUTTON",
    "jump",
  ]);
  // both look the same but for that
  const look = (id: string) => {
    const c = getComputedStyle($(id));
    return [c.display, c.minHeight, c.padding, c.backgroundColor, c.borderRadius].join();
  };
  expect(look("#walk")).toBe(look("#jump"));
  s.end();
});

test("game parts: a button from elsewhere in the bar keeps its words, its clicks and whether it is there", async () => {
  let opened = 0;
  const mods = document.createElement("button");
  mods.type = "button";
  mods.textContent = "Mods";
  mods.addEventListener("click", () => opened++);
  const s = put((menu) => (
    <GameScreen
      menu={menu}
      title="Race"
      bar={
        <GameBar id="bar">
          <BarButton id="leave" hot="back" onClick={() => {}}>
            Back
          </BarButton>
          <BarGuest id="guest" hot="mods" kind="extra">
            {mods}
          </BarGuest>
        </GameBar>
      }
    />
  ));
  await later();
  expect([$("#guest").textContent, $("#leave").dataset.gmHot]).toEqual(["YMods", "back"]);
  $("#guest").dispatchEvent(keydown("KeyY"));
  $("#guest kbd").click();
  mods.click();
  expect(opened).toBe(3);
  // it writes other words on it, and the key stays
  mods.textContent = "Mods verlassen";
  expect($("#guest").textContent).toBe("YMods verlassen");
  const a = mods.getBoundingClientRect(),
    b = $("#leave").getBoundingClientRect();
  expect([a.height, a.top, a.width > 100]).toEqual([b.height, b.top, true]);
  mods.hidden = true;
  expect($("#guest").getClientRects().length).toBe(0);
  s.end();
});

test("game parts: twelve beside one another are wide enough for a finger on the smallest phone", async () => {
  const s = put(
    (menu) => (
      <GameScreen menu={menu} title="Race">
        <div class="gm-pick">
          <div class="gm-view">
            <b>Honey</b>
          </div>
          <PickGrid
            id="heroes"
            label="Who"
            columns={12}
            value={signal("3")}
            items={Array.from({ length: 36 }, (_, i) => ({ value: `${i}`, label: `${i}` }))}
          />
        </div>
      </GameScreen>
    ),
    [568, 320],
    "touch",
  );
  await later();
  const all = [...document.querySelectorAll("#heroes button")].map((b) =>
    b.getBoundingClientRect(),
  );
  expect([all.every((r) => r.width >= 39.9 && r.height >= 42), all[11].top === all[0].top]).toEqual(
    [true, true],
  );
  s.end();
});
