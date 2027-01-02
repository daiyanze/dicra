# The menus of a game

Whole screens of big things to choose: a start, settings, a pause, rooms to join. A keyboard, a gamepad and a finger get to all of it. They are not in `"dicranum"` and not in
`shapes/all.css`:

```tsx
import "dicranum/shapes/base.css";
import "dicranum/shapes/game.css";
import { createGameMenu, GameItem, GameList, GameScreen } from "dicranum/game";
```

Eight pages to copy, with their words in five languages, are in `examples/sets/game`. Begin from those.

## The menu, once for a game

```tsx
const menu = createGameMenu({
  binds: {
    back: { key: "Escape", pad: "east" },
    start: { key: "KeyF", pad: "menu" },
    line1: { key: "Digit1", pad: "west" },
    press: { key: ["Enter", "Space"], pad: "south" },
    up: { key: ["ArrowUp", "KeyW"] },
  },
  input, // who reads the gamepad
});
// in the game's loop, once a frame, after the gamepad has been read
menu.read(dt);
```

- **Keys are the game's.** `binds` gives a name its key (`KeyboardEvent.code`) and its gamepad button. A part says the name: `hot="start"`. Then that key presses it and its hint stands on it. A name without
  a key is a mistake that the console tells.
- `up`, `down`, `left`, `right`, `press`, `pageUp` and `pageDown` are names with a meaning. Without them it is the arrows, Enter, Space, Page Up and Page Down. `press` needs a `pad` for a gamepad to choose anything.
- **`input` is what the game knows about the hands** (`GameInput`): the device, what a key and a button are called, whether a button went down, the step a stick asks for, how far the other stick is pushed to read on. `examples/sets/game/input.ts` has it for
  syndroo. Without it there are keys, a mouse and fingers, and no gamepad.
- dicranum reads no gamepad and runs no loop. While no screen is open it listens to nothing and `read` returns at once.
- **One press, one thing.** When the game's library hears the same keys (Escape closes its own pause too), write `listen: false` and ask the menus first, in a listener that is there before the
  library's. Keep from the library only the keys it would act on too: from the others it may learn that the player is at the keyboard. `menu.read(dt)` is true in the same way when a button did something here.

  ```ts
  addEventListener("keydown", (e) => { if (menu.key(e) && e.code === "Escape") e.stopImmediatePropagation(); }, true);
  ```
- The hints follow what the player holds; on a touch screen there are none. `menu.device` is a signal of it, for what only one of them needs (a switch for vibration).
- `inPage: true` for a menu that stands beside other things on a page: it takes no focus by itself.

## A screen

```tsx
<GameScreen
  menu={menu}
  title="Unpack"
  onward={next}
  tabs={<GameTabs label="Pages" before="Page before" after="Next page" value={page} items={[{ value: "hero", label: "Character" }, { value: "map", label: "Map" }]} />}
  bar={
    <GameBar sum={() => sizes[size.value]}>
      <BarButton hot="back" kind="back" onClick={leave}>Back</BarButton>
      <BarButton hot="settings" kind="extra" onClick={settings}>Settings</BarButton>
      <BarButton kind="more" onClick={settings}>Settings and rules</BarButton>
      <BarButton hot="start" kind="go" onClick={play}>Play</BarButton>
    </GameBar>
  }
>
  {() => show[page.value]()}
</GameScreen>
```

- It fills the nearest box with a position: a `<div>` with `position: fixed; inset: 0` over the canvas. It is laid out by that box, not by the window.
- Draw it when it is open, `{() => paused.value && <Pause />}`, and nothing when it is not.
- **Screens lie on each other.** Settings opened over a pause cover it; when they go, the player is back on the line they came from. Keep the pause drawn and draw the settings after it.
- `ground="over"` lets the picture of the game through, for a pause or an end. Give it the picture as it stands: nothing is blurred here. For the others `--gm-art` is a small picture that was blurred beforehand.
- `onward` is what Enter does on something that is chosen already: the next page. Without it Enter goes through the options of a line.
- `<BarButton kind>`: `go` the main one, `back`, `next`, `extra` (kept off a touch screen), `more` (only there, for all the extras). `first`: the screen begins here.
- `<BarGuest hot kind="extra">{button}</BarGuest>` puts a `<button>` that another library made into the bar, with its key beside it. Its words, its clicks and `hidden` stay that library's.
- `<GameAsk menu title buttons>` is a question over the open screen. Its first button has the focus: the harmless one, with the name of back.
- `<KeyHint hot menu>` outside a screen shows a key in the picture of the game.

## What stands on it

```tsx
<div class="gm-pick">
  {() => <PickPreview art={portrait(hero.value)} name={nameOf(hero.value)} />}
  <PickGrid label="Character" value={hero} columns={12} items={heroes} />
  <div class="gm-lines"><OptionRow hot="line1" label="Computer" value={level} options={levels} /></div>
</div>
<PickCards label="Map" value={map} columns={5} items={maps} />
<div class="gm-lines">
  <OptionRow hot="line1" label="Players" value={size} options={[{ value: 5, label: "5 v 5" }, { value: 10, label: "10 v 10" }]} />
  <NumberRow hot="line2" label="Volume" value={volume} step={10} text={(v) => `${v}%`} />
  <SwitchRow label="Mute" value={mute} />
</div>
<div class="gm-split">
  <GameList>
    <GameItem hot="back" go onClick={resume}>Resume</GameItem>
    <GameItem hot="anew" sure="Press again" onClick={restart}>Restart</GameItem>
  </GameList>
  <div class="gm-side"><b>4 : 2</b></div>
</div>
<div class="gm-keys"><KeyRow label="Walk" name={["A", "D"]} /><KeyRow label="Jump" name={() => nameOf("jump")} wait={() => waits.value === "jump" && "Press a key"} onClick={ask} /></div>
<RoomList label="Rooms nearby" rooms={rooms} onJoin={join} />
<RoomPeople label="Room" people={people} />
<CodePad label="Code" value={code} wipe="Delete a digit" hot="wipe"><p>It is on the host's screen.</p></CodePad>
```

- `value` is always a signal of yours, written as the player changes it.
- `art` is an `<img>`, `<canvas>` or `<svg>`: the styles give it its size.
- Going to a character or a map chooses it. A line is one stop, and left and right change it.
- While a `<KeyRow>` has words in `wait` the menus hear nothing: the game takes the next key, calls `preventDefault()` on it, and clears `wait`.
- `name` of a `<KeyRow>` may be a list, for an action with several keys. Without `onClick` the key cannot be changed: the row is only read.
- The bar of a `<NumberRow>` can be pulled with a mouse or a finger.
- What stands in `gm-side` may be long, a list of 24 players: it scrolls, and on a phone held upright the buttons stay in sight. Page Up, Page Down and `input.scroll` move it, or `gm-body`, or what has
  `data-scroll`.
- Every part takes an `id`. Its key's name is on it as `data-gm-hot`.
- **Words are yours**, in the player's language, those for screen readers too. Put `lang` on `<html>`.
- Plain classes, for the layout: `gm-pick`, `gm-lines`, `gm-split`, `gm-side`, `gm-told` (paragraphs to read), `gm-note`, `gm-keys`, `gm-room` with `gm-big`.
- Looks are `--gm-*` variables ([THEMES.md](../THEMES.md)), which follow the theme when left out. `poster` has a dark set with gold for what is chosen; a game sets `--gm-ground`, `--gm-go` and `--gm-go-ink` of its own.
