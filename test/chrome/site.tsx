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

  const links = all<HTMLAnchorElement>(".shell-side nav a");
  expect(links.length > 14).toBe(true);
  for (const a of links) {
    a.click();
    await until(a.textContent!, () => a.getAttribute("aria-current") === "page" && doc().title.startsWith(`${a.textContent} · `) && all("main > *").length > 0);
  }
  await go("/button", "按钮");
  expect(all(".plate").length > 4 && all(".members tbody tr").length > 4 && all(".plate .code pre")[0].textContent!.includes("<Button")).toBe(true);
  // the palette was made before the app was drawn
  await go("/over", "对话框和提示");
  all("button").find((b) => b.textContent === "Go to…")!.click();
  // from a script of the frame: Safari works out "#/button" from the page whose script pressed, which would be this one
  (frame.contentWindow as unknown as { setTimeout: (code: string) => void }).setTimeout(`document.querySelector(".pal-item").click()`);
  await until("the palette leads to a page", () => h1() === "按钮");
  await go("/api/createTable", "createTable");
  await go("/api/nothing", "没有这一页");

  // the newest version: what is not released, or the release itself when nothing changed since
  await go("/changes", "更改");
  all("main tbody a")[0].click();
  await until("the newest version", () => /更改$/.test(h1() ?? "") && h1() !== "更改");
  await until("the two versions compared", () => all(".compared").length);
  expect(all("main [role=alert]").length).toBe(0);

  // the site's own search, by a name that is not on its label
  frame.contentWindow!.document.dispatchEvent(new KeyboardEvent("keydown", { key: "k", ctrlKey: true, bubbles: true }));
  const field = doc().querySelector<HTMLInputElement>(".pal input")!;
  field.value = "multi";
  field.dispatchEvent(new Event("input", { bubbles: true }));
  expect(all(".pal-item .pal-name")[0].textContent).toBe("筛选");
  expect(errors).toEqual([]);
  frame.remove();
});
