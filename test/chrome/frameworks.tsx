/** examples/frameworks: the same walk through the same page in React, Preact, Vue and Svelte, each in a frame that test/chrome.ts serves. */
import { expect, test } from "bun:test";

for (const name of [
  "react",
  "preact",
  "vue",
  "svelte",
  "react-server",
  "preact-server",
  "vue-server",
  "svelte-server",
])
  test(`dicranum in ${name}: filters both ways, rows, chart, cells of its own, errors, taken away and back`, async () => {
    const frame = document.createElement("iframe");
    frame.style.cssText = "width:1100px;height:900px";
    frame.src = `/?app=${name}`;
    document.body.replaceChildren(frame);
    const doc = () => frame.contentDocument!,
      $ = <E extends HTMLElement = HTMLElement>(s: string) => doc().querySelector<E>(s)!,
      $$ = (s: string) => [...doc().querySelectorAll<HTMLElement>(s)];
    const until = async (what: string, ok: () => unknown) => {
      for (let i = 0; i < 150; i++) {
        try {
          if (ok()) return;
        } catch {
          /* not drawn yet */
        }
        await new Promise((r) => setTimeout(r, 20));
      }
      throw new Error(
        `waited 3 seconds: ${what}. The page says: ${$("#app")?.textContent?.slice(0, 200)}`,
      );
    };
    const press = (text: string) =>
      $$("button")
        .find((b) => b.textContent!.trim() === text)!
        .click();
    const said = () => $("#said").textContent!,
      rows = () => $$(".tbl-box>table>tbody>tr"),
      cell = (row: number) => rows()[row].querySelector<HTMLElement>("[data-mood]")!;
    const field = (label: string) =>
      $$("label").find((l) => l.textContent === label) as HTMLLabelElement;
    const line = () =>
      $$(".cht-plot path")
        .map((p) => p.getAttribute("d"))
        .join();

    await until(
      "the table with the framework's cells",
      () => rows().length === 8 && cell(7).textContent,
    );
    expect(said()).toBe("300 orders, 0 picked, 0 pressed");
    // a server's HTML was taken over: its elements are the same ones (test/pages.ts marked them), and nobody complained
    if (name.endsWith("-server")) {
      expect($$(".tbl, .cht, .fld, .tbl-box tbody tr").every((x) => "kept" in x)).toBe(true);
      expect((frame.contentWindow as unknown as { said: string[] }).said).toEqual([]);
    }
    // the cells are in the framework's own tree: they have its context, and follow it
    expect(cell(0).dataset.mood).toBe("calm");
    press("Mood");
    await until("the context in the cells", () => cell(0).dataset.mood === "glad");
    cell(0).click();
    await until(
      "the cell's own state, and its event",
      () => cell(0).textContent!.endsWith("×1") && said().includes("1 pressed"),
    );
    cell(1).click();
    await until("a handler sees the newest state", () => said().includes("2 pressed"));

    // from dicranum to the framework
    const input = field("Customer").control as HTMLInputElement,
      before = line(),
      table = $(".tbl-box>table");
    input.value = "ada";
    input.dispatchEvent(
      new (frame.contentWindow as unknown as typeof globalThis).Event("input", { bubbles: true }),
    );
    await until(
      "the filter",
      () => !said().startsWith("300") && rows().every((r) => r.textContent!.includes("Ada")),
    );
    await until("the chart", () => line() !== before);
    $$(".fld-btn")[0].click();
    await until("the choices", () => $$("[role=option]").length);
    $$("[role=option]")
      .find((o) => o.textContent === "Paid")!
      .click();
    await until(
      "both filters",
      () => rows().length && rows().every((r) => r.textContent!.includes("paid")),
    );
    // and back
    press("Clear");
    await until(
      "no filter",
      () =>
        said().startsWith("300") && input.value === "" && $$(".fld-btn")[0].textContent === "All",
    );
    expect($(".tbl-box>table") === table).toBe(true);

    const kept = cell(0);
    kept.click();
    await until("a pressed cell", () => cell(0).textContent!.endsWith("×1"));
    kept.focus();
    press("Change");
    await until("a changed row", () => rows()[0].textContent!.includes("Changed"));
    // what the framework drew in the row stays, with its state and the focus
    await new Promise((r) => setTimeout(r, 50));
    expect(doc().activeElement === kept).toBe(true);
    expect(cell(0) === kept && kept.textContent!.endsWith("×1")).toBe(true);
    // a row that opens: what is in it is the framework's, keeps what is typed when the row changes, and goes when another opens
    const opener = (row: number) =>
        rows()
          .filter((r) => !r.matches(".tbl-detail"))
          [row].querySelector<HTMLButtonElement>(".tbl-more button")!,
      notes = () => $$(".tbl-detail .note");
    expect(opener(0).getAttribute("aria-label")).toBe("Note of order 1");
    opener(0).click();
    await until(
      "what is under the row, with the context",
      () =>
        notes().length === 1 &&
        notes()[0].textContent!.startsWith("Changed: ") &&
        notes()[0].textContent!.includes("glad"),
    );
    const reply = notes()[0].querySelector("input")!;
    reply.value = "soon";
    press("Change");
    await new Promise((r) => setTimeout(r, 50));
    expect(
      notes()[0].querySelector("input") === reply && reply.isConnected && reply.value === "soon",
    ).toBe(true);
    opener(1).click();
    await until(
      "the other row, and only that one",
      () => notes().length === 1 && !notes()[0].textContent!.startsWith("Changed"),
    );
    opener(1).click();
    await until("none open", () => !notes().length && !$$(".tbl-detail").length);
    press("Add");
    await until(
      "a new row",
      () =>
        said().startsWith("301") &&
        rows()[0].textContent!.includes("New customer") &&
        cell(0).textContent === "open",
    );
    rows()[1].querySelector("input")!.click();
    await until("a picked row", () => said().includes("1 picked"));

    // another page is written into the rows that are there; what the framework keeps in a cell, and what is open, is not the new row's
    const number = () => rows()[0].querySelector("th")!.textContent,
      customer = (row: number) => rows()[row].querySelector("th[scope=row] + td")!.textContent,
      trs = rows(),
      top = number(),
      was = cell(1).textContent;
    cell(1).click();
    opener(1).click();
    await until(
      "a state in a cell and a row that is open",
      () => cell(1).textContent !== was && notes().length === 1,
    );
    press("Next");
    await until("the next page", () => number() !== top && !notes().length && cell(7).textContent);
    expect(trs.filter((r) => r.isConnected).length).toBe(8);
    expect(rows().map((_, i) => cell(i).textContent!.includes("×"))).toEqual(
      Array.from({ length: 8 }, () => false),
    );
    opener(1).click();
    await until(
      "what is under a row of this page",
      () =>
        notes().length === 1 &&
        opener(1).getAttribute("aria-expanded") === "true" &&
        notes()[0].textContent!.startsWith(`${customer(1)}:`),
    );
    opener(1).click();
    press("Previous");
    await until("the first page again", () => number() === top && cell(1).textContent);
    expect(cell(1).textContent!.includes("×")).toBe(false);

    press("Break");
    await until(
      "the error in the framework's boundary",
      () => $("#broken").textContent === "It broke.",
    );
    press("Toggle");
    await until(
      "all of it gone",
      () => !$$(".tbl-box, .cht-plot, .fld").length && !$$("[data-mood]").length,
    );
    press("Toggle");
    await until(
      "and back",
      () => rows().length === 8 && cell(7).textContent && $$(".cht-plot").length === 1,
    );
  });
