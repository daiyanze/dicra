/** The list of extensions made after a page in use, walked through in a frame that test/chrome.ts serves. */
import { expect, test } from "bun:test";

test("examples/extensions: pick across the lists, keep the filter in another window, compare, come back to a row", async () => {
  const frame = document.createElement("iframe");
  frame.style.cssText = "width:1240px;height:900px";
  frame.src = "/items?app=extensions&n=3000";
  document.body.replaceChildren(frame);
  const doc = () => frame.contentDocument!,
    $ = <E extends HTMLElement = HTMLElement>(s: string) => doc().querySelector<E>(s)!,
    at = () => frame.contentWindow!.location;
  const until = async (what: string, ok: () => unknown) => {
    for (let i = 0; i < 250; i++) {
      try {
        if (ok()) return;
      } catch {
        /* not drawn yet */
      }
      await new Promise((r) => setTimeout(r, 20));
    }
    throw new Error(`waited 5 seconds: ${what}`);
  };
  const link = (text: string) =>
    [...doc().querySelectorAll<HTMLAnchorElement>(".tabs a")].find((a) => a.textContent === text)!;
  const rows = () => [
      ...doc().querySelectorAll(".tbl-box>table>tbody:not(.tbl-banner)>tr:not(.tbl-wait)"),
    ],
    says = () => $(".head p").textContent!;

  await until("the list", () => says() === "3,000 in all" && $(".tbl-banner a"));
  expect(doc().title).toBe("Extensions");
  const names = rows()
    .slice(0, 2)
    .map((r) => r.querySelector("a")!.textContent);
  rows()[0].querySelector("input")!.click();
  link("New listings").click();
  await until(
    "the other list, with the picked one",
    () =>
      link("New listings").getAttribute("aria-current") &&
      rows().length &&
      $(".chip").textContent!.startsWith(names[0]!),
  );
  expect([at().search, doc().title]).toEqual(["?b=new", "Extensions, new listings · Extensions"]);

  const field = $<HTMLInputElement>("thead input[type=search]");
  field.value = "ta";
  field.dispatchEvent(
    new (frame.contentWindow as unknown as typeof globalThis).Event("input", { bubbles: true }),
  );
  await until("the filter", () => says().endsWith(" match"));
  link("90 days").click();
  await until(
    "the filter in another window",
    () =>
      link("90 days").getAttribute("aria-current") &&
      at().search === "?b=new&d=90&f.name=ta" &&
      says().endsWith(" match"),
  );

  link("All").click();
  await until(
    "all again",
    () =>
      link("All").getAttribute("aria-current") && says() === "3,000 in all" && rows().length === 25,
  );
  rows()[1].querySelector("input")!.click();
  [...doc().querySelectorAll("button")].find((b) => b.textContent === "Compare 2")!.click();
  await until("both side by side", () => doc().querySelectorAll(".card h2").length === 2);
  expect([...doc().querySelectorAll(".card h2")].map((x) => x.textContent)).toEqual(names);

  // from a page further on to one of its rows, and by its rank back into the list
  $('a[href="/items"]').click();
  await until("the list", () => rows().length === 25);
  for (let i = 0; i < 2; i++) {
    const first = rows()[0].textContent;
    [...doc().querySelectorAll("button")].find((b) => b.textContent === "Next")!.click();
    await until(
      "the next page",
      () => rows()[0].textContent !== first && !$(".tbl[data-status=refreshing]"),
    );
  }
  const row = rows()[20].querySelector("a")!,
    name = row.textContent;
  row.click();
  await until("the extension", () => $("h1").textContent === name);
  expect(says()).toBe("#71 by users");
  $(".head p a").click();
  await until("its row", () => $("tr[aria-current] a").textContent === name);
  expect(at().search).toContain("page=3");
  await until("in view", () => {
    const r = $("tr[aria-current]").getBoundingClientRect(),
      box = $(".tbl-box").getBoundingClientRect();
    return r.top > box.top && r.bottom < Math.min(box.bottom, 900);
  });
  frame.remove();
});
