/**
 * The menus of a game: whole screens of big things to choose, which a keyboard, a gamepad and a finger all get to. They are not in "dicranum": import them from "dicranum/game".
 *
 *   const menu = createGameMenu({ binds, input });                     what each key does, and who reads the gamepad (headless/game.ts)
 *   <GameScreen menu={menu} title="Unpack" onward={next}
 *     tabs={<GameTabs label="Pages" value={page} items={[{ value: "hero", label: "Character" }, { value: "match", label: "Match" }]} />}
 *     bar={<GameBar sum={() => what()}><BarButton hot="back" kind="back" onClick={leave}>Back</BarButton><BarButton hot="start" kind="go" onClick={play}>Play</BarButton></GameBar>}>
 *     {() => page.value === "hero" ? <PickGrid label="Character" value={hero} items={heroes} /> : <div class="gm-lines"><OptionRow hot="line1" label="Computer" value={level} options={levels} /></div>}
 *   </GameScreen>
 *
 * hot names one of the menu's binds: its key presses the part and its hint stands on it. A screen fills the nearest box with a position, over the picture of the game. What is drawn in
 * the canvas is the game's. Words are the game's too, in its language: nothing here says any. Looks: shapes/game.css, which shapes/all.css leaves out.
 */
/** @jsxRuntime automatic */
/** @jsxImportSource dicranum */
import { oops } from "../dev";
import { type GameMenu, lineSteps, menuOf, pickers } from "../headless/game";
import type { Child } from "../jsx-runtime";
import { For } from "../list";
import { effect, onCleanup, onMount, type ReadSignal, type Signal, signal } from "../reactive";

let made = 0;
/** Text that may change: a string, or a function of signals. */
type Words = string | (() => string);
const say = (w: Words) => (typeof w === "string" ? w : w());

const own = (el: Element) => {
  const screen = el.closest(".gm");
  return screen ? menuOf.get(screen) : undefined;
};

/** What the key or button of a name is called, on a cap. It changes with what the player holds; on a touch screen there is none. Outside a screen, in the picture of a game, give it the menu. */
export const KeyHint = ({ hot, menu }: { hot: string; menu?: GameMenu }) => (
  <kbd
    class="gm-cap"
    aria-hidden="true"
    hidden
    ref={(el) =>
      onMount(() =>
        effect(() => {
          const name = (menu ?? own(el))?.cap(hot) ?? "";
          el.textContent = name;
          el.hidden = !name;
        }),
      )
    }
  />
);
const Cap = ({ hot }: { hot?: string }) => (hot ? <KeyHint hot={hot} /> : null);

const Layer = (p: { menu: GameMenu; over?: boolean; onward?: () => void; children: Child }) => (
  <div
    class="gm"
    data-device={() => p.menu.device.value}
    ref={(el) => {
      menuOf.set(el, p.menu);
      let leave = () => {};
      onMount(() => {
        leave = p.menu.enter(el, p);
      });
      onCleanup(() => leave());
    }}
  >
    {p.children}
  </div>
);

export interface GameScreenProps {
  menu: GameMenu;
  title: Child;
  /** <GameTabs>, beside the title. */
  tabs?: Child;
  /** <GameBar>, below. */
  bar?: Child;
  /** "over": the picture of the game shows through a little, for a pause. "plain": only the ground, without --gm-art. */
  ground?: "over" | "plain";
  /** What Enter does on something that is chosen already, or on a line: the next page, or the start. Without it Enter goes through the options of a line. */
  onward?: () => void;
  children?: Child;
}
/** One whole screen. A second one that opens while it is there covers it, and gives the player's place back when it goes. */
export function GameScreen(p: GameScreenProps) {
  const id = `gm-${++made}`;
  return (
    <Layer menu={p.menu} onward={p.onward}>
      <section
        class="gm-screen"
        aria-labelledby={id}
        data-over={p.ground === "over"}
        data-plain={p.ground === "plain"}
      >
        <header class="gm-top">
          <h2 id={id}>{p.title}</h2>
          {p.tabs}
        </header>
        <div class="gm-body">{p.children}</div>
        {p.bar}
      </section>
    </Layer>
  );
}

/** A question over the open screen. Its buttons are <BarButton>s; the first one has the focus, so put the harmless one there, with the name of back. */
export function GameAsk(p: { menu: GameMenu; title: Child; buttons: Child; children?: Child }) {
  const id = `gm-${++made}`;
  return (
    <Layer menu={p.menu} over>
      <div class="gm-veil">
        <div
          class="gm-ask"
          role="alertdialog"
          aria-modal="true"
          aria-labelledby={id}
          aria-describedby={`${id}-text`}
        >
          <h2 id={id}>{p.title}</h2>
          <p id={`${id}-text`}>{p.children}</p>
          <div class="gm-two">{p.buttons}</div>
        </div>
      </div>
    </Layer>
  );
}

export interface GameTabsProps {
  /** For screen readers: what the tabs are of. */
  label: Words;
  value: Signal<string>;
  items: readonly { value: string; label: Child }[];
  /** What the two ends are called for screen readers. */
  before: Words;
  after: Words;
  /** The names whose keys turn the pages. */
  hots?: readonly [before: string, after: string];
}
/** Names of pages, with the one before and the one after at the ends; past the last comes the first. The page itself is the screen's: show the one that value names. */
export function GameTabs({ items, value, hots = ["prev", "next"], ...p }: GameTabsProps) {
  if (!items.length) throw oops("<GameTabs> has no items. Give it at least one.");
  let bar!: HTMLElement;
  const go = (to: string) => {
    if (value.peek() === to) return;
    value.value = to;
    // the new page has to be there first, and its parts at work
    queueMicrotask(() => own(bar)?.first());
  };
  const turn = (by: number) => {
    const at = items.findIndex((t) => t.value === value.peek());
    go(items[(at + by + items.length) % items.length].value);
  };
  const end = (i: 0 | 1) => (
    <button
      type="button"
      class="gm-turn"
      tabindex="-1"
      data-hot={hots[i]}
      aria-label={i ? p.after : p.before}
      onClick={() => turn(i ? 1 : -1)}
    >
      <KeyHint hot={hots[i]} />
    </button>
  );
  return (
    <div
      class="gm-tabs"
      ref={(el) => {
        bar = el;
      }}
    >
      {end(0)}
      <div role="tablist" aria-label={p.label}>
        {items.map((t) => (
          <button
            type="button"
            role="tab"
            aria-selected={() => value.value === t.value}
            tabindex={() => (value.value === t.value ? 0 : -1)}
            onClick={() => go(t.value)}
          >
            {t.label}
          </button>
        ))}
      </div>
      {end(1)}
    </div>
  );
}

export interface PickItem {
  value: string;
  label: string;
  /** The picture: an <img>, a <canvas>, an <svg>. */
  art?: Child;
  /** A line under the name, on a card. */
  note?: Child;
  disabled?: boolean;
}
export interface PickProps {
  label: Words;
  value: Signal<string>;
  items: readonly PickItem[];
  /** How many stand beside one another; on a phone held upright it is the styles that say. */
  columns?: number;
}
const Picks = (p: PickProps & { kind: "gm-cells" | "gm-cards" }) => (
  <div
    class={p.kind}
    role="radiogroup"
    aria-label={p.label}
    style={p.columns ? `--gm-n:${p.columns}` : undefined}
  >
    {p.items.map((x, i) => {
      const on = () => p.value.value === x.value,
        choose = () => {
          p.value.value = x.value;
        };
      return (
        <button
          type="button"
          role="radio"
          aria-checked={on}
          aria-label={p.kind === "gm-cells" ? x.label : undefined}
          disabled={x.disabled}
          tabindex={() =>
            on() || (!i && !p.items.some((y) => y.value === p.value.value)) ? 0 : -1
          }
          onClick={choose}
          ref={(el) => {
            pickers.set(el, choose);
          }}
        >
          {x.art}
          {p.kind === "gm-cards" && <b>{x.label}</b>}
          {p.kind === "gm-cards" && x.note && <small>{x.note}</small>}
        </button>
      );
    })}
  </div>
);
/** Small pictures to choose one of: characters. Going to one chooses it, so a <PickPreview> beside them shows each as the player passes. */
export const PickGrid = (p: PickProps) => <Picks {...p} kind="gm-cells" />;
/** Cards with a picture, a name and a line of words to choose one of: maps. Going to one chooses it. */
export const PickCards = (p: PickProps) => <Picks {...p} kind="gm-cards" />;
/** The one that is chosen, large, with its name. */
export const PickPreview = (p: { art: Child; name: Child; note?: Child }) => (
  <div class="gm-view">
    {p.art}
    <b>{p.name}</b>
    {p.note && <small>{p.note}</small>}
  </div>
);

export interface LineProps {
  label: Child;
  /** The name whose key goes one further in this line, and round. */
  hot?: string;
  /** A line under it. */
  note?: Child;
}
/** One line: its key, its name, and what stands on the right. */
const Line = (
  p: LineProps & {
    id: string;
    kind?: "number";
    role?: string;
    step: (by: 1 | -1, round: boolean) => void;
    children: Child;
  },
) => (
  <div
    class="gm-line"
    data-line
    data-hot={p.hot}
    ref={(el) => {
      lineSteps.set(el, p.step);
    }}
  >
    <Cap hot={p.hot} />
    <b id={p.id}>{p.label}</b>
    <div class="gm-opts" data-kind={p.kind} role={p.role} aria-labelledby={p.role && p.id}>
      {p.children}
    </div>
    {p.note && <small>{p.note}</small>}
  </div>
);

export interface OptionRowProps<T> extends LineProps {
  value: Signal<T>;
  options: readonly { value: T; label: Child }[];
}
/** One of two to five, side by side in a line. Left and right change it. */
export function OptionRow<T>({ value, options, ...p }: OptionRowProps<T>) {
  const id = `gm-${++made}`,
    buttons: HTMLElement[] = [];
  const at = () => options.findIndex((o) => Object.is(o.value, value.value));
  const step = (by: 1 | -1, round: boolean) => {
    const n = options.length,
      now = options.findIndex((o) => Object.is(o.value, value.peek())),
      to = round ? (now + by + n) % n : Math.max(0, Math.min(n - 1, now + by));
    if (!n || to === now) return;
    const had = buttons.includes(document.activeElement as HTMLElement);
    value.value = options[to].value;
    if (had) buttons[to].focus();
  };
  return (
    <Line {...p} id={id} role="radiogroup" step={step}>
      {options.map((o, i) => (
        <button
          type="button"
          role="radio"
          aria-checked={() => at() === i}
          tabindex={() => (Math.max(0, at()) === i ? 0 : -1)}
          onClick={() => {
            value.value = o.value;
          }}
          ref={(el) => {
            buttons[i] = el;
          }}
        >
          {o.label}
        </button>
      ))}
    </Line>
  );
}

export interface NumberRowProps extends LineProps {
  value: Signal<number>;
  min?: number;
  max?: number;
  step?: number;
  /** How the number is written: (v) => `${v}%`. */
  text?: (value: number) => string;
}
/** A number between two ends, with less and more beside it and a bar that shows how much. */
export function NumberRow({
  value,
  min = 0,
  max = 100,
  step = 10,
  text = String,
  ...p
}: NumberRowProps) {
  const id = `gm-${++made}`;
  const by = (way: 1 | -1, round: boolean) => {
    const now = value.peek(),
      // counted from the lowest, so that 0.1 and 0.2 make 0.3
      to = Math.round((now - min) / step) + way,
      most = Math.floor((max - min) / step + 1e-9);
    const next =
      to > most ? (round && now >= max - step / 2 ? min : max) : to < 0 ? min : min + to * step;
    value.value = Number(next.toFixed(6));
  };
  const button = (way: 1 | -1) => (
    <button
      type="button"
      tabindex="-1"
      id={`${id}-${way}`}
      aria-label={way > 0 ? "+" : "−"}
      aria-labelledby={`${id}-${way} ${id}`}
      disabled={() => (way > 0 ? value.value >= max : value.value <= min)}
      onClick={() => by(way, false)}
    >
      {way > 0 ? "+" : "−"}
    </button>
  );
  return (
    <Line {...p} id={id} kind="number" step={by}>
      {button(-1)}
      <output
        role="slider"
        tabindex="0"
        aria-labelledby={id}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={() => value.value}
        aria-valuetext={() => text(value.value)}
        style={() =>
          `--gm-at:${max > min ? Math.min(1, Math.max(0, (value.value - min) / (max - min))) : 0}`
        }
      >
        <span>{() => text(value.value)}</span>
      </output>
      {button(1)}
    </Line>
  );
}

/** On or off. */
export function SwitchRow({ value, ...p }: LineProps & { value: Signal<boolean> }) {
  const id = `gm-${++made}`;
  const flip = () => {
    value.value = !value.peek();
  };
  return (
    <Line {...p} id={id} step={flip}>
      <button
        type="button"
        role="switch"
        class="gm-knob"
        tabindex="0"
        aria-labelledby={id}
        aria-checked={() => value.value}
        onClick={flip}
      />
    </Line>
  );
}

/** The bar at the bottom. sum: what is chosen so far, in a few words; it goes first when there is no room. */
export const GameBar = (p: { sum?: Child; children?: Child }) => (
  <footer class="gm-bar">
    {p.children}
    <span class="gm-sum">{p.sum}</span>
  </footer>
);

export interface BarButtonProps {
  /**
   * go: the one thing this screen is for, large at the end. back: on a touch screen an arrow. next: the page after, which a finger has the tabs for. extra: kept
   * off a touch screen, where more stands for all of them. more: only on a touch screen.
   */
  kind?: "go" | "back" | "next" | "extra" | "more";
  hot?: string;
  onClick: () => void;
  disabled?: boolean | (() => boolean);
  /** For one that is on or off. */
  pressed?: () => boolean;
  /** The screen begins here. */
  first?: boolean;
  children: Child;
}
const BACK = "M15 4l-8 8 8 8",
  MORE = "M3 6h18M3 12h18M3 18h18";
const Icon = ({ d, name }: { d: string; name?: string }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" class={name}>
    <path d={d} />
  </svg>
);
/** A button of the bar or of a <GameAsk>, with the key that presses it. Its words are its name, also where only its picture is seen. */
export const BarButton = ({ kind, hot, children, ...p }: BarButtonProps) => (
  <button
    type="button"
    class={{ "gm-go": kind === "go" }}
    data-kind={kind}
    data-hot={hot}
    data-first={p.first}
    disabled={p.disabled}
    aria-pressed={p.pressed}
    onClick={() => p.onClick()}
  >
    {kind !== "go" && <Cap hot={hot} />}
    {kind === "back" && <Icon d={BACK} />}
    {kind === "more" && <Icon d={MORE} />}
    <span>{children}</span>
    {kind === "go" && <Cap hot={hot} />}
  </button>
);

/** Things to do, one under the other: a pause, an end. */
export const GameList = (p: { label?: Words; children: Child }) => (
  <div class="gm-list" role="group" aria-label={p.label}>
    {p.children}
  </div>
);
export interface GameItemProps {
  hot?: string;
  onClick: () => void;
  /** Press twice: the first press only says this ("Press again"), for three seconds or until the player goes elsewhere. */
  sure?: Words;
  /** The main one. */
  go?: boolean;
  disabled?: boolean | (() => boolean);
  children: Child;
}
export function GameItem({ hot, sure, children, ...p }: GameItemProps) {
  const armed = signal(false);
  let timer: ReturnType<typeof setTimeout>;
  const calm = () => {
    clearTimeout(timer);
    armed.value = false;
  };
  onCleanup(() => clearTimeout(timer));
  return (
    <button
      type="button"
      class={{ "gm-go": p.go }}
      data-hot={hot}
      data-armed={() => armed.value}
      disabled={p.disabled}
      onBlur={calm}
      onClick={(e) => {
        if (sure === undefined || armed.peek()) {
          calm();
          return p.onClick();
        }
        // its key may press it while the player is elsewhere, and Safari gives no focus to what is clicked
        e.currentTarget.focus();
        armed.value = true;
        timer = setTimeout(calm, 3000);
      }}
    >
      <span aria-live={sure === undefined ? undefined : "polite"}>
        {() => (armed.value ? say(sure!) : children) as Child}
      </span>
      <Cap hot={hot} />
    </button>
  );
}

/** One thing to do in the game and its key, to choose another for it. The game waits for the key; while wait has words the menus hear nothing. Wrap them in <div class="gm-keys">. */
export const KeyRow = (p: {
  label: Child;
  /** What its key is called now. */
  name: Words;
  /** While it waits for a key: what stands there instead, "Press a key". */
  wait?: () => string | false | undefined;
  onClick: () => void;
}) => (
  <button type="button" data-waiting={() => !!p.wait?.()} onClick={() => p.onClick()}>
    <span aria-live="polite">{() => p.wait?.() || <kbd class="gm-cap">{say(p.name)}</kbd>}</span>
    <span>{p.label}</span>
  </button>
);

export interface GameRoom {
  id: string;
  name: string;
  /** How many are in it, and how many fit. */
  players: readonly [now: number, most: number];
  /** A line of words: waiting, needs the code. */
  note?: Child;
  locked?: boolean;
  /** Seen, but not to be joined: full. */
  disabled?: boolean;
}
const LOCK = "M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4";
/** Rooms to join. empty: what stands there while there are none. */
export const RoomList = (p: {
  label: Words;
  rooms: ReadSignal<readonly GameRoom[]>;
  onJoin: (room: GameRoom) => void;
  empty?: Child;
}) => (
  <div class="gm-rooms" role="group" aria-label={p.label}>
    <For each={p.rooms} key={(r) => r.id}>
      {(r) => (
        <button
          type="button"
          disabled={() => !!r.value.disabled}
          onClick={() => p.onJoin(r.peek())}
        >
          <b>{() => r.value.name}</b>
          <span class="gm-end">
            {() => r.value.locked && <Icon d={LOCK} name="gm-lock" />}
            {() => r.value.players.join("/")}
          </span>
          {() => r.value.note && <small>{r.value.note}</small>}
        </button>
      )}
    </For>
    {() => !p.rooms.value.length && p.empty && <p class="gm-note">{p.empty}</p>}
  </div>
);
/** Who is in a room. end: what stands on the right, host or ready. */
export const RoomPeople = (p: {
  label: Words;
  people: ReadSignal<readonly { id: string; name: string; art?: Child; end?: Child }[]>;
}) => (
  <div class="gm-rooms gm-people" role="list" aria-label={p.label}>
    {() =>
      p.people.value.map((x) => (
        <div role="listitem">
          {x.art && <span class="gm-face">{x.art}</span>}
          <b>{x.name}</b>
          <span class="gm-end">{x.end}</span>
        </div>
      ))
    }
  </div>
);

const WIPE = "M9 5h12v14H9l-6-7zM12 9l6 6M18 9l-6 6";
/** The digits of a room's code: on a keyboard they are typed, with a gamepad or a finger pressed. Words or a message beside them are its children. */
export function CodePad({
  value,
  length = 4,
  ...p
}: {
  value: Signal<string>;
  length?: number;
  label: Words;
  /** What the key that takes one away is called for screen readers, and its name among the binds. */
  wipe: Words;
  hot?: string;
  children?: Child;
}) {
  const add = (d: number | string) => {
    if (value.peek().length < length) value.value += d;
  };
  const digit = (d: number) => (
    <button type="button" data-first={d === 5} onClick={() => add(d)}>
      {d}
    </button>
  );
  return (
    <div
      class="gm-code"
      ref={(el) => {
        const typed = (e: KeyboardEvent) => {
          const d = /^(?:Digit|Numpad)(\d)$/.exec(e.code)?.[1];
          if (!d || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
          if (el.closest("[inert]") || !own(el)?.hears()) return;
          e.preventDefault();
          add(d);
        };
        onMount(() => addEventListener("keydown", typed));
        onCleanup(() => removeEventListener("keydown", typed));
      }}
    >
      <div>
        <div
          class="gm-digits"
          role="status"
          aria-label={() => `${say(p.label)} ${value.value.split("").join(" ")}`}
        >
          {Array.from({ length }, (_, i) => (
            <i data-next={() => value.value.length === i}>{() => value.value[i] ?? ""}</i>
          ))}
        </div>
        {p.children}
      </div>
      <div class="gm-nums">
        {[1, 2, 3, 4, 5, 6, 7, 8, 9].map(digit)}
        <button
          type="button"
          data-hot={p.hot}
          aria-label={p.wipe}
          onClick={() => {
            value.value = value.peek().slice(0, -1);
          }}
        >
          <Icon d={WIPE} />
        </button>
        {digit(0)}
      </div>
    </div>
  );
}
