/** Dialogs, tips and the frame of an app: focus, the top layer and a narrow screen, which only a browser has. */
import { expect, test } from "bun:test";
import {
  ask,
  Button,
  Dialog,
  render,
  Shell,
  signal,
  Tip,
  toast,
  type Child,
} from "../../src/index";
import base from "../../src/shapes/base.css" with { type: "text" };
import button from "../../src/shapes/button.css" with { type: "text" };
import dialog from "../../src/shapes/dialog.css" with { type: "text" };
import shell from "../../src/shapes/shell.css" with { type: "text" };
import tip from "../../src/shapes/tip.css" with { type: "text" };
import toasts from "../../src/shapes/toast.css" with { type: "text" };
import soft from "../../src/themes/soft.css" with { type: "text" };
import { chrome } from "./shim";

const wait = (ms = 60) => new Promise((ok) => setTimeout(ok, ms));
async function make(draw: () => Child) {
  const style = document.createElement("style"),
    el = document.createElement("div");
  style.textContent = [
    base,
    button,
    dialog,
    shell,
    tip,
    toasts,
    soft,
    "*{animation:none!important}",
  ].join("\n");
  document.body.append(style, el);
  const stop = render(el, draw);
  await wait();
  return {
    el,
    $: (s: string) => el.querySelector<HTMLElement>(s)!,
    end: () => {
      stop();
      el.remove();
      style.remove();
    },
  };
}
const CODES: Record<string, number> = { Escape: 27, Tab: 9, Enter: 13 };
const key = async (k: string) => {
  for (const type of ["keyDown", "keyUp"])
    await chrome("Input.dispatchKeyEvent", {
      type,
      key: k,
      code: k,
      windowsVirtualKeyCode: CODES[k],
      text: k === "Enter" && type === "keyDown" ? "\r" : undefined,
    });
  await wait(20);
};
const mouse = (type: string, x: number, y: number) =>
  chrome("Input.dispatchMouseEvent", {
    type,
    x,
    y,
    button: type === "mouseMoved" ? "none" : "left",
    clickCount: type === "mouseMoved" ? 0 : 1,
  });
const click = async (x: number, y: number) => {
  await mouse("mousePressed", x, y);
  await mouse("mouseReleased", x, y);
  await wait(20);
};

test("a dialog takes the focus, keeps it, and gives it back on Escape", async () => {
  const open = signal(false),
    { $, end } = await make(() => (
      <>
        <button
          id="b"
          type="button"
          onClick={() => {
            open.value = true;
          }}
        >
          Open
        </button>
        <Dialog open={open} title="T" actions={<Button>Go</Button>}>
          {() => <input id="i" autofocus />}
        </Dialog>
      </>
    ));
  try {
    $("#b").focus();
    await key("Enter");
    expect([$("dialog").matches(":modal"), document.activeElement?.id]).toEqual([true, "i"]);
    $("#b").focus(); // the page behind takes none
    expect(document.activeElement?.id).toBe("i");
    await key("Escape");
    expect([
      open.value,
      $("dialog").matches("[open]"),
      document.activeElement?.id,
      !!$("#i"),
    ]).toEqual([false, false, "b", false]);
  } finally {
    end();
  }
});

test("a press outside closes it, one that began inside does not, and mayClose can refuse", async () => {
  const open = signal(true),
    may = signal(false),
    { $, end } = await make(() => (
      <Dialog open={open} title="T" mayClose={() => may.value}>
        {() => <p>words</p>}
      </Dialog>
    ));
  try {
    const r = $("dialog").getBoundingClientRect(),
      x = r.left + r.width / 2,
      y = r.top + r.height / 2;
    await click(5, 5);
    expect(open.value).toBe(true);
    may.value = true;
    await mouse("mousePressed", x, y);
    await mouse("mouseReleased", 5, 5);
    await wait(20);
    expect(open.value).toBe(true);
    await click(x, y);
    expect(open.value).toBe(true);
    await click(5, 5);
    expect(open.value).toBe(false);
  } finally {
    end();
  }
});

test("ask: yes is true, Escape is false, No has the focus when it is dangerous, nothing stays behind", async () => {
  const { end } = await make(() => <p />);
  try {
    const left = document.body.childElementCount,
      one = ask({ title: "Delete?", yes: "Delete", danger: true });
    await wait();
    expect(document.activeElement?.textContent).toBe("Cancel");
    [...document.querySelectorAll<HTMLElement>("dialog button")]
      .find((b) => b.textContent === "Delete")!
      .click();
    expect(await one).toBe(true);
    const two = ask({ title: "Go on?" });
    await wait();
    expect(document.activeElement?.textContent).toBe("OK");
    await key("Escape");
    expect([await two, document.body.childElementCount]).toEqual([false, left]);
  } finally {
    end();
  }
});

test("a toast shows over a dialog that is open", async () => {
  const { $, end } = await make(() => (
    <Dialog open={signal(true)} title="T" side="right">
      {() => "x"}
    </Dialog>
  ));
  try {
    toast("Saved");
    await wait(300);
    const t = document.getElementById("toasts")!,
      r = t.getBoundingClientRect(),
      d = $("dialog").getBoundingClientRect(); // the panel stands 12px off the edges (--dlg-gap)
    expect([
      t.matches(":popover-open"),
      Math.round(innerWidth - r.right),
      Math.round(innerHeight - r.bottom),
      r.left >= d.left,
      Math.round(d.height),
    ]).toEqual([true, 20, 20, true, innerHeight - 24]);
  } finally {
    end();
  }
});

test("a tip shows on the keyboard's focus and after a moment under the pointer, stays while it is read, goes on Escape", async () => {
  const { $, end } = await make(() => (
    <div style="padding:80px">
      <button id="a" type="button">
        First
      </button>
      <Tip text="Why">
        <button id="b" type="button">
          Second
        </button>
      </Tip>
    </div>
  ));
  try {
    $("#a").focus();
    await key("Tab");
    const box = $(".tip");
    expect([
      box.hidden,
      box.getBoundingClientRect().bottom <= $("#b").getBoundingClientRect().top,
    ]).toEqual([false, true]);
    await key("Escape");
    expect([box.hidden, document.activeElement?.id]).toEqual([true, "b"]);
    $("#a").focus();
    const r = $("#b").getBoundingClientRect();
    await mouse("mouseMoved", r.left + 5, r.top + 5);
    expect(box.hidden).toBe(true);
    await wait(400);
    expect(box.hidden).toBe(false);
    const t = box.getBoundingClientRect();
    await mouse("mouseMoved", t.left + 5, t.top + 5);
    await wait(200);
    expect(box.hidden).toBe(false);
    await mouse("mouseMoved", 1, 1);
    await wait(200);
    expect(box.hidden).toBe(true);
  } finally {
    end();
  }
});

test("the side of the frame is a column when there is room and a panel behind a button when there is not", async () => {
  const size = (width: number) =>
    chrome("Emulation.setDeviceMetricsOverride", {
      width,
      height: 600,
      deviceScaleFactor: 1,
      mobile: false,
    });
  await size(1000);
  const { $, end } = await make(() => (
    <Shell name="S" path={() => "/"} links={[{ href: "#x", label: "Here" }]} />
  ));
  try {
    const side = $(".shell-side"),
      menu = $(".shell-menu"),
      shown = (el: HTMLElement) => el.getClientRects().length > 0;
    expect([shown(side), shown(menu)]).toEqual([true, false]);
    await size(400);
    await wait(100);
    expect([shown(side), shown(menu)]).toEqual([false, true]);
    menu.focus();
    await key("Enter");
    expect([shown(side), side.getBoundingClientRect().left]).toEqual([true, 0]);
    await key("Escape");
    expect([shown(side), document.activeElement === menu]).toEqual([false, true]);
    menu.click();
    side.querySelector("a")!.click();
    expect(shown(side)).toBe(false);
    menu.click();
    await size(1000);
    await wait(100);
    expect([
      shown(side),
      side.hasAttribute("popover"),
      side.getBoundingClientRect().height,
    ]).toEqual([true, false, 600]);
  } finally {
    end();
    await chrome("Emulation.clearDeviceMetricsOverride", {});
  }
});

test("a pressed button has the focus in every browser, so Escape works and a dialog gives it back", async () => {
  const open = signal(false),
    { $, end } = await make(() => (
      <>
        <Button
          id="b"
          onClick={() => {
            open.value = true;
          }}
        >
          Open
        </Button>
        <Dialog open={open} title="T">
          {() => "x"}
        </Dialog>
      </>
    ));
  try {
    const r = $("#b").getBoundingClientRect();
    await click(r.left + r.width / 2, r.top + r.height / 2); // the corner of a round button is not the button
    expect([$("dialog").matches("[open]")]).toEqual([true]);
    await key("Escape");
    expect([$("dialog").matches("[open]"), document.activeElement?.id]).toEqual([false, "b"]);
  } finally {
    end();
  }
});
