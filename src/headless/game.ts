/**
 * What the menus of a game do, with no looks: the arrows go from one thing to the next, keys and gamepad buttons that the game names press what has them,
 * and each hint is called after what the player holds. <GameScreen> and the others (components/game.tsx) are the looks.
 *
 *   const menu = createGameMenu({
 *     binds: { start: { key: "KeyF", pad: "menu" }, back: { key: "Escape", pad: "east" }, line1: { key: "Digit1", pad: "west" } },
 *     input,                                                   // who reads the gamepad: the game's own library. Without it, keys and fingers only
 *   });
 *   <GameScreen menu={menu} title="Unpack" bar={<BarButton hot="start" kind="go" onClick={play}>Play</BarButton>}> ... </GameScreen>
 *   menu.read(dt);                                             // in the game's loop, once a frame, after it has read the gamepad
 *
 * No key is written in here but the arrows, Enter, Space, Page Up and Page Down, and binds named up, down, left, right, press, pageUp and pageDown replace those. It runs no loop, and while no
 * screen of it is open it listens to nothing. Of the screens that are open the last one hears the player; the others keep their place and wait.
 */
import { warn } from "../dev";
import { type ReadSignal, signal } from "../reactive";

export type GameDevice = "keys" | "pad" | "touch";
/** What does something: keys by their code ("KeyF"), the first being the one a hint shows, and a button of a gamepad by the name that input knows. */
export interface GameBind {
  key?: string | readonly string[];
  pad?: string;
}
/** What the game tells the menus about the player's hands. */
export interface GameInput {
  /** What the player holds now. */
  device(): GameDevice;
  /** What a key is called on this keyboard: "KeyQ" is A in France. */
  keyName?(code: string): string;
  /** What a button is called on this gamepad: "south" is A, or a cross. */
  padName?(button: string): string;
  /** Whether that button went down since the last frame. */
  pressed?(button: string): boolean;
  /** The step a stick or the cross asks for now, with its own repeat while it is held; null for none. Down is 1. */
  step?(dt: number): readonly [x: number, y: number] | null;
  /** How far the stick for reading is pushed now, -1 to 1, down being 1: it moves what is longer than its place. */
  scroll?(): number;
  /** True while the game waits for a key to put on something. The menus hear nothing then. */
  asking?(): boolean;
  /** Calls run when the device or a name changes. Returns the way to stop. */
  onChange(run: () => void): () => void;
}
export interface GameMenuOptions {
  /** What each name does it with. A part says the name: hot="start". */
  binds: Readonly<Record<string, GameBind>>;
  input?: GameInput;
  /** false: the menus listen to no keys by themselves, and the game hands them on with menu.key(event). For a game whose own library hears the same keys: it can ask the menus first. */
  listen?: boolean;
  /** For menus in a part of a page, beside other things: they take no focus by themselves, and hear the player only while the focus is in them. */
  inPage?: boolean;
}
export interface GameMenu {
  /** What the hints are written for. After a gamepad or a finger it turns to keys once the mouse is over no button, so that none moves away from under it. */
  readonly device: ReadSignal<GameDevice>;
  /** What the key or button of a name is called now: "" on a touch screen and where it has none. Read in a function it follows the device. */
  cap(name: string): string;
  /** Once a frame from the game's loop: what the gamepad asks for. Costs nothing while no screen is open. True when a button did something here, so that it is not one for the game too. */
  read(dt: number): boolean;
  /** What a keydown does here, for a game that hands its keys on (listen: false). True when it did something: then nobody else should hear it. */
  key(event: KeyboardEvent): boolean;
  /** One step that way, as an arrow does. */
  move(x: number, y: number): void;
  /** Presses what has that name on the open screen. False where there is none. */
  press(name: string): boolean;
  /** Goes to where a player begins on the open screen: what is chosen, the first line, the first button. */
  first(): void;
  /** Whether what the player presses now is for it. */
  hears(): boolean;
  /** Whether a screen of it is open. */
  readonly open: ReadSignal<boolean>;
  /** For who draws the screens: el is open from now until the returned function runs. over: what was open before stays in sight under it. */
  enter(el: HTMLElement, o?: { over?: boolean; onward?: () => void }): () => void;
}

/** What left and right do to a line of options; round: past the last comes the first. */
export const lineSteps = new WeakMap<Element, (by: 1 | -1, round: boolean) => void>();
/** Going to one of these is choosing it. */
export const pickers = new WeakMap<Element, () => void>();
/** The menu a screen belongs to. */
export const menuOf = new WeakMap<Element, GameMenu>();

const SIGNS: Record<string, string> = {
  Enter: "↵",
  Escape: "Esc",
  Backspace: "⌫",
  Space: "␣",
  ArrowUp: "↑",
  ArrowDown: "↓",
  ArrowLeft: "←",
  ArrowRight: "→",
};
const plainName = (code: string) => SIGNS[code] ?? code.replace(/^(Key|Digit)|(Left|Right)$/g, "");

/** For a page without a library of its own for input: it sees keys, a mouse and fingers. */
function plainInput(): GameInput {
  let now: GameDevice =
    typeof matchMedia === "function" && matchMedia("(pointer: coarse)").matches ? "touch" : "keys";
  return {
    device: () => now,
    onChange(run) {
      const see = (e: Event) => {
        const is = (e as PointerEvent).pointerType === "touch" ? "touch" : "keys";
        if (is !== now) {
          now = is;
          run();
        }
      };
      const on = ["keydown", "pointerdown", "pointermove"];
      for (const t of on) addEventListener(t, see, true);
      return () => {
        for (const t of on) removeEventListener(t, see, true);
      };
    },
  };
}

const WAYS = {
  up: ["ArrowUp", 0, -1],
  down: ["ArrowDown", 0, 1],
  left: ["ArrowLeft", -1, 0],
  right: ["ArrowRight", 1, 0],
} as const;
type Way = keyof typeof WAYS;
const keysOf = (b?: GameBind) =>
  b?.key === undefined ? [] : typeof b.key === "string" ? [b.key] : b.key;
const off = (e: Element) =>
  (e as HTMLButtonElement).disabled || e.getAttribute("aria-disabled") === "true";
/** A line or a thing to choose counts as one, whatever of it has the focus. */
const whole = (e: Element) => e.closest<HTMLElement>("[data-line]") ?? (e as HTMLElement);

interface Open {
  el: HTMLElement;
  over: boolean;
  onward?: () => void;
  was: Element | null;
}

/** What moves with Page Up, Page Down and the stick for reading. */
const READS = ".gm-body, .gm-side, [data-scroll]";

export function createGameMenu({
  binds,
  input = plainInput(),
  inPage,
  listen = true,
}: GameMenuOptions): GameMenu {
  const device = signal<GameDevice>(input.device()),
    names = signal(0),
    open = signal(false),
    stack: Open[] = [],
    padded = Object.keys(binds).filter((n) => binds[n].pad && n !== "press"),
    pressKeys = binds.press?.key === undefined ? ["Enter", "Space"] : keysOf(binds.press);
  let stop = () => {},
    asked = false,
    wait = 0,
    onButton = false;
  const ways = (Object.keys(WAYS) as Way[]).map(
    (w) =>
      [binds[w]?.key === undefined ? [WAYS[w][0]] : keysOf(binds[w]), WAYS[w][1], WAYS[w][2]] as [
        readonly string[],
        number,
        number,
      ],
  );
  const pages = (
    [
      ["pageUp", "PageUp", -0.8],
      ["pageDown", "PageDown", 0.8],
    ] as const
  ).map(
    ([name, code, by]) =>
      [binds[name]?.key === undefined ? [code] : keysOf(binds[name]), by] as [
        readonly string[],
        number,
      ],
  );
  const front = () => stack.at(-1);
  const asking = () =>
    !!input.asking?.() || front()!.el.querySelector(":scope [data-waiting]") !== null;
  const focused = () => {
    const at = document.activeElement;
    return at && front()?.el.contains(at) ? (at as HTMLElement) : null;
  };
  const hears = () => stack.length > 0 && !asking() && (!inPage || !!focused());
  const go = (e: HTMLElement) =>
    (e.hasAttribute("data-line")
      ? (e.querySelector<HTMLElement>('[tabindex="0"]') ?? e)
      : e
    ).focus();

  /** What the arrows stop at, in the order of the page. Tabs have keys of their own, and the Tab key. */
  const stops = () =>
    [
      ...front()!.el.querySelectorAll<HTMLElement>("[data-line], button, a[href], [data-stop]"),
    ].filter(
      (e) => whole(e) === e && !e.closest(".gm-tabs") && !off(e) && e.getClientRects().length > 0,
    );
  const first = () => {
    if (!stack.length || device.peek() === "touch") return;
    const all = stops(),
      body = all.filter((e) => e.closest(".gm-body, .gm-ask"));
    const to =
      all.find((e) => e.hasAttribute("data-first")) ??
      body.find((e) => pickers.has(e) && e.getAttribute("aria-checked") === "true") ??
      body[0] ??
      all[0];
    if (to) go(to);
  };

  const turn = (by: 1 | -1) => {
    const tabs = [...front()!.el.querySelectorAll<HTMLElement>('[role="tab"]')],
      at = tabs.findIndex((t) => t.getAttribute("aria-selected") === "true");
    tabs[(at + by + tabs.length) % tabs.length]?.click();
  };
  /** What is longer than its place: the innermost and last, which is what there is to read beside the buttons. */
  const long = () => {
    let found: HTMLElement | undefined;
    for (const e of front()!.el.querySelectorAll<HTMLElement>(READS))
      if (e.scrollHeight > e.clientHeight + 1 && e.clientHeight) found = e;
    return found;
  };
  const page = (by: number) => {
    const e = long();
    e?.scrollBy({ top: by * e.clientHeight });
    return !!e;
  };
  function move(x: number, y: number) {
    if (!stack.length) return;
    const now = focused();
    if (!now) return first();
    if (now.getAttribute("role") === "tab") {
      if (x) turn(x > 0 ? 1 : -1);
      else if (y > 0) first();
      return;
    }
    const from = whole(now),
      step = lineSteps.get(from);
    // in a row that reads from the right, forward is to the left
    if (x && step)
      return step(x > 0 === (getComputedStyle(from).direction !== "rtl") ? 1 : -1, false);
    const a = from.getBoundingClientRect(),
      midX = (r: DOMRect) => r.left + r.width / 2,
      midY = (r: DOMRect) => r.top + r.height / 2,
      all = stops();
    let best: HTMLElement | undefined,
      least = Infinity;
    for (const e of all) {
      if (e === from) continue;
      const b = e.getBoundingClientRect(),
        ahead = x ? (midX(b) - midX(a)) * x : (midY(b) - midY(a)) * y;
      if (ahead < 4) continue;
      const apart = x
        ? Math.max(0, a.top - b.bottom, b.top - a.bottom)
        : Math.max(0, a.left - b.right, b.left - a.right);
      // to the side one stays in the row
      if (x && apart > 0) continue;
      const far = ahead + apart * 4 + Math.abs(x ? midY(b) - midY(a) : midX(b) - midX(a)) * 0.3;
      if (far < least) {
        least = far;
        best = e;
      }
    }
    // nothing more to stop at, but there may be more to read
    if (!best) {
      if (y) page(y * 0.6);
      return;
    }
    // from outside one comes to what is chosen, or going past would choose another
    if (pickers.has(best) && !pickers.has(from))
      best =
        all.find(
          (e) =>
            pickers.has(e) &&
            e.parentElement === best!.parentElement &&
            e.getAttribute("aria-checked") === "true",
        ) ?? best;
    go(best);
    pickers.get(best)?.();
  }

  /** What Enter does where it is. What is chosen already leads on, where the screen has an onward. */
  function confirm(e: HTMLElement) {
    const at = whole(e),
      step = lineSteps.get(at);
    if (step || pickers.has(at)) {
      const { onward } = front()!;
      if (onward) onward();
      else if (step) step(1, true);
      else e.click();
    } else e.click();
  }
  const has = (name: string) => {
    if (stack.length)
      for (const e of front()!.el.querySelectorAll<HTMLElement>(
        `[data-gm-hot="${CSS.escape(name)}"]`,
      ))
        if (!off(e) && !e.closest("[hidden]")) return e;
  };
  function press(name: string) {
    const e = has(name),
      step = e && lineSteps.get(e);
    if (!e) return false;
    if (step) {
      if (device.peek() !== "touch") go(e);
      step(1, true);
    } else e.click();
    return true;
  }

  const handed = (to: GameDevice) => {
    clearTimeout(wait);
    device.value = to;
  };
  const changed = () => {
    names.value++;
    const now = input.device();
    clearTimeout(wait);
    if (now === device.peek()) return;
    // a finger that is on a button presses that one first: another look would take it away from under it
    if (now === "touch") wait = window.setTimeout(handed, onButton ? 300 : 0, now);
    else if (now === "pad") handed(now);
  };
  /** True: it did something here. */
  const key = (e: KeyboardEvent): boolean => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.isComposing || e.defaultPrevented) return false;
    const at = e.target as HTMLElement;
    if (at?.matches?.("input, textarea, select, [contenteditable]")) return false;
    if (!hears()) return false;
    handed("keys");
    const way = ways.find(([codes]) => codes.includes(e.code));
    if (way) {
      e.preventDefault();
      move(way[1], way[2]);
      return true;
    }
    if (pressKeys.includes(e.code)) {
      const now = focused();
      // a button knows Enter and Space by itself; held down, it would go through one page after another
      const own = now && /^(Enter|Space)$/.test(e.code) && whole(now) === now && !pickers.has(now);
      if (own && !e.repeat) return true;
      e.preventDefault();
      if (e.repeat) return true;
      if (now) confirm(now);
      else first();
      return true;
    }
    for (const [codes, by] of pages)
      if (codes.includes(e.code)) {
        if (!page(by)) return false;
        e.preventDefault();
        return true;
      }
    // held down it does nothing twice, but it is still the menu's
    for (const name in binds)
      if (keysOf(binds[name]).includes(e.code) && (e.repeat ? has(name) : press(name))) {
        e.preventDefault();
        return true;
      }
    return false;
  };
  const pointer = (e: PointerEvent) => {
    onButton = !!(e.target as Element | null)?.closest?.("button, a, [data-line]");
    if (
      e.pointerType === "mouse" &&
      !onButton &&
      device.peek() !== "keys" &&
      input.device() === "keys"
    )
      handed("keys");
  };
  const start = () => {
    const stopInput = input.onChange(changed);
    if (listen) addEventListener("keydown", key, true);
    addEventListener("pointermove", pointer, true);
    addEventListener("pointerdown", pointer, true);
    device.value = input.device();
    stop = () => {
      stopInput();
      clearTimeout(wait);
      removeEventListener("keydown", key, true);
      removeEventListener("pointermove", pointer, true);
      removeEventListener("pointerdown", pointer, true);
    };
  };
  /** Only the last one can be reached, and what a whole screen covers is not drawn. */
  const layer = () => {
    let covered = false;
    for (let i = stack.length - 1; i >= 0; i--) {
      const { el, over } = stack[i];
      el.inert = i < stack.length - 1;
      el.hidden = covered;
      covered ||= !over;
    }
  };

  return {
    device,
    open,
    cap(name) {
      names.value;
      const is = device.value,
        b = binds[name];
      if (!b || is === "touch") return "";
      if (is === "pad") return b.pad ? (input.padName?.(b.pad) ?? b.pad) : "";
      const code = keysOf(b)[0];
      return code ? (input.keyName?.(code) ?? plainName(code)) : "";
    },
    key,
    read(dt) {
      if (!stack.length) return false;
      const ask = asking(),
        // the press that answered is not one for the menu
        skip = ask || asked;
      asked = ask;
      const way = input.step?.(dt);
      if (skip || !input.pressed || !hears()) return false;
      const reads = input.scroll?.();
      if (reads) long()?.scrollBy(0, reads * 900 * dt);
      if (way) {
        move(way[0], way[1]);
        return true;
      }
      if (binds.press?.pad && input.pressed(binds.press.pad)) {
        const now = focused();
        if (now) confirm(now);
        else first();
        return true;
      }
      for (const name of padded) if (input.pressed(binds[name].pad!) && press(name)) return true;
      return false;
    },
    move,
    press,
    first,
    hears,
    enter(el, { over = false, onward } = {}) {
      for (const e of el.querySelectorAll<HTMLElement>("[data-gm-hot]"))
        if (!binds[e.dataset.gmHot!])
          warn(
            `hot="${e.dataset.gmHot}" has no key: binds of createGameMenu names ${Object.keys(binds).join(", ")}.`,
          );
      const me: Open = { el, over, onward, was: document.activeElement };
      if (!stack.length) start();
      stack.push(me);
      layer();
      if (!inPage || stack.length > 1) first();
      open.value = true;
      return () => {
        const at = stack.indexOf(me),
          top = at === stack.length - 1;
        if (at < 0) return;
        stack.splice(at, 1);
        if (!stack.length) stop();
        layer();
        // back to where the player was on the screen before
        if (top && stack.length && device.peek() !== "touch") {
          if (me.was?.isConnected && front()!.el.contains(me.was)) (me.was as HTMLElement).focus();
          else first();
        }
        open.value = stack.length > 0;
      };
    },
  };
}
