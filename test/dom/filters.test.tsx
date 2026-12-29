/** The filter fields: what they say, what the keys do, what they write. In happy-dom by bun test, in Chrome by test/chrome.ts. */
import { afterAll, expect, test } from "bun:test";
import { GlobalRegistrator } from "@happy-dom/global-registrator";

GlobalRegistrator.register({ url: "http://localhost/" });
const {
  Autocomplete,
  createTable,
  DateRange,
  FilterChips,
  localSource,
  MultiSelect,
  NumberRange,
  render,
  signal,
  TableFilter,
  TextFilter,
} = await import("../../src/index");
type Child = import("../../src/index").Child;
type Filter = import("../../src/index").Filter;
type Item = import("../../src/index").SelectItem;
afterAll(async () => {
  await GlobalRegistrator.unregister();
});

const wait = (ms = 5) => new Promise((ok) => setTimeout(ok, ms));
async function make(draw: () => Child) {
  const el = document.createElement("div");
  document.body.replaceChildren(el);
  const stop = render(el, draw);
  await wait();
  const $ = <E extends HTMLElement = HTMLInputElement>(s: string) => el.querySelector<E>(s)!;
  const key = (at: Element, k: string, more = {}) => {
    const e = new KeyboardEvent("keydown", { key: k, bubbles: true, cancelable: true, ...more });
    at.dispatchEvent(e);
    return e.defaultPrevented;
  };
  const type = (at: HTMLInputElement, v: string) => {
    at.focus();
    at.value = v;
    at.dispatchEvent(new Event("input", { bubbles: true }));
  };
  return {
    el,
    stop,
    $,
    key,
    type,
    all: (s: string) => [...el.querySelectorAll<HTMLElement>(s)],
    active: () => el.querySelector("[data-active]")?.textContent,
  };
}
const FRUIT: Item[] = [
  { value: "pa", label: "Pineapple" },
  { value: "a b", label: "Apple" },
  { value: "x", label: "Apricot", disabled: true },
  { value: "b", label: "Banana" },
];

test("MultiSelect: opened with a key, found by typing, several taken with Enter, the button says which", async () => {
  const value = signal<Filter>({ in: ["zz"] });
  const { $, key, type, all, active, stop } = await make(() => (
    <MultiSelect label="Fruit" value={value} items={FRUIT} />
  ));
  const button = $<HTMLButtonElement>(".fld-btn");
  expect([
    button.textContent,
    $("[role=dialog]").hidden,
    button.getAttribute("aria-expanded"),
  ]).toEqual(["zz", true, "false"]);
  key(button, "ArrowDown");
  const field = $("input");
  expect([$("[role=dialog]").hidden, document.activeElement === field, active()]).toEqual([
    false,
    true,
    undefined,
  ]);
  type(field, "ap");
  // what starts with it first, and the keys on the first that can be taken
  expect([
    all("[role=option]").map((x) => x.textContent),
    active(),
    field.getAttribute("aria-activedescendant"),
  ]).toEqual([["Apple", "Apricot", "Pineapple"], "Apple", all("[role=option]")[0].id]);
  key(field, "Enter");
  key(field, "ArrowDown");
  key(field, "Enter");
  expect([value.value, button.textContent, all("[aria-selected=true]").length]).toEqual([
    { in: ["zz", "a b", "pa"] },
    "zz +2",
    2,
  ]);
  key(field, "Enter");
  expect(value.value).toEqual({ in: ["zz", "a b"] });
  type(field, "qq");
  expect($("[role=status]").textContent).toBe("No matches");
  $(".cmb-clear").click();
  expect([value.value, button.textContent]).toEqual([{}, "All"]);
  key(field, "Escape");
  expect([$("[role=dialog]").hidden, document.activeElement === button]).toEqual([true, true]);
  stop();
});

test("a long list draws a part of it and says so", async () => {
  const many = Array.from({ length: 5000 }, (_, i) => ({ value: `${i}`, label: `Item ${i}` }));
  const { $, all, type, stop } = await make(() => (
    <MultiSelect label="Item" value={signal<Filter>({})} items={many} />
  ));
  $(".fld-btn").click();
  expect([all("[role=option]").length, $("[role=status]").textContent]).toEqual([
    100,
    "100 of 5,000. Type to find others.",
  ]);
  type($("input"), "4999");
  expect(all("[role=option]").map((x) => x.textContent)).toEqual(["Item 4999"]);
  stop();
});

test("Autocomplete: suggestions, taken with the keys; text that is none of them goes back to what was chosen", async () => {
  const value = signal("b");
  const { $, key, type, active, stop } = await make(() => (
    <Autocomplete label="Fruit" value={value} items={FRUIT} />
  ));
  const field = $("input");
  expect([field.value, field.getAttribute("aria-expanded")]).toEqual(["Banana", "false"]);
  type(field, "app");
  expect([field.getAttribute("aria-expanded"), active(), value.value]).toEqual([
    "true",
    undefined,
    "b",
  ]);
  key(field, "ArrowDown");
  key(field, "Enter");
  expect([value.value, field.value, field.getAttribute("aria-expanded")]).toEqual([
    "a b",
    "Apple",
    "false",
  ]);
  type(field, "nonsense");
  field.dispatchEvent(new FocusEvent("blur"));
  expect([value.value, field.value]).toEqual(["a b", "Apple"]);
  type(field, "");
  expect(value.value).toBe("");
  value.value = "pa";
  field.dispatchEvent(new FocusEvent("blur"));
  expect(field.value).toBe("Pineapple");
  stop();
});

test("a search on a server: one question after a rest, late answers dropped, a failure said", async () => {
  const asked: [string, (x: Item[]) => void, () => void, AbortSignal][] = [];
  const value = signal("");
  const { $, type, all, stop } = await make(() => (
    <Autocomplete
      label="City"
      value={value}
      free
      pause={1}
      search={(t, s) =>
        new Promise<Item[]>((ok, no) => asked.push([t, ok, () => no(new Error("x")), s]))
      }
    />
  ));
  const field = $("input"),
    says = () => $("[role=status]").textContent;
  type(field, "o");
  type(field, "os");
  await wait(10);
  expect([asked.map((x) => x[0]), says(), value.value]).toEqual([["os"], "Loading", "os"]);
  type(field, "osl");
  await wait(10);
  asked[1][1]([{ value: "1", label: "Oslo" }]);
  asked[0][1]([{ value: "2", label: "Osaka" }]);
  await wait();
  expect([asked[0][3].aborted, all("[role=option]").map((x) => x.textContent), says()]).toEqual([
    true,
    ["Oslo"],
    "",
  ]);
  type(field, "oslx");
  await wait(10);
  asked[2][2]();
  await wait();
  expect(says()).toBe("Could not search.");
  stop();
});

test("NumberRange: commas, half a number, no number, arrow keys, and cleared from outside", async () => {
  const value = signal<Filter>({ max: 50 });
  const { all, type, key, stop } = await make(() => <NumberRange label="Users" value={value} />);
  const [min, max] = all("input") as HTMLInputElement[];
  expect([min.value, max.value, min.getAttribute("aria-label")]).toEqual(["", "50", "Users, min"]);
  type(min, "1,200");
  expect([value.value, min.value]).toEqual([{ min: 1200, max: 50 }, "1,200"]);
  key(min, "ArrowUp");
  expect([value.value.min, min.value]).toEqual([1300, "1300"]);
  type(min, "1.");
  expect([value.value.min, min.value]).toEqual([1, "1."]);
  type(min, "lots");
  expect([value.value, min.value, min.getAttribute("aria-invalid")]).toEqual([
    { max: 50 },
    "lots",
    "true",
  ]);
  value.value = {};
  expect([max.value]).toEqual([""]);
  stop();
});

test("DateRange: two presses take a span, whichever comes first; the keys walk days, weeks, months and years", async () => {
  const value = signal<Filter>({ from: "2026-12-10", to: "2026-12-12" });
  const { $, all, key, stop } = await make(() => (
    <DateRange label="Day" value={value} max="2026-12-24" />
  ));
  const button = $<HTMLButtonElement>(".fld-btn"),
    on = () => (document.activeElement as HTMLElement).dataset.day;
  expect(button.textContent).toBe("2026-12-10 – 2026-12-12");
  button.click();
  expect([
    on(),
    $(".date-head b").textContent,
    all("[data-mark]").map((x) => x.dataset.mark),
    all("tbody tr").length,
    all("thead th")[0].textContent,
  ]).toEqual(["2026-12-12", "December 2026", ["start", "in", "end"], 5, "Mon"]);
  const grid = $("table"),
    press = (k: string, more = {}) => {
      key(document.activeElement!, k, more);
      return on();
    };
  expect([
    press("ArrowLeft"),
    press("ArrowUp"),
    press("Home"),
    press("End"),
    press("PageUp"),
    press("PageUp", { shiftKey: true }),
    press("PageDown", { shiftKey: true }),
  ]).toEqual([
    "2026-12-11",
    "2026-12-04",
    "2026-11-30",
    "2026-12-06",
    "2026-11-06",
    "2025-11-06",
    "2026-11-06",
  ]);
  // not past the last day
  expect([press("PageDown"), press("PageDown"), all("[aria-disabled]").length]).toEqual([
    "2026-12-06",
    "2026-12-24",
    10,
  ]);
  $("[data-day='2026-12-20']").click();
  expect(value.value).toEqual({ from: "2026-12-10", to: "2026-12-12" });
  $("[data-day='2026-12-03']").click();
  expect([
    value.value,
    $("[role=dialog]").hidden,
    document.activeElement === button,
    grid.querySelectorAll("tbody tr").length,
  ]).toEqual([{ from: "2026-12-03", to: "2026-12-20" }, true, true, 0]);
  stop();
});

test("DateRange: typed in part, a wrong day marked, a shortcut, no date, Escape leaves it", async () => {
  const value = signal<Filter>({});
  const { $, all, type, key, stop } = await make(() => <DateRange label="Day" value={value} />);
  const button = $<HTMLButtonElement>(".fld-btn");
  button.click();
  const [from, to] = all(".date input") as HTMLInputElement[];
  type(from, "2026/2");
  type(to, "2026-02-30");
  key(to, "Enter");
  expect([
    value.value,
    to.getAttribute("aria-invalid"),
    from.getAttribute("aria-invalid"),
    document.activeElement === to,
  ]).toEqual([{}, "true", "false", true]);
  type(to, "2026");
  key(to, "Enter");
  expect([value.value, button.textContent]).toEqual([
    { from: "2026", to: "2026-02" },
    "2026 – 2026-02",
  ]);
  button.click();
  all(".date-side button")[0].click();
  expect((Date.parse(value.value.to!) - Date.parse(value.value.from!)) / 864e5).toBe(6);
  const was = value.value;
  button.click();
  $("tbody button").click();
  key(document.activeElement!, "Escape");
  expect([value.value, $("[role=dialog]").hidden]).toEqual([was, true]);
  button.click();
  all(".date-side button").at(-1)!.click();
  expect([value.value, button.textContent]).toEqual([{}, "Any date"]);
  stop();
});

test("a table's filters outside it, and the chips of those that are on", async () => {
  const rows = [
      { id: 1, name: "Ada", kind: "a", n: 5 },
      { id: 2, name: "Bo", kind: "b", n: 50 },
    ],
    columns: import("../../src/index").Column<(typeof rows)[0]>[] = [
      { key: "name", label: "Name", filter: "text" },
      { key: "kind", label: "Kind", filter: "choice", choice: (v) => v.toUpperCase() },
      { key: "n", label: "Size", filter: "number" },
    ];
  let table!: ReturnType<typeof createTable<(typeof rows)[0]>>;
  const { $, all, type, stop } = await make(() => {
    table = createTable({
      columns,
      key: (r) => r.id,
      source: localSource(rows, columns),
      pause: 0,
    });
    return (
      <>
        <TableFilter table={table} column="name" />
        <TableFilter table={table} column="kind" />
        <TableFilter table={table} column="n" />
        <FilterChips table={table} />
      </>
    );
  });
  expect($(".chips").hidden).toBe(true);
  type($("input[type=search]"), "a");
  type($("[aria-label='Size, min']"), "3");
  type($("[aria-label='Size, max']"), "9");
  $(".fld-btn").click();
  all("[role=option]")[0].click();
  await wait();
  expect([all(".chip > span").map((x) => x.textContent), table.matched.value]).toEqual([
    ["Name: a", "Kind: A", "Size: 3 – 9"],
    1,
  ]);
  const first = $<HTMLButtonElement>(".chip button");
  expect(first.getAttribute("aria-label")).toBe("Remove Name: a");
  first.click();
  expect([
    $("input[type=search]").value,
    document.activeElement!.getAttribute("aria-label"),
  ]).toEqual(["", "Remove Kind: A"]);
  $(".chips-all").click();
  expect([table.filtered.value, $(".chips").hidden, $(".fld-btn").textContent]).toEqual([
    false,
    true,
    "All",
  ]);
  expect(() => table.filter("nope")).toThrow('there is no column "nope"');
  stop();
});

test("TextFilter follows its value, and options must come one way", async () => {
  const value = signal<Filter>({ text: "a" });
  const { $, type, stop } = await make(() => <TextFilter label="Name" value={value} />);
  expect([$("input").value, $("label").getAttribute("for") === $("input").id]).toEqual(["a", true]);
  type($("input"), "");
  expect(value.value).toEqual({});
  stop();
  expect(() => MultiSelect({ label: "x", id: "x", value })).toThrow(
    'dicranum: "x" needs its options one way',
  );
});

test("in a form: disabled, wrong and its message are followed, and onBlur waits until the focus is out of the field's own list", async () => {
  const off = signal(false),
    wrong = signal(false),
    left: string[] = [];
  const state = (name: string) => ({
    label: name,
    disabled: () => off.value,
    "aria-invalid": () => wrong.value,
    "aria-describedby": "why",
    onBlur: () => left.push(name),
  });
  const { $, all, key, stop } = await make(() => (
    <>
      <TextFilter {...state("text")} id="t" value={signal<Filter>({})} />
      <NumberRange {...state("number")} id="n" value={signal<Filter>({})} />
      <DateRange {...state("date")} id="d" value={signal<Filter>({})} />
      <MultiSelect {...state("choice")} id="m" value={signal<Filter>({})} items={FRUIT} />
      <Autocomplete {...state("word")} id="a" value={signal("")} items={FRUIT} />
      <button id="after">after</button>
    </>
  ));
  const fields = all("#t, .fld-pair input, #d, #m, #a");
  const say = (name: string) => fields.map((f) => f.getAttribute(name));
  expect(fields.length).toBe(6);
  expect(say("aria-describedby")).toEqual(fields.map(() => "why"));
  expect(say("aria-invalid")).toEqual(fields.map(() => "false"));
  wrong.value = true;
  expect(say("aria-invalid")).toEqual(fields.map(() => "true"));
  off.value = true;
  expect(fields.every((f) => f.matches(":disabled"))).toBe(true);
  off.value = false;

  $("#t").focus();
  $("#n").focus();
  // from one end to the other is still the same field
  fields[2].focus();
  expect(left).toEqual(["text"]);
  $("#m").focus();
  key($("#m"), "ArrowDown");
  expect(document.activeElement!.closest("[role=dialog]")!.id).toBe("m-panel");
  expect(left).toEqual(["text", "number"]);
  key(document.activeElement!, "Escape");
  expect([document.activeElement!.id, left.length]).toEqual(["m", 2]);
  $("#a").focus();
  $("#after").focus();
  expect(left).toEqual(["text", "number", "choice", "word"]);
  stop();
});
