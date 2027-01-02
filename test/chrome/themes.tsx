/** Themes as the browser works them out: a part of a page with its own, light and dark without a second rule, one component changed. */
import { expect, test } from "bun:test";
import base from "../../src/shapes/base.css" with { type: "text" };
import select from "../../src/shapes/select.css" with { type: "text" };
import soft from "../../src/themes/soft.css" with { type: "text" };
import quiet from "../../src/themes/quiet.css" with { type: "text" };

/** A theme somebody wrote: a few values for everything, and two for one component. */
const mine = `[data-ui="mine"] {
  --ui-field: light-dark(#ffd84d, #3a2f10);
  --ui-r-md: 0px;
  --sel-border: 2px solid light-dark(#1d1a10, #ffd84d);
  --sel-w: 240px;
}`;

const make = (html: string) => {
  const style = document.createElement("style"),
    box = document.createElement("div");
  style.textContent = [base, select, soft, quiet, mine].join("\n");
  box.innerHTML = html;
  document.body.append(style, box);
  const css = (id: string) => getComputedStyle(box.querySelector(`#${id}`)!);
  return {
    css,
    end: () => {
      style.remove();
      box.remove();
    },
  };
};
const sel = (id: string, style = "") =>
  `<div class="sel" style="${style}"><button id="${id}">x</button></div>`;

test("a theme on a part of the page, light and dark, and a theme inside another", () => {
  const { css, end } =
    make(`<div data-theme="light">${sel("a")}<div data-theme="dark">${sel("b")}</div>
    <div data-ui="mine">${sel("c")}<div data-theme="dark">${sel("d")}</div><div data-ui="quiet">${sel("e")}</div></div></div>`);
  try {
    expect(["a", "b", "c", "d", "e"].map((x) => css(x).backgroundColor)).toEqual([
      "rgb(239, 239, 241)",
      "rgb(51, 51, 56)",
      "rgb(255, 216, 77)",
      "rgb(58, 47, 16)",
      "rgb(240, 240, 240)",
    ]);
    // that theme's own width for a select ends where quiet begins
    expect(["a", "c", "e"].map((x) => css(x).minWidth)).toEqual(["200px", "240px", "200px"]);
    expect(css("d").borderTopColor).toBe("rgb(255, 216, 77)");
  } finally {
    end();
  }
});

test("one component changed by its own variable, all of them by the global one; density scales the heights", () => {
  const { css, end } = make(
    `${sel("a", "--sel-r:3px")}<div style="--ui-r-md:20px">${sel("b")}</div><div data-density="compact">${sel("c")}</div>`,
  );
  try {
    expect(["a", "b"].map((x) => css(x).borderTopLeftRadius)).toEqual(["3px", "20px"]);
    expect(Math.round(parseFloat(css("c").minHeight) * 10)).toBe(288); // Safari says 28.799999px
  } finally {
    end();
  }
});

test("a theme named on <html> wins over the default one, whichever file comes first", () => {
  const root = document.documentElement,
    was = root.dataset.ui,
    style = document.createElement("style");
  style.textContent = [mine, soft].join("\n");
  document.head.append(style);
  try {
    root.dataset.ui = "mine";
    expect(getComputedStyle(root).getPropertyValue("--ui-r-md").trim()).toBe("0px");
    // the default's values for one component are not under it: soft's round buttons are soft's alone
    expect(getComputedStyle(root).getPropertyValue("--btn-r").trim()).toBe("");
    delete root.dataset.ui;
    expect(getComputedStyle(root).getPropertyValue("--btn-r").trim()).toBe("99px");
  } finally {
    style.remove();
    if (was === undefined) delete root.dataset.ui;
    else root.dataset.ui = was;
  }
});
