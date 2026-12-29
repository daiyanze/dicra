/** A day with a time, a quarter, a prefix, code: the keys, where the lists stand and what is copied, which only a browser has. */
import { expect, test } from "bun:test";
import {
  CodeBlock,
  DateTimeField,
  PeriodField,
  render,
  signal,
  TextField,
  type Child,
} from "../../src/index";
import base from "../../src/shapes/base.css" with { type: "text" };
import code from "../../src/shapes/code.css" with { type: "text" };
import date from "../../src/shapes/date.css" with { type: "text" };
import field from "../../src/shapes/field.css" with { type: "text" };
import input from "../../src/shapes/input.css" with { type: "text" };
import when from "../../src/shapes/when.css" with { type: "text" };
import soft from "../../src/themes/soft.css" with { type: "text" };
import { chrome } from "./shim";

const wait = (ms = 60) => new Promise((ok) => setTimeout(ok, ms));
async function make(draw: () => Child) {
  const style = document.createElement("style"),
    el = document.createElement("div");
  style.textContent = [
    base,
    code,
    date,
    field,
    input,
    when,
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
        code: k,
        windowsVirtualKeyCode: CODES[k],
        text: type === "keyDown" && k === "Enter" ? "\r" : undefined,
      });
    await wait(20);
  }
};
const click = async (el: Element) => {
  const r = el.getBoundingClientRect();
  for (const type of ["mousePressed", "mouseReleased"])
    await chrome("Input.dispatchMouseEvent", {
      type,
      x: r.left + r.width / 2,
      y: r.top + r.height / 2,
      button: "left",
      clickCount: 1,
    });
  await wait(20);
};
const at = () => document.activeElement!.textContent;

test("DateTimeField: a day, then the hour and the minute with the keys; the chosen hour is in sight; Escape closes it", async () => {
  const v = signal("2026-12-24T14:30");
  const { $, end } = await make(() => <DateTimeField label="At" value={v} step={900} />);
  try {
    const open = $(".inp button"),
      box = $(".moment");
    await click(open);
    const hours = $(".clock-list"),
      chosen = hours.querySelector("[aria-selected=true]")!.getBoundingClientRect(),
      seen = hours.getBoundingClientRect();
    expect(chosen.top >= seen.top && chosen.bottom <= seen.bottom).toBe(true);
    // the lists are as high as the month, not as all of their hours
    expect(box.offsetHeight < 420 && hours.scrollHeight > hours.clientHeight).toBe(true);
    await key("ArrowRight", "Enter");
    expect([v.value, box.hidden, at()]).toEqual(["2026-12-25T14:30", false, "25"]);
    await key("Tab", "ArrowDown", "ArrowRight", "ArrowDown");
    expect([v.value, at()]).toEqual(["2026-12-25T15:45", "45"]);
    // a press outside of the lists, on the day after
    await click($('[data-day="2027-01-01"]'));
    expect([v.value, $(".date-head b").textContent]).toEqual(["2027-01-01T15:45", "January 2027"]);
    await key("Escape");
    expect([box.hidden, document.activeElement === open]).toEqual([true, true]);
  } finally {
    end();
  }
});

test("PeriodField: a year is chosen with the keys, and the form refuses what is none", async () => {
  const v = signal("");
  const { $, end } = await make(() => <PeriodField by="year" label="Year" value={v} />);
  try {
    const f = $<HTMLInputElement>("input"),
      now = String(new Date().getFullYear());
    await click($(".inp button"));
    expect(at()).toBe(now);
    await key("ArrowDown", "Enter");
    expect([v.value, $(".date").hidden]).toEqual([String(Number(now) + 3), true]);
    f.focus();
    f.select();
    await chrome("Input.insertText", { text: "soon" });
    expect([v.value, f.validity.patternMismatch]).toEqual(["", true]);
  } finally {
    end();
  }
});

test("TextField: a press on what stands before it goes to the field, and a pasted address loses it", async () => {
  const v = signal("");
  const { $, end } = await make(() => <TextField label="Site" before="https://" value={v} />);
  try {
    await click($(".inp-side"));
    expect(document.activeElement === $("input")).toBe(true);
    await chrome("Input.insertText", { text: "https://moss.example" });
    expect([v.value, $<HTMLInputElement>("input").value]).toEqual(["moss.example", "moss.example"]);
  } finally {
    end();
  }
});

test("CodeBlock: what is selected is the code, with its lines and without their numbers; a wide line scrolls in the box", async () => {
  const text = `let a = "${"x".repeat(400)}";\n\n  let b;`;
  const { $, end } = await make(() => (
    <div style="width:300px">
      <CodeBlock lang="ts" code={text} numbers />
    </div>
  ));
  try {
    const range = document.createRange();
    range.selectNodeContents($("code"));
    getSelection()!.removeAllRanges();
    getSelection()!.addRange(range);
    expect(getSelection()!.toString()).toBe(text);
    const pre = $("pre");
    expect([pre.offsetWidth, pre.scrollWidth > 1000]).toEqual([300, true]);
    const lines = [...pre.querySelectorAll<HTMLElement>(".codebox-line")];
    expect(lines.map((l) => l.offsetHeight === lines[0].offsetHeight)).toEqual([true, true, true]);
  } finally {
    getSelection()!.removeAllRanges();
    end();
  }
});
