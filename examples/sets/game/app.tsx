/**
 * The menus of a game, whole: bun run dev examples/sets/game, then http://localhost:3000/?page=pause&lang=fr&hands=pad. The documentation shows them in a frame of this page.
 * Each file beside it is a page to copy; input.ts is how syndroo tells the menus what the player holds. This one stands in for the game: what it keeps, and which page is open.
 */
import { effect, render, signal } from "dicranum";
import { createGameMenu, type GameDevice, type GameMenu } from "dicranum/game";
import { Controls } from "syndroo";
import { face, ground, plan, play } from "./art";
import Confirm from "./confirm";
import ControlsPage from "./controls";
import { ACTIONS, HEROES, MAPS } from "./data";
import End from "./end";
import { handsOf } from "./input";
import Pause from "./pause";
import Rooms, { type Person, type Room } from "./rooms";
import Rules from "./rules";
import Settings from "./settings";
import Start, { newMatch } from "./start";

const LANGS = ["zh", "en", "fr", "de", "pt"] as const;
type Lang = (typeof LANGS)[number];
const asked = new URLSearchParams(location.search),
  html = document.documentElement,
  /** "pad" is one of Xbox, "ps" one of PlayStation. What the player really takes comes before it. */
  shown = asked.get("hands");
let forced: GameDevice | undefined =
  shown === "ps" ? "pad" : ((shown as GameDevice | null) ?? undefined);
const lang = signal<Lang>(LANGS.find((l) => l === asked.get("lang")) ?? "zh");
html.dataset.ground = asked.get("ground") ?? "dark";
html.style.setProperty("--gm-art", ground);
document.body.style.backgroundImage = play;
effect(() => {
  html.lang = lang.value;
});

// ---- the hands ----
type Act = (typeof ACTIONS)[number]["id"];
const controls = new Controls<Act>(
  Object.fromEntries(ACTIONS.map((a) => [a.id, { keys: [a.key], pad: [a.pad] }])) as never,
  { on: () => false },
);
if (shown === "ps") controls.pad.kind = "playstation";
const hands = handsOf(controls as never),
  began = hands.device();
const menu: GameMenu = createGameMenu({
  // in the frame of a page it does not take the focus from that
  inPage: asked.has("framed"),
  binds: {
    up: { key: ["ArrowUp", "KeyW"] },
    down: { key: ["ArrowDown", "KeyS"] },
    left: { key: ["ArrowLeft", "KeyA"] },
    right: { key: ["ArrowRight", "KeyD"] },
    press: { key: ["Enter", "Space"], pad: "south" },
    back: { key: "Escape", pad: "east" },
    start: { key: "KeyF", pad: "menu" },
    prev: { key: "KeyQ", pad: "l1" },
    next: { key: "KeyE", pad: "r1" },
    line1: { key: "Digit1", pad: "west" },
    line2: { key: "Digit2", pad: "l2" },
    line3: { key: "Digit3", pad: "r2" },
    settings: { key: "KeyU", pad: "view" },
    rules: { key: "KeyI" },
    controls: { key: "KeyO", pad: "north" },
    anew: { key: "KeyR", pad: "west" },
    other: { key: "KeyT", pad: "l2" },
    lock: { key: "KeyL", pad: "west" },
    wipe: { key: "Backspace", pad: "west" },
  },
  input: {
    ...hands,
    device: () => forced ?? hands.device(),
    onChange: (run) =>
      hands.onChange(() => {
        if (hands.device() !== began) forced = undefined;
        run();
      }),
  },
});
if (asked.has("framed")) addEventListener("focus", () => menu.first());
let last = performance.now();
const frame = (now: number) => {
  controls.read();
  menu.read((now - last) / 1000);
  last = now;
  requestAnimationFrame(frame);
};
requestAnimationFrame(frame);

// ---- what the game keeps ----
const match = newMatch(),
  sound = { volume: signal(80), music: signal(60), mute: signal(false), shake: signal(true) };
const reset = () => {
  sound.volume.value = 80;
  sound.music.value = 60;
  sound.mute.value = false;
  sound.shake.value = true;
};
const roomPage = signal("near"),
  rooms = signal<readonly Room[]>([
    { id: "a", name: "Mara", players: [2, 8] },
    { id: "b", name: "客厅电脑", players: [5, 10], playing: true },
    { id: "c", name: "Jonas", players: [3, 8], locked: true },
    { id: "d", name: "Ines", players: [8, 8] },
  ]),
  room = signal<{ code: string; locked: boolean; people: readonly Person[] } | null>(null);
const enter = (code = "4821") => {
  room.value = {
    code,
    locked: false,
    people: [
      { id: "1", name: "Noor", art: face(0), is: "leads" },
      { id: "2", name: "Mara", art: face(9), is: "ready" },
      { id: "3", name: "Jonas", art: face(21), is: "ready" },
      { id: "4", name: "Ines", art: face(30), is: "notyet" },
    ],
  };
};

// ---- which page is open: the later ones lie over the earlier ----
type Page = "start" | "pause" | "end" | "rooms" | "none";
const page = signal<Page>("start"),
  /** Settings, rules or controls, over the page that opened them; "" for none. */
  book = signal(""),
  leaving = signal(false);
const first = asked.get("page") ?? "start";
if (["settings", "rules", "controls"].includes(first)) book.value = first;
else if (first === "confirm") {
  page.value = "pause";
  leaving.value = true;
} else if (first === "code" || first === "room") {
  page.value = "rooms";
  roomPage.value = first === "code" ? "code" : "near";
  if (first === "room") enter();
} else page.value = first as Page;
match.page.value = asked.get("tab") ?? "hero";

const go = (to: Page) => {
  leaving.value = false;
  page.value = to;
};
const other = () => {
  match.page.value = "map";
  go("start");
};
const shut = () => {
  book.value = "";
};
const open = (to: string) => {
  book.value = to;
};

const under = () => {
  const l = lang.value;
  switch (page.value) {
    case "start":
      return (
        <Start
          menu={menu}
          lang={l}
          title={l === "zh" ? "夺旗" : "Flags"}
          match={match}
          heroes={HEROES.map((h, i) => ({ value: String(i), label: h, art: face(i) }))}
          portrait={(hero) => face(Number(hero))}
          maps={MAPS.map((m, i) => ({
            value: String(i),
            label: m[l][0],
            note: m[l][1],
            art: plan(i),
          }))}
          onStart={() => go("none")}
          onBack={() => go("rooms")}
          onOpen={open}
        />
      );
    case "pause":
      return (
        <Pause
          menu={menu}
          lang={l}
          onResume={() => go("none")}
          onAnew={() => go("none")}
          onOther={other}
          onOpen={open}
          onLeave={() => {
            leaving.value = true;
          }}
        />
      );
    case "end":
      return (
        <End
          menu={menu}
          lang={l}
          score="4 : 2"
          stats={["12:40", "17", "3"]}
          onAgain={() => go("none")}
          onOther={other}
          onBack={() => go("start")}
        />
      );
    case "rooms":
      return (
        <Rooms
          menu={menu}
          lang={l}
          rooms={rooms}
          room={room}
          page={roomPage}
          onJoin={(r) => enter("code" in r ? r.code : undefined)}
          onHost={() => enter()}
          onLock={(locked) => {
            room.value = { ...room.peek()!, locked };
          }}
          onLeave={() => {
            room.value = null;
          }}
          onStart={() => go("none")}
          onBack={() => go("start")}
        />
      );
    default:
      return null;
  }
};
const opened = () => {
  const all = { menu, lang: lang.value, page: book, onBack: shut };
  switch (book.value) {
    case "settings":
      return <Settings {...all} {...sound} onReset={reset} />;
    case "rules":
      return (
        <Rules
          {...all}
          use={() =>
            menu.device.value === "touch"
              ? ACTIONS[0].button[lang.value]
              : controls.cap("use", menu.device.value)
          }
        />
      );
    case "controls":
      return (
        <ControlsPage
          {...all}
          actions={ACTIONS.map((a) => ({ id: a.id, label: a.label[lang.value] }))}
          name={(id) => controls.cap(id as Act, menu.device.value)}
          ask={(id) => controls.ask(id as Act, menu.device.value === "pad" ? "pad" : "keys")}
          onReset={() => controls.reset()}
        />
      );
    default:
      return null;
  }
};
render(document.getElementById("game")!, () => (
  <>
    {under}
    {opened}
    {() =>
      leaving.value && (
        <Confirm
          menu={menu}
          lang={lang.value}
          onStay={() => {
            leaving.value = false;
          }}
          onLeave={() => go("start")}
        />
      )
    }
  </>
));
// the game itself: a press of its key for the pause stops it
window.addEventListener("keydown", (e) => {
  if (page.value === "none" && (e.code === "KeyP" || e.code === "Escape")) {
    e.stopPropagation();
    go("pause");
  }
});
document.getElementById("game")!.addEventListener("click", (e) => {
  if (page.value === "none" && e.target === e.currentTarget) go("pause");
});
Object.assign(window, { gameDemo: { lang, page, book, room, roomPage, match, menu, controls } });
