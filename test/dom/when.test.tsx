/** DateTimeField, PeriodField, TextField with sides, CodeBlock. In happy-dom by bun test, in Chrome by test/chrome.ts. */
import { afterAll, expect, test } from "bun:test";
import { GlobalRegistrator } from "@happy-dom/global-registrator";

GlobalRegistrator.register({ url: "http://localhost/" });
const {
  action,
  CodeBlock,
  DateTimeField,
  Field,
  Form,
  hydrate,
  PeriodField,
  readForm,
  render,
  signal,
  TextField,
} = await import("../../src/index");
const { renderToString } = await import("../../src/server");
type Child = import("../../src/index").Child;
afterAll(async () => {
  await GlobalRegistrator.unregister();
});

const tick = (ms = 5) => new Promise((ok) => setTimeout(ok, ms));
async function draw(what: () => Child) {
  const el = document.createElement("div");
  document.body.replaceChildren(el);
  const stop = render(el, what);
  await tick();
  return {
    el,
    stop,
    $: <E extends HTMLElement = HTMLElement>(s: string) => el.querySelector<E>(s)!,
    all: <E extends HTMLElement = HTMLElement>(s: string) => [...el.querySelectorAll<E>(s)],
  };
}
const type = (el: HTMLInputElement, text: string) => {
  el.value = text;
  for (const t of ["input", "change"]) el.dispatchEvent(new Event(t, { bubbles: true }));
};
const press = (el: Element, key: string) =>
  el.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));

test("DateTimeField: a day keeps the time, an hour keeps the minutes, min and max hold, and it stays open until it is done", async () => {
  const at = signal("2026-12-24T14:30");
  const { $, all, stop } = await draw(() => (
    <DateTimeField label="At" value={at} min="2026-12-05T09:15" max="2026-12-28T18:00" step={900} />
  ));
  const open = $(".inp button"),
    day = (d: string) => $(`[data-day="${d}"]`).click(),
    list = (n: number) => all(".clock-list")[n],
    pick = (n: number, v: number) => list(n).querySelector<HTMLElement>(`[data-n="${v}"]`)!.click(),
    chosen = () => all(".clock-list [aria-selected=true]").map((b) => b.textContent);
  expect(all(".clock").length).toBe(0);
  open.click();
  expect(chosen()).toEqual(["14", "30"]);
  expect([...list(1).children].map((b) => b.textContent)).toEqual(["00", "15", "30", "45"]);
  day("2026-12-25");
  expect([at.value, $(".moment").hidden]).toEqual(["2026-12-25T14:30", false]);
  pick(0, 8);
  pick(1, 45);
  expect(at.value).toBe("2026-12-25T08:45");
  // the first day begins at 9:15
  day("2026-12-05");
  expect(at.value).toBe("2026-12-05T09:15");
  pick(0, 8);
  expect(at.value).toBe("2026-12-05T09:15");
  expect(list(1).querySelector("[data-n='0']")!.getAttribute("aria-disabled")).toBe("true");
  pick(0, 23);
  day("2026-12-28");
  expect(at.value).toBe("2026-12-28T18:00");
  press(list(0).querySelector("[aria-selected=true]")!, "ArrowUp");
  expect(at.value).toBe("2026-12-28T17:00");
  $("[data-main]").click();
  expect([$(".moment").hidden, document.activeElement === open]).toEqual([true, true]);
  stop();
});

test("DateTimeField: the first day gets the time given, the hours go before the day, seconds when the step has them", async () => {
  const { $, all, stop } = await draw(() => (
    <form>
      <DateTimeField name="at" label="At" time="09:00" min="2099-03-01" step={30} />
    </form>
  ));
  const form = $<HTMLFormElement>("form");
  $(".inp button").click();
  expect(all(".clock-list").length).toBe(3);
  $('[data-day="2099-03-04"]').click();
  expect(readForm(form)).toEqual({ at: "2099-03-04T09:00" });
  type($("input"), "");
  $(".inp button").click();
  $(".inp button").click();
  all(".clock-list")[0].querySelector<HTMLElement>("[data-n='7']")!.click();
  expect(readForm(form)).toEqual({ at: "2099-03-01T07:00" });
  all(".clock-list")[2].querySelector<HTMLElement>("[data-n='30']")!.click();
  expect(readForm(form)).toEqual({ at: "2099-03-01T07:00:30" });
  stop();
});

test("PeriodField: typed text is put in order, and is no value until it is one", async () => {
  const m = signal("2026-12"),
    q = signal(""),
    y = signal("");
  const { all, stop } = await draw(() => (
    <>
      <PeriodField by="month" label="M" value={m} />
      <PeriodField by="quarter" label="Q" value={q} max="2026-Q4" />
      <PeriodField by="year" label="Y" value={y} />
    </>
  ));
  const [a, b, c] = all<HTMLInputElement>("input");
  a.value = "202";
  a.dispatchEvent(new Event("input", { bubbles: true }));
  expect([m.value, a.value]).toEqual(["", "202"]);
  type(a, "2026/3");
  type(b, "2026q1");
  type(c, "2025");
  expect([m.value, a.value, q.value, b.value, y.value]).toEqual([
    "2026-03",
    "2026-03",
    "2026-Q1",
    "2026-Q1",
    "2025",
  ]);
  type(b, "2027-Q1");
  expect(q.value).toBe("");
  m.value = "2024-01";
  expect(a.value).toBe("2024-01");
  stop();
});

test("PeriodField: opens at what is chosen, the keys go on to the next year, max holds, one press takes it", async () => {
  const q = signal("2026-Q1");
  const { $, all, stop } = await draw(() => (
    <PeriodField by="quarter" label="Quarter" value={q} max="2026-Q3" />
  ));
  $(".inp button").click();
  const grid = $("[role=grid]"),
    at = () => document.activeElement!.getAttribute("aria-label");
  expect([at(), all("[aria-disabled]").map((b) => b.textContent)]).toEqual(["Q1 2026", ["Q4"]]);
  press(grid, "ArrowLeft");
  expect([at(), $(".date-head b").textContent]).toEqual(["Q4 2025", "2025"]);
  press(grid, "PageDown");
  expect(at()).toBe("Q3 2026");
  all("[role=grid] button")[3].click();
  expect(q.value).toBe("2026-Q1");
  all("[role=grid] button")[1].click();
  expect([q.value, $(".date").hidden]).toEqual(["2026-Q2", true]);
  stop();
});

test("before and after: not in the value, read out with the field, and taken off an address that is pasted whole", async () => {
  const site = signal("a.example"),
    heard: string[] = [];
  const save = action(async () => {});
  const { $, all, stop } = await draw(() => (
    <>
      <TextField
        id="s"
        label="Site"
        before="https://"
        hint="Without a path"
        value={site}
        onInput={(e) => heard.push(e.currentTarget.value)}
      />
      <Form action={save} values={{ price: "12" }}>
        <Field name="price" id="p" label="Price" type="number" after="元" required />
        <Field name="plain" label="Plain" />
      </Form>
    </>
  ));
  const f = $<HTMLInputElement>("#s");
  type(f, "HTTPS://b.example");
  expect([f.value, site.value, heard]).toEqual(["b.example", "b.example", ["b.example"]]);
  expect(f.getAttribute("aria-describedby")).toBe("s-before s-hint");
  $("#s-before").click();
  expect(document.activeElement === f).toBe(true);
  expect(readForm($<HTMLFormElement>("form"))).toEqual({ price: "12", plain: "" });
  expect(all("form .inp").length).toBe(1);
  stop();
});

test("CodeBlock: the text is whole, a line that did not change keeps its elements, numbers and marks are not in the text", async () => {
  const code = signal("let a = 1;\nlet b");
  const { $, all, stop } = await draw(() => (
    <CodeBlock name="a.ts" lang="ts" code={() => code.value} numbers={9} marks={[10]} />
  ));
  const first = $(".codebox-line .code-key");
  code.value += " = 2;\n\n<b>";
  expect($("code").textContent).toBe("let a = 1;\nlet b = 2;\n\n<b>");
  expect($(".codebox-line .code-key") === first).toBe(true);
  expect(all(".codebox-line").map((l) => [l.dataset.no, l.dataset.mark])).toEqual([
    [" 9", undefined],
    ["10", "on"],
    ["11", undefined],
    ["12", undefined],
  ]);
  expect($(".codebox-head span").textContent).toBe("a.ts");
  code.value = "x";
  expect(all(".codebox-line").length).toBe(1);
  stop();
});

test("CodeBlock diff: lines that came and went", async () => {
  const { all, stop } = await draw(() => (
    <CodeBlock lang="diff" code={"--- a\n+++ b\n@@ -1 +1 @@\n-x\n+y\n z"} />
  ));
  expect(all(".codebox-line").map((l) => l.dataset.mark)).toEqual([
    undefined,
    undefined,
    "at",
    "gone",
    "add",
    undefined,
  ]);
  stop();
});

test("written on a server, and taken over", async () => {
  const at = signal("2026-12-24T14:30");
  const page = () => (
    <div>
      <DateTimeField id="d" label="At" value={at} />
      <PeriodField id="m" by="month" label="Month" value={signal("2026-12")} />
      <TextField id="t" label="Site" before="https://" value={signal("x")} />
      <CodeBlock lang="ts" code={"let a;\nlet b;"} numbers />
    </div>
  );
  const el = document.createElement("div");
  document.body.replaceChildren(el);
  el.innerHTML = renderToString(page);
  const line = el.querySelector(".codebox-line");
  expect(el.querySelector("code")!.textContent).toBe("let a;\nlet b;");
  const stop = hydrate(el, page);
  await tick();
  expect(el.querySelector(".codebox-line") === line).toBe(true);
  el.querySelector<HTMLElement>(".inp button")!.click();
  el.querySelector<HTMLElement>('[data-day="2026-12-25"]')!.click();
  expect(at.value).toBe("2026-12-25T14:30");
  stop();
});
