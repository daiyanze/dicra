/** The documentation as it is built, in a frame that test/pages.ts serves: its pages draw, and two versions are compared by what they look like. */
import { expect, test } from "bun:test";

test("the documentation: components, exports, and a version next to the one before", async () => {
  const frame = document.createElement("iframe");
  frame.style.cssText = "width:1240px;height:900px";
  frame.src = "/site/zh/index.html";
  document.body.replaceChildren(frame);
  const doc = () => frame.contentDocument!,
    all = <E extends HTMLElement = HTMLElement>(s: string) => [...doc().querySelectorAll<E>(s)],
    h1 = () => doc().querySelector("h1")?.textContent;
  const until = async (what: string, ok: () => unknown, seconds = 10) => {
    for (const end = Date.now() + seconds * 1000; Date.now() < end; ) {
      try {
        if (ok()) return;
      } catch {
        /* not drawn yet */
      }
      await new Promise((r) => setTimeout(r, 20));
    }
    throw new Error(`waited ${seconds} seconds: ${what}`);
  };
  const go = async (to: string, title: string) => {
    frame.contentWindow!.location.hash = `#${to}`;
    await until(to, () => h1() === title);
  };
  await until("the first page", () => h1() === "网页和 App 里的页面，一套组件加一个框架。");
  const errors: string[] = [];
  frame.contentWindow!.addEventListener("error", (e) => errors.push(e.message));

  // the page of orders counts what a change touched: a tick two elements, another state more, and nothing before somebody did something
  const says = () => doc().querySelector(".hero .touched-note p")!.textContent!,
    touched = () => Number(/动了 (\d+)/.exec(says())?.[1] ?? 0);
  await until("the orders", () => all(".hero tbody input").length === 5);
  expect(touched()).toBe(0);
  all(".hero tbody input")[1].click();
  await until("a row that is picked", () => touched() > 0);
  expect(touched() < 6).toBe(true);
  all(".hero .app-top button")
    .find((b) => b.textContent === "待付款")!
    .click();
  await until(
    "another state",
    () => touched() > 20 && all(".hero tbody .badge").every((b) => b.textContent === "待付款"),
  );
  // one kind of tile
  all(".seg button")
    .find((b) => b.textContent === "填")!
    .click();
  await until("the tiles to type in", () => all(".tile:not([hidden])").length === 3);
  for (const [at, title] of [
    ["framework", "框架组件底下的那一层"],
    ["table", "数据表格"],
    ["changes", ""],
    ["themes", "主题"],
  ]) {
    all<HTMLAnchorElement>(".d-top nav a")
      .find((a) => a.getAttribute("href")!.endsWith(`/${at}`))!
      .click();
    await until(
      at,
      () =>
        all(".d-top nav a[aria-current]").length === 1 &&
        all(".d-top nav a[aria-current]")[0].getAttribute("href")!.endsWith(`/${at}`) &&
        (title ? h1() === title : /核对|不用改/.test(h1() ?? "")),
    );
  }
  // on a phone the bar is one line, and the places are in its menu
  frame.style.width = "320px";
  const top = () => all(".d-top")[0],
    panel = () => all(".d-menu + .pop")[0];
  await until("the bar of a phone", () => all(".d-menu")[0].getClientRects().length === 1);
  expect(top().offsetHeight <= 56).toBe(true);
  expect(top().scrollWidth <= top().clientWidth).toBe(true);
  expect(all(".d-top .d-lang")[0].getClientRects().length).toBe(1);
  all(".d-menu")[0].click();
  await until("the menu", () => !panel().hidden && all(".d-top .pop nav a").length === 6);
  all(".d-top .pop nav a")[0].click();
  await until("the page chosen in the menu", () => h1() === "框架组件底下的那一层");
  expect(panel().hidden).toBe(true);
  frame.style.width = "1240px";
  // text in a field stays when the rows change places
  await go("/framework", "框架组件底下的那一层");
  const notes = () => all<HTMLInputElement>(".keyed input");
  notes()[0].value = "mine";
  all(".keyed button")[0].click();
  await until(
    "the rows the other way round",
    () =>
      notes()
        .map((i) => i.value)
        .join() === ",,mine",
  );
  await go("/button", "按钮");
  const side = () => all<HTMLAnchorElement>(".d-side ul a"),
    names = side().map((a) => a.querySelector("span")!.textContent!);
  expect(names.length > 13).toBe(true);
  for (const [i, name] of names.entries()) {
    side()[i].click();
    await until(
      name,
      () =>
        (h1() === name || name === "怎么工作" || name === "全部接口") &&
        (name === "全部接口" || side()[i].getAttribute("aria-current") === "page") &&
        doc().title.startsWith(`${name === "怎么工作" ? "框架" : name} · `),
    );
    if (name === "全部接口") await go("/button", "按钮"); // a wide table, without the list
    // where there is something to try it is drawn, and its code is under it
    if (all("#try").length)
      expect(
        all("#try .specimen > *").length > 0 && all("#try .code pre")[0].textContent!.length > 5,
      ).toBe(true);
  }
  // the list at the left stays where it is, down to the foot of the page
  await go("/badge", "状态标签");
  const list = () => doc().querySelector(".d-side")!.getBoundingClientRect(),
    placed = list().top;
  frame.contentWindow!.scrollTo(0, 1e6);
  await until("the foot", () => frame.contentWindow!.scrollY > 100);
  expect(list().top).toBe(placed);
  expect(list().right < doc().querySelector(".d-foot-in")!.getBoundingClientRect().left).toBe(true);
  // a setting changes what is drawn and its code
  await go("/table", "数据表格");
  all("#try button")
    .find((b) => b.textContent === "没有")!
    .click();
  await until(
    "no rows",
    () =>
      /No orders yet/.test(doc().querySelector("#try .specimen")!.textContent!) &&
      /localSource\(\[\]/.test(doc().querySelector("#try .code")!.textContent!),
  );
  all("button")
    .find((b) => b.textContent === "看 Markdown")!
    .click();
  await until("the page as Markdown", () =>
    doc().querySelector(".d-ai pre")!.textContent!.startsWith("# 数据表格: DataTable"),
  );
  // the framework one writes in is chosen once, for every page
  const use = () => all(".use .code pre").at(-1)!.textContent!;
  expect(use().includes(`from "dicranum/react"`)).toBe(true);
  all(".use .seg button")
    .find((b) => b.textContent === "Vue")!
    .click();
  await until("the sample in Vue", () => use().includes("<template #detail="));
  await go("/frameworks", "用在 React、Vue 里");
  expect(
    all(".use .code pre").some((p) => p.textContent!.includes("<BarChart")) &&
      all(".use .code pre")
        .slice(1)
        .every((p) => p.textContent!.includes(`from "dicranum/vue"`)),
  ).toBe(true);
  await go("/button", "按钮");
  expect(
    all(".plate").length > 4 &&
      all(".members tbody tr").length > 4 &&
      all("#try .code pre")[0].textContent!.includes("<Button"),
  ).toBe(true);
  // the palette was made before the app was drawn
  await go("/palette", "命令面板");
  all("button")
    .find((b) => b.textContent === "Go to…")!
    .click();
  // from a script of the frame: Safari works out "#/button" from the page whose script pressed, which would be this one
  (frame.contentWindow as unknown as { setTimeout: (code: string) => void }).setTimeout(
    `document.querySelector(".pal-item").click()`,
  );
  await until("the palette leads to a page", () => h1() === "按钮");
  // an address of before, when several components shared a page
  await go("/over", "对话框");
  expect(frame.contentWindow!.location.hash).toBe("#/dialog");
  await go("/api/createTable", "createTable");
  await go("/api/nothing", "没有这一页");

  // the newest version: what is not released, or the release itself when nothing changed since
  frame.contentWindow!.location.hash = "#/changes";
  await until("the newest version", () => /核对|不用改/.test(h1() ?? ""));
  // the page gives it 20 seconds (Scan in site/changes.tsx), and compares again each time it is opened
  const compared = () =>
    until(
      "the two versions compared",
      () => /看起来/.test(doc().querySelector(".d-state")?.textContent ?? ""),
      25,
    );
  await compared();
  // what is ticked is counted, and is still ticked when the page is opened again
  const box = () => doc().querySelector<HTMLInputElement>(".d-item input[type=checkbox]"),
    count = () => doc().querySelector("[role=progressbar]")!.getAttribute("aria-valuenow");
  if (box()) {
    const before = Number(count());
    box()!.click();
    await until("one more", () => Number(count()) === before + 1);
    await go("/button", "按钮");
    frame.contentWindow!.location.hash = "#/changes";
    await until("the newest version again", () => /核对|不用改/.test(h1() ?? ""));
    await compared();
    await until("kept", () => box()?.checked && Number(count()) === before + 1);
    box()!.click();
  }

  // the site's own search, by a name that is not on its label
  frame.contentWindow!.document.dispatchEvent(
    new KeyboardEvent("keydown", { key: "k", ctrlKey: true, bubbles: true }),
  );
  const field = doc().querySelector<HTMLInputElement>(".pal input")!;
  expect(doc().querySelector<HTMLElement>(".pal")!.dataset.ui).toBe("docs");
  field.value = "multi";
  field.dispatchEvent(new Event("input", { bubbles: true }));
  expect(all(".pal-item .pal-name")[0].textContent).toBe("多选");
  expect(errors).toEqual([]);

  // the same page in the other language, and an address of before the two leads to the one chosen last
  await go("/dialog", "对话框");
  const langs = () => all<HTMLAnchorElement>(".d-top .d-langs a");
  all(".d-top .d-lang")[0].click();
  await until("the languages", () => langs().length === 2);
  expect(langs().map((a) => [a.lang, a.textContent, a.getAttribute("aria-current")])).toEqual([
    ["zh-CN", "中文", "true"],
    ["en", "English", null],
  ]);
  langs()[1].click();
  await until("the page in English", () => h1() === "Dialog");
  expect(frame.contentWindow!.location.pathname + frame.contentWindow!.location.hash).toBe(
    "/site/en/#/dialog",
  );
  expect(doc().documentElement.lang).toBe("en");
  expect(/\p{Script=Han}/u.test(doc().querySelector("main")!.textContent!)).toBe(false);
  frame.src = "/site/index.html#/table";
  await until("the language chosen last", () => h1() === "Data table");
  // the English names are the longer ones: nothing in the bar stands out of it, at any width
  for (const width of [1240, 1110, 1090, 970, 950, 870, 850, 320]) {
    frame.style.width = `${width}px`;
    const end = Math.max(
      ...[...top().children]
        .filter((el) => el.getClientRects().length)
        .map((el) => el.getBoundingClientRect().right),
    );
    expect(`${width}: ${end <= top().getBoundingClientRect().right}`).toBe(`${width}: true`);
  }
  expect(frame.contentWindow!.location.pathname).toBe("/site/en/");
  localStorage.removeItem("lang");
  frame.remove();
});
