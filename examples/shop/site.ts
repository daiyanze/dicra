/** What every page uses: reading, sending, and drawing into the frame. */
import { createLoader, createSender, pageSignal, render, type Child } from "dicranum";

const loader = createLoader({ signal: pageSignal });
export const { load, clear } = loader;
export const send = createSender({ loader });

export const frame: { outlet?: HTMLElement } = {};
export const show = (page: () => Child) => {
  render(frame.outlet!, page);
};
