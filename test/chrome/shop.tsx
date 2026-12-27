/** The sample app, walked through as a person would, in a frame that test/chrome.ts serves: every page, and every theme over the same page. */
import { expect, test } from "bun:test";

test("examples/shop: filter, refund, open, ship, back, another span, save, another theme", async () => {
  const frame = document.createElement("iframe");
  frame.style.cssText = "width:1240px;height:900px";
  frame.src = "/orders?app=shop&n=3000";
  document.body.replaceChildren(frame);
  const doc = () => frame.contentDocument!,
    $ = <E extends HTMLElement = HTMLElement>(s: string) => doc().querySelector<E>(s)!;
  /** Waits until it is so: the app answers in its own time. */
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
  const press = (text: string) =>
    [...doc().querySelectorAll("button")]
      .filter((b) => b.textContent!.trim() === text)
      .at(-1)!
      .click();
  const type = (f: HTMLInputElement, v: string) => {
    f.value = v;
    f.dispatchEvent(
      new (frame.contentWindow as unknown as typeof globalThis).Event("input", { bubbles: true }),
    );
  };
  const row = () => $(".tbl-box>table>tbody>tr"),
    count = () => $(".tbl-bar [role=status]").textContent!;

  await until("the list", () => count().endsWith("of 3,000"));
  type(
    [...doc().querySelectorAll("label")].find((l) => l.textContent === "Filter Customer")!
      .control as HTMLInputElement,
    "ada",
  );
  await until(
    "the filter",
    () =>
      !count().endsWith("of 3,000") &&
      frame.contentWindow!.location.search.includes("f.customer=ada"),
  );
  expect(
    [...doc().querySelectorAll(".tbl-box>table>tbody>tr")].every((r) =>
      r.textContent!.includes("Ada"),
    ),
  ).toBe(true);

  row().querySelector("input")!.click();
  press("Refund");
  await until("the question", () => $("dialog[open]"));
  expect(doc().activeElement!.textContent).toBe("Cancel");
  press("Refund");
  await until("refunded", () => row().textContent!.includes("Refunded"));

  row().querySelector("a")!.click();
  await until("the order", () => $("h1").textContent!.startsWith("Order "));
  press("Mark as shipped");
  await until("shipped", () => $(".facts .badge").textContent === "Shipped");
  frame.contentWindow!.history.back();
  await until(
    "the list as it was",
    () =>
      row().textContent!.includes("Shipped") &&
      frame.contentWindow!.location.search.includes("f.customer=ada"),
  );

  $('a[href="/"]').click();
  await until("the charts", () => doc().querySelectorAll(".cht-plot").length === 3);
  const revenue = $(".stat-value").textContent;
  $(".fld-btn").click();
  press("Last 7 days");
  await until("the numbers of the week", () => $(".stat-value").textContent !== revenue);

  // the same elements in another theme: nothing is drawn again, only the variables differ
  const card = $(".stat"),
    look = () =>
      frame.contentWindow!.getComputedStyle(card).fontFamily +
      frame.contentWindow!.getComputedStyle(card).backgroundColor,
    was = look();
  press("Look");
  await until("another look", () => look() !== was);
  expect($(".stat") === card).toBe(true);

  $('a[href="/settings"]').click();
  await until("the form", () => $("[name=name]"));
  type($<HTMLInputElement>("[name=name]"), "Taken");
  $("[type=submit]").click();
  await until(
    "the refusal",
    () => $("form [role=alert]").textContent === "Another shop has that name.",
  );
  type($<HTMLInputElement>("[name=name]"), "New shop");
  $("[type=submit]").click();
  await until("saved", () => doc().getElementById("toasts")!.textContent!.includes("Saved"));
  frame.remove();
});
