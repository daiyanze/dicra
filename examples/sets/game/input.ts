/** What the menus ask of the player's hands, from syndroo, which reads the keyboard, the gamepad and the finger for the game already. With another library: the same eight answers. */
import type { GameInput } from "dicranum/game";
import { type Controls, Nudges, type PadButton } from "syndroo";

export function handsOf(controls: Controls<never>): GameInput {
  const { pad } = controls,
    nudges = new Nudges(pad);
  return {
    device: () => controls.device,
    keyName: (code) => controls.name(code),
    padName: (button) => pad.cap(button as PadButton),
    pressed: (button) => pad.active && pad.pressed(button as PadButton),
    step: (dt) => nudges.read(dt),
    scroll: () => (pad.active ? pad.right.y : 0),
    asking: () => controls.asking,
    onChange: (run) => controls.on("change", run),
  };
}
