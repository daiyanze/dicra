/** Choices, fields, messages, lists, pages: what they say, and that a form and a signal both hear of them. In happy-dom by bun test, in Chrome by test/chrome.ts. */
import { afterAll, expect, test } from "bun:test";
import { GlobalRegistrator } from "@happy-dom/global-registrator";

GlobalRegistrator.register({ url: "http://localhost/" });
const {
  Accordion,
  Alert,
  Avatar,
  Breadcrumbs,
  fillForm,
  initials,
  Item,
  List,
  NumberField,
  pageNumbers,
  Pagination,
  PasswordField,
  Progress,
  RadioGroup,
  readForm,
  render,
  SearchField,
  Segmented,
  signal,
  toast,
} = await import("../../src/index");
const { renderToString } = await import("../../src/server");
type Child = import("../../src/index").Child;
afterAll(async () => {
  await GlobalRegistrator.unregister();
});

async function draw(what: () => Child) {
  const el = document.createElement("div");
  document.body.replaceChildren(el);
  const stop = render(el, what);
  await new Promise((ok) => setTimeout(ok, 5));
  return {
    el,
    stop,
    $: <E extends HTMLElement = HTMLElement>(s: string) => el.querySelector<E>(s)!,
    all: <E extends HTMLElement = HTMLElement>(s: string) => [...el.querySelectorAll<E>(s)],
  };
}
const AB = [
  { value: "a", label: "Small", hint: "Up to 100" },
  { value: "b", label: "Large" },
];

test("RadioGroup and Segmented: a signal, both ways, and the values of a form", async () => {
  const v = signal("b");
  const { all, $, stop } = await draw(() => (
    <form>
      <RadioGroup label="Plan" value={v} options={AB} />
      <Segmented label="View" name="view" options={AB} />
    </form>
  ));
  const plan = all<HTMLInputElement>(".radios input"),
    form = $<HTMLFormElement>("form");
  expect(plan.map((r) => r.checked)).toEqual([false, true]);
  plan[0].click();
  expect(v.value).toBe("a");
  v.value = "b";
  expect(plan.map((r) => r.checked)).toEqual([false, true]);
  fillForm(form, { view: "a" });
  expect(readForm(form).view).toBe("a");
  expect(document.getElementById(plan[0].getAttribute("aria-describedby")!)!.textContent).toBe(
    "Up to 100",
  );
  stop();
  let said = "";
  try {
    render(document.createElement("div"), () => <Segmented label="X" options={[AB[0], AB[0]]} />);
  } catch (e) {
    said = (e as Error).message;
  }
  expect(said).toContain('two options with the value "a"');
});

test("fields: a number or null, a password that is shown, a search that is emptied, all in the values of a form", async () => {
  const n = signal<number | null>(2),
    q = signal(""),
    asked: string[] = [];
  const { $, stop } = await draw(() => (
    <form>
      <NumberField label="Seats" name="seats" value={n} min={1} max={3} />
      <PasswordField label="Password" name="pass" />
      <SearchField label="Orders" name="q" value={q} onSearch={(t) => asked.push(t)} />
    </form>
  ));
  const seats = $<HTMLInputElement>("[name=seats]"),
    [less, more] = $("[data-kind=number]").querySelectorAll("button");
  more.click();
  more.click();
  expect([n.value, seats.value]).toEqual([3, "3"]);
  less.click();
  expect([n.value, less.getAttribute("aria-label")]).toEqual([2, "Decrease, Seats"]);
  seats.value = "";
  seats.dispatchEvent(new Event("input", { bubbles: true }));
  expect(n.value).toBe(null);
  n.value = 1;
  expect(seats.value).toBe("1");

  const pass = $<HTMLInputElement>("[name=pass]"),
    eye = $("[data-kind=password] button");
  expect([pass.type, eye.textContent]).toEqual(["password", "Show"]);
  eye.click();
  expect([pass.type, eye.textContent, eye.getAttribute("aria-label")]).toEqual([
    "text",
    "Hide",
    "Hide, Password",
  ]);

  const find = $<HTMLInputElement>("[name=q]");
  find.value = "ada";
  find.dispatchEvent(new Event("input", { bubbles: true }));
  expect(q.value).toBe("ada");
  find.dispatchEvent(
    new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }),
  );
  $(".inp-clear").click();
  expect([q.value, find.value, asked]).toEqual(["", "", ["ada", ""]]);
  expect(readForm($<HTMLFormElement>("form"))).toEqual({ seats: "1", pass: "", q: "" });
  stop();
});

test("Alert, Progress: what a screen reader is told", async () => {
  const at = signal<number | null>(null),
    closed: string[] = [];
  const { $, all, stop } = await draw(() => (
    <>
      <Alert tone="bad" title="No answer" onClose={() => closed.push("x")} />
      <Alert title="News" />
      <Progress label="Sent" value={() => at.value} text={(v) => `${v * 8} of 8`} />
    </>
  ));
  expect(all(".alert").map((a) => a.getAttribute("role"))).toEqual(["alert", "status"]);
  $(".alert button").click();
  expect([all(".alert").length, closed.length]).toEqual([1, 1]);
  const bar = $("[role=progressbar]");
  expect([bar.getAttribute("aria-valuenow"), bar.getAttribute("aria-label")]).toEqual([
    null,
    "Sent",
  ]);
  at.value = 0.5;
  expect([
    bar.getAttribute("aria-valuenow"),
    bar.getAttribute("aria-valuetext"),
    $(".prog-value").textContent,
  ]).toEqual(["50", "4 of 8", "4 of 8"]);
  at.value = 7;
  expect(bar.getAttribute("aria-valuenow")).toBe("100");
  stop();
});

test("Accordion makes a part when it is first opened; List rows are links, buttons or neither; an Avatar without a picture shows letters", async () => {
  const made: string[] = [];
  const part = (name: string) => () => {
    made.push(name);
    return <p>{name}</p>;
  };
  const { all, $, stop } = await draw(() => (
    <>
      <Accordion
        one
        items={[
          { title: "A", open: true, panel: part("a") },
          { title: "B", panel: part("b") },
        ]}
      />
      <List label="L">
        <Item title="x" href="/x" />
        <Item title="y" onClick={() => made.push("y")} on />
        <Item title="z" />
      </List>
      <Avatar name="Ada King Lovelace" src="data:image/png;base64,AAAA" />
    </>
  ));
  expect(made).toEqual(["a"]);
  all("summary")[1].click();
  expect(made).toEqual(["a", "b"]);
  expect(all(".item").map((i) => [i.tagName, i.getAttribute("aria-current")])).toEqual([
    ["A", null],
    ["BUTTON", "true"],
    ["DIV", null],
  ]);
  $(".face img")?.dispatchEvent(new Event("error"));
  expect([$(".face").textContent, $(".face").getAttribute("aria-label")]).toEqual([
    "AL",
    "Ada King Lovelace",
  ]);
  expect([initials("陈伟"), initials(" emil "), initials("")]).toEqual(["陈", "E", ""]);
  stop();
});

test("Breadcrumbs and Pagination: the last is no link, as many numbers on every page, the ends go nowhere", async () => {
  expect(pageNumbers(1, 7)).toEqual([1, 2, 3, 4, 5, 6, 7]);
  expect(pageNumbers(1, 20)).toEqual([1, 2, 3, 4, 5, 0, 20]);
  expect(pageNumbers(4, 20)).toEqual([1, 2, 3, 4, 5, 0, 20]);
  expect(pageNumbers(6, 20)).toEqual([1, 0, 5, 6, 7, 0, 20]);
  expect(pageNumbers(20, 20)).toEqual([1, 0, 16, 17, 18, 19, 20]);
  const page = signal(1);
  const { $, all, stop } = await draw(() => (
    <>
      <Breadcrumbs items={[{ label: "All", href: "/" }, { label: "One" }]} />
      <Pagination page={page} pages={9} />
      <Pagination page={() => 9} pages={9} href={(n) => `/n?page=${n}`} />
    </>
  ));
  expect([all(".crumbs a").length, $(".crumbs [aria-current]").textContent]).toEqual([1, "One"]);
  const [mine, links] = all(".pages"),
    press = (label: string) => mine.querySelector<HTMLElement>(`[aria-label="${label}"]`)!.click();
  press("Previous page");
  expect(page.value).toBe(1);
  press("Next page");
  expect([page.value, document.activeElement!.getAttribute("aria-label")]).toEqual([
    2,
    "Next page",
  ]);
  press("Page 9");
  expect([page.value, mine.querySelector("[aria-current]")!.textContent]).toEqual([9, "9"]);
  expect([
    links.querySelector('[aria-label="Page 1"]')!.getAttribute("href"),
    links.querySelector('[aria-label="Next page"]')!.getAttribute("href"),
  ]).toEqual(["/n?page=1", null]);
  stop();
});

test("toast: three at most, a button that does something about it, closed before its time", async () => {
  const did: string[] = [];
  const lines = () => [...document.querySelectorAll(".toast")].map((t) => t.textContent);
  document.getElementById("toasts")?.replaceChildren();
  toast("1");
  toast("2");
  toast("3");
  const close = toast("4", {
    tone: "bad",
    action: { label: "Again", run: () => did.push("again") },
  });
  expect(lines()).toEqual(["2", "3", "4Again"]);
  expect(document.querySelector(".toast[data-tone=bad]")!.getAttribute("role")).toBe("alert");
  document.querySelector<HTMLElement>(".toast button")!.click();
  expect(did).toEqual(["again"]);
  close();
  await new Promise((ok) => setTimeout(ok, 260));
  expect(lines()).toEqual(["2", "3"]);
  toast("5", 1);
  await new Promise((ok) => setTimeout(ok, 260));
  expect(lines()).toEqual(["2", "3"]);
  document.getElementById("toasts")!.remove();
});

test("a server writes them", async () => {
  const html = await renderToString(() => (
    <>
      <RadioGroup id="p" label="Plan" value={signal("b")} options={AB} />
      <NumberField id="n" label="Seats" value={signal<number | null>(2)} />
      <Progress label="Sent" value={0.25} />
      <Pagination page={() => 2} pages={3} href={(n) => `/n?page=${n}`} />
    </>
  ));
  for (const s of ["Up to 100", 'type="number"', 'aria-valuenow="25"', "/n?page=3"])
    expect(html).toContain(s);
});
