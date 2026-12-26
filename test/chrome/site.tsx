/** The documentation as it is built, in a frame that test/pages.ts serves: its pages draw, and two versions are compared by what they look like. */
import { expect, test } from "bun:test";

test("the documentation: components, exports, and a version next to the one before", async () => {
  const frame = document.createElement("iframe");
  frame.style.cssText = "width:1240px;height:900px";
  frame.src = "/site/index.html";
  document.body.replaceChildren(frame);
  const doc = () => frame.contentDocument!, all = <E extends HTMLElement = HTMLElement>(s: string) => [...doc().querySelectorAll<E>(s)], h1 = () => doc().querySelector("h1")?.textContent;
  const until = async (what: string, ok: () => unknown) => {
    for (let i = 0; i < 500; i++) { try { if (ok()) return; } catch { /* not drawn yet */ } await new Promise((r) => setTimeout(r, 20)); }
    throw new Error(`waited 10 seconds: ${what}`);
  };
  const go = async (to: string, title: string) => { frame.contentWindow!.location.hash = `#${to}`; await until(to, () => h1() === title); };
  await until("the first page", () => h1() === "做数据类网站的前端框架");
  const errors: string[] = [];
  frame.contentWindow!.addEventListener("error", (e) => errors.push(e.message));

  // each part of the page taken apart is a live one
  all(".d-tag button")[1].click();
  await until("a part that is picked", () => all(".d-piece")[1].dataset.on === "true");
  for (const [at, title] of [["table", "数据表格"], ["changes", ""], ["api", "全部接口"], ["themes", "主题"], ["rules", "写法规则"]]) {
    all<HTMLAnchorElement>(".d-top nav a").find((a) => a.getAttribute("href")!.endsWith(`/${at}`))!.click();
    await until(at, () => all(".d-top nav a[aria-current]").length === 1 && all(".d-top nav a[aria-current]")[0].getAttribute("href")!.endsWith(`/${at}`) && (title ? h1() === title : /核对|不用改/.test(h1() ?? "")));
  }
  await go("/button", "按钮");
  const side = () => all<HTMLAnchorElement>(".d-side > ul > li > a"), names = side().map((a) => a.querySelector("span")!.textContent!);
  expect(names.length > 9).toBe(true);
  for (const [i, name] of names.entries()) {
    side()[i].click();
    await until(name, () => h1() === name && side()[i].getAttribute("aria-current") === "page" && doc().title.startsWith(`${name} · `));
    // where there is something to try it is drawn, and its code is under it
    if (all("#try").length) expect(all("#try .specimen > *").length > 0 && all("#try .code pre")[0].textContent!.length > 5).toBe(true);
  }
  // a setting changes what is drawn and its code
  await go("/table", "数据表格");
  all("#try button").find((b) => b.textContent === "没有")!.click();
  await until("no rows", () => /No orders yet/.test(doc().querySelector("#try .specimen")!.textContent!) && /localSource\(\[\]/.test(doc().querySelector("#try .code")!.textContent!));
  all("button").find((b) => b.textContent === "看 Markdown")!.click();
  await until("the page as Markdown", () => doc().querySelector(".d-ai pre")!.textContent!.startsWith("# 数据表格: DataTable"));
  await go("/button", "按钮");
  expect(all(".plate").length > 4 && all(".members tbody tr").length > 4 && all("#try .code pre")[0].textContent!.includes("<Button")).toBe(true);
  // the palette was made before the app was drawn
  await go("/over", "对话框和提示");
  all("#try .d-panel button").at(-1)!.click();
  await until("the last state", () => all("button").some((b) => b.textContent === "Go to…"));
  all("button").find((b) => b.textContent === "Go to…")!.click();
  // from a script of the frame: Safari works out "#/button" from the page whose script pressed, which would be this one
  (frame.contentWindow as unknown as { setTimeout: (code: string) => void }).setTimeout(`document.querySelector(".pal-item").click()`);
  await until("the palette leads to a page", () => h1() === "按钮");
  await go("/api/createTable", "createTable");
  await go("/api/nothing", "没有这一页");

  // the newest version: what is not released, or the release itself when nothing changed since
  frame.contentWindow!.location.hash = "#/changes";
  await until("the newest version", () => /核对|不用改/.test(h1() ?? ""));
  await until("the two versions compared", () => /看起来/.test(doc().querySelector(".d-state")?.textContent ?? ""));
  // what is ticked is counted, and is still ticked when the page is opened again
  const box = () => doc().querySelector<HTMLInputElement>(".d-item input[type=checkbox]"), count = () => doc().querySelector("[role=progressbar]")!.getAttribute("aria-valuenow");
  if (box()) {
    const before = Number(count());
    box()!.click();
    await until("one more", () => Number(count()) === before + 1);
    await go("/button", "按钮");
    frame.contentWindow!.location.hash = "#/changes";
    await until("kept", () => box()?.checked && Number(count()) === before + 1);
    box()!.click();
  }

  // the site's own search, by a name that is not on its label
  frame.contentWindow!.document.dispatchEvent(new KeyboardEvent("keydown", { key: "k", ctrlKey: true, bubbles: true }));
  const field = doc().querySelector<HTMLInputElement>(".pal input")!;
  expect(doc().querySelector<HTMLElement>(".pal")!.dataset.ui).toBe("docs");
  field.value = "multi";
  field.dispatchEvent(new Event("input", { bubbles: true }));
  expect(all(".pal-item .pal-name")[0].textContent).toBe("筛选");
  expect(errors).toEqual([]);
  frame.remove();
});
