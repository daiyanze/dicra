/** examples/sets/game, as the documentation serves it: the menus gone through with a keyboard, a gamepad and a finger, and every page in five languages on six screens. */
import { expect, test } from "bun:test";

interface Demo {
  lang: { value: string };
  page: { value: string };
  book: { value: string };
  room: { value: unknown };
  roomPage: { value: string };
  match: Record<"page" | "hero" | "map" | "level" | "size" | "side" | "wins", { value: unknown }>;
  menu: { device: { value: string }; open: { value: boolean } };
}
const frame = document.createElement("iframe");
const win = () => frame.contentWindow as Window & typeof globalThis & { gameDemo: Demo },
  doc = () => frame.contentDocument!,
  demo = () => win().gameDemo;
const until = async (what: string, ok: () => unknown) => {
  for (let i = 0; i < 400; i++) {
    try {
      if (ok()) return;
    } catch {
      /* not drawn yet */
    }
    await new Promise((r) => setTimeout(r, 10));
  }
  throw new Error(`waited 4 seconds: ${what}`);
};
const later = () => new Promise((r) => setTimeout(r, 0));
/** The open screen, the last of those that lie on each other. */
const front = () => [...doc().querySelectorAll<HTMLElement>(".gm:not([hidden])")].at(-1)!,
  all = <E extends HTMLElement = HTMLElement>(s: string) => [...front().querySelectorAll<E>(s)],
  title = () => front().querySelector("h2")?.textContent;
/** Where the player is, in words: the line and what it says, or the button. */
const at = () => {
  const e = doc().activeElement!,
    line = e.closest(".gm-line"),
    says =
      e.getAttribute("aria-valuetext") ??
      e.getAttribute("aria-label") ??
      (e.querySelector("b") ?? e.querySelector(":scope > span") ?? e).textContent;
  return line
    ? `${line.querySelector("b")!.textContent}: ${says || e.getAttribute("aria-checked")}`
    : says;
};
async function open(ask: string, width = 1280, height = 720) {
  frame.style.cssText = `width:${width}px;height:${height}px;border:0`;
  frame.src = `/site/sets/game/index.html?lang=en&${ask}&n=${Math.random()}`;
  document.body.replaceChildren(frame);
  await until(`${ask} drawn`, () => win().location.search.includes(ask) && title());
  await later();
}
const key = async (...codes: string[]) => {
  for (const code of codes) {
    const to = doc().activeElement ?? doc().body,
      Kind = win().KeyboardEvent;
    const e = new Kind("keydown", { code, key: code, bubbles: true, cancelable: true });
    to.dispatchEvent(e);
    // what a browser does by itself for a key that a person pressed
    if (!e.defaultPrevented && /^(Enter|Space)$/.test(code) && to.matches("button"))
      (to as HTMLElement).click();
    to.dispatchEvent(new Kind("keyup", { code, key: code, bubbles: true }));
    await later();
    await later();
  }
};
const ORDER = "south east west north l1 r1 l2 r2 view menu l3 r3 up down left right home".split(
  " ",
);
/** A gamepad that is not there. */
function plug() {
  const buttons = ORDER.map(() => ({ pressed: false, touched: false, value: 0 })),
    pad = {
      id: "Xbox Wireless Controller",
      index: 0,
      connected: true,
      mapping: "standard",
      axes: [0, 0, 0, 0],
      buttons,
      timestamp: 1,
      vibrationActuator: null,
    };
  Object.defineProperty(win().navigator, "getGamepads", { value: () => [pad], configurable: true });
  const frames = (n = 2) =>
    new Promise<void>((ok) => {
      const next = () => (n-- ? win().requestAnimationFrame(next) : ok());
      next();
    });
  return async (...names: string[]) => {
    for (const n of names) {
      const b = buttons[ORDER.indexOf(n)];
      for (const on of [true, false]) {
        b.pressed = on;
        b.value = on ? 1 : 0;
        pad.timestamp++;
        await frames();
      }
      await later();
    }
  };
}

const LANGS = ["zh", "en", "fr", "de", "pt"];

test("menus of a game: the keyboard gets from the start into the game, and the lines have keys of their own", async () => {
  await open("page=start");
  const m = demo().match;
  expect([title(), at()]).toEqual(["Flags", "Ada"]);
  await key("ArrowRight", "ArrowRight");
  expect([at(), m.hero.value]).toEqual(["Cleo", "2"]);
  await key("ArrowDown", "ArrowDown", "ArrowDown");
  expect(at()).toBe("Computer: Normal");
  await key("ArrowRight", "ArrowRight");
  expect([at(), m.level.value]).toEqual(["Computer: Hard", 2]);
  // its key goes round
  await key("Digit1");
  expect(m.level.value).toBe(0);
  // from outside one comes back to who is chosen
  await key("ArrowLeft", "ArrowUp");
  expect([at(), m.hero.value]).toEqual(["Arlo", "26"]);
  // Enter on what is chosen leads on
  await key("Enter");
  expect([m.page.value, at()]).toEqual(["map", "Station"]);
  await key("KeyE");
  expect([m.page.value, at()]).toEqual(["match", "Players: 5 v 5"]);
  // past the last page comes the first, and back
  await key("KeyE", "KeyQ", "Digit2");
  expect([m.page.value, m.side.value, at()]).toEqual(["match", 1, "Start as: Defenders"]);
  await key("KeyU");
  expect([title(), at()]).toEqual(["Settings", "Volume: 80%"]);
  await key("ArrowLeft", "ArrowDown", "ArrowRight", "Digit3");
  expect(all(".gm-line").map((l) => l.textContent)).toEqual([
    "1Volume−70%+",
    "2Music−70%+",
    "3Mute",
  ]);
  expect(at()).toBe("Mute: true");
  await key("KeyE");
  expect(title()).toBe("Rules");
  // what lay under it gives the place back
  await key("Escape");
  expect([title(), at()]).toEqual(["Flags", "Start as: Defenders"]);
  await key("KeyF");
  expect([demo().page.value, demo().menu.open.value, doc().querySelector(".gm")]).toEqual([
    "none",
    false,
    null,
  ]);
  // with no menu open its keys are the game's
  await key("KeyU", "Digit1");
  expect([demo().book.value, m.level.value]).toEqual(["", 0]);
});

test("menus of a game: a button pressed twice, and a question that keeps the player in", async () => {
  await open("page=pause");
  expect(at()).toBe("Resume");
  await key("KeyR");
  expect(at()).toBe("Press again");
  await key("ArrowDown");
  expect(all("[data-armed]")).toEqual([]);
  await key("ArrowUp", "Enter", "Enter");
  expect(demo().page.value).toBe("none");
  demo().page.value = "pause";
  await later();
  const last = all("button").at(-1)!;
  last.focus();
  await key("Enter");
  expect([title(), at(), last.closest<HTMLElement>(".gm")!.inert]).toEqual([
    "Leave this match?",
    "Keep playing",
    true,
  ]);
  await key("Escape");
  expect([title(), at()]).toEqual(["Paused", "Leave match"]);
  await key("Enter", "ArrowRight", "Enter");
  expect(title()).toBe("Flags");
});

test("menus of a game: another key for an action, and a room with a code", async () => {
  await open("page=controls");
  await key("Enter");
  expect(at()).toContain("Press a key");
  await key("KeyU");
  expect([title(), all("kbd").map((k) => k.textContent)[2]]).toEqual(["Controls", "U"]);
  await open("page=rooms");
  const names = () => all(".gm-rooms b").map((b) => b.textContent);
  expect(names()).toEqual(["Mara", "客厅电脑", "Jonas", "Ines"]);
  await key("ArrowDown", "ArrowDown", "ArrowDown");
  // the full one is no stop
  expect(at()).toBe("Open a room");
  await key("ArrowUp", "Enter");
  expect(all(".gm-code p")[0].textContent).toBe("Jonas’s room is locked. Enter its code.");
  await key("Digit4", "Digit8", "Backspace", "Numpad8", "KeyF");
  // not yet: two digits are missing
  expect(demo().room.value).toBe(null);
  await key("Digit2", "Digit1", "Digit9", "KeyF");
  expect([title(), all(".gm-big b")[0].textContent, at()]).toEqual(["Room", "4821", "Start"]);
  await key("KeyL");
  expect(all("[aria-pressed]")[0].getAttribute("aria-pressed")).toBe("true");
});

test("menus of a game: a gamepad, whose buttons the hints name until a key is pressed", async () => {
  await open("page=start");
  const press = plug(),
    m = demo().match;
  const hints = () =>
    all(".gm-cap")
      .filter((k) => k.getClientRects().length)
      .map((k) => k.textContent);
  expect(hints()).toEqual(["Q", "E", "1", "Esc", "U", "I", "O", "Enter", "F"]);
  await press("right");
  await until("a gamepad in hand", () => demo().menu.device.value === "pad");
  expect(hints().slice(0, 4)).toEqual(["LB", "RB", "X", "B"]);
  await press("right", "down");
  expect(m.hero.value).toBe("14");
  await press("west");
  expect([m.level.value, at()]).toEqual([2, "Computer: Hard"]);
  await press("left");
  expect(m.level.value).toBe(1);
  await press("south");
  expect(m.page.value).toBe("map");
  await press("r1", "l2");
  expect([m.page.value, m.side.value]).toEqual(["match", 1]);
  await press("view", "r1", "r1");
  expect([title(), all("kbd")[2].textContent]).toEqual(["Controls", "X"]);
  // the button that answers is not one for the menu
  await press("south", "east");
  expect([title(), all("kbd")[2].textContent]).toEqual(["Controls", "B"]);
  await press("east", "menu");
  expect(demo().page.value).toBe("none");
  demo().page.value = "pause";
  await later();
  await press("west", "west");
  expect(demo().page.value).toBe("none");
  demo().page.value = "pause";
  await later();
  await key("ArrowDown");
  expect(hints()[0]).toBe("Esc");
});

test("menus of a game: a finger has no hints, one button for the extras, and room enough", async () => {
  await open("page=start&hands=touch", 844, 390);
  const seen = () =>
    all(".gm-bar button")
      .filter((b) => b.getClientRects().length)
      .map((b) => b.textContent);
  expect(seen()).toEqual(["Back", "Settings and rules", "Play"]);
  expect(all(".gm-cap").filter((k) => k.getClientRects().length)).toEqual([]);
  all(".gm-cells button")[4].click();
  all(".gm-opts button")[0].click();
  expect([demo().match.hero.value, demo().match.level.value]).toEqual(["4", 0]);
  all("[role=tab]")[1].click();
  await later();
  // no place is marked for a finger
  expect([demo().match.page.value, doc().activeElement]).toEqual(["map", doc().body]);
  all("[data-kind=more]")[0].click();
  await later();
  const [less, more] = all(".gm-opts button");
  less.click();
  more.click();
  more.click();
  expect(all("output")[0].textContent).toBe("90%");
});

/** What is cut off, runs out of the screen, lies on something else or is small for a finger. */
function wrong(touch: boolean, scrolls: boolean) {
  const gm = front(),
    box = gm.getBoundingClientRect(),
    out: string[] = [];
  for (const e of all("button, h2, b, p, small, output, .gm-line, dt, dd, span")) {
    const r = e.getBoundingClientRect(),
      css = win().getComputedStyle(e);
    if (!r.width || css.visibility === "hidden" || css.clipPath !== "none") continue;
    const say = (what: string) => out.push(`${what}: ${e.textContent!.slice(0, 30)}`);
    if (r.left < box.left - 1 || r.right > box.right + 1) say("out at the side");
    if (!(scrolls && e.closest(".gm-body")) && (r.top < box.top - 1 || r.bottom > box.bottom + 1))
      say("out above or below");
    if (e.scrollWidth > e.clientWidth + 1 && e.clientWidth && !e.matches(".gm-sum")) say("cut off");
    if (touch && e.matches("button") && (r.height < 41.5 || r.width < 40)) say("small");
  }
  if (!scrolls)
    for (const e of all(".gm-body, .gm-list, .gm-ask"))
      if (e.scrollHeight > e.clientHeight + 1) out.push(`scrolls: ${e.className}`);
  const ends = all(".gm-bar > *, .gm-top > *")
    .filter((e) => {
      const css = win().getComputedStyle(e);
      return e.textContent && css.visibility !== "hidden" && css.clipPath === "none";
    })
    .map((e) => e.getBoundingClientRect())
    .filter((r) => r.width);
  ends.forEach((a, i) => {
    for (const b of ends.slice(i + 1))
      if (
        a.left < b.right - 1 &&
        b.left < a.right - 1 &&
        a.top < b.bottom - 1 &&
        b.top < a.bottom - 1
      )
        out.push("two things in one place");
  });
  return out;
}
test("menus of a game: every page in five languages fits a computer and a phone, lying and upright", async () => {
  const found: string[] = [];
  let looked = 0;
  const SCREENS: [number, number, string[]][] = [
    [1280, 720, ["keys", "pad"]],
    [960, 600, ["keys", "pad"]],
    [844, 390, ["touch", "pad"]],
    [667, 325, ["touch", "keys"]],
    [568, 320, ["touch"]],
    [390, 740, ["touch", "pad"]],
    [375, 553, ["touch", "keys"]],
  ];
  for (const [w, h, devices] of SCREENS)
    for (const hands of devices) {
      await open(`page=start&hands=${hands}`, w, h);
      await Promise.all([...doc().fonts].map((f) => f.load()));
      const d = demo();
      for (const lang of LANGS) {
        d.lang.value = lang;
        for (const page of "hero map match settings rules controls pause end confirm near code room".split(
          " ",
        )) {
          d.book.value = "";
          d.room.value = null;
          d.page.value = "none";
          if (["hero", "map", "match"].includes(page)) {
            d.match.page.value = page;
            d.page.value = "start";
          } else if (["settings", "rules", "controls"].includes(page)) d.book.value = page;
          else if (["near", "code", "room"].includes(page)) {
            d.roomPage.value = page === "code" ? "code" : "near";
            d.page.value = "rooms";
            await later();
            if (page === "room") all(".gm-go")[0].click();
          } else {
            d.page.value = page === "end" ? "end" : "pause";
            await later();
            if (page === "confirm") all("button").at(-1)!.click();
          }
          await later();
          await later();
          looked++;
          for (const x of wrong(hands === "touch", ["rules", "controls"].includes(page)))
            found.push(`${w}x${h} ${hands} ${lang} ${page}, ${x}`);
          if (page === "confirm") all("button")[0].click();
        }
      }
    }
  expect(looked).toBe((6 * 2 + 1) * 5 * 12);
  expect(found).toEqual([]);
});
