/** Slider, stars, codes, files, bars of menus and tools, steps, writing. In happy-dom by bun test, in Chrome by test/chrome.ts. */
import { afterAll, expect, test } from "bun:test";
import { GlobalRegistrator } from "@happy-dom/global-registrator";

GlobalRegistrator.register({ url: "http://localhost/" });
const {
  accepts,
  Button,
  CodeField,
  CopyButton,
  FileField,
  fileSize,
  fillForm,
  Menubar,
  Rating,
  readForm,
  render,
  signal,
  Slider,
  Steps,
  TimeField,
  Toolbar,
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
const type = (el: HTMLInputElement, text: string) => {
  el.value = text;
  el.dispatchEvent(new Event("input", { bubbles: true }));
};

test("Slider: one number and two ends, by hand, by the signal and by a form", async () => {
  const one = signal(40),
    two = signal<[number, number]>([20, 60]);
  const { $, all, stop } = await draw(() => (
    <form>
      <Slider label="Volume" value={one} text={(v) => `${v}%`} />
      <Slider label="Price" name="price" value={two} />
      <Slider label="Size" name="size" />
    </form>
  ));
  const [volume, from, to] = all<HTMLInputElement>("input"),
    out = all("output"),
    form = $<HTMLFormElement>("form");
  expect(out[0].textContent).toBe("40%");
  type(volume, "55");
  expect(one.value).toBe(55);
  one.value = 10;
  expect(volume.value).toBe("10");
  expect(volume.getAttribute("aria-valuetext")).toBe("10%");
  type(from, "80"); // past the other end: it stops there
  expect(two.value).toEqual([60, 60]);
  type(to, "90");
  expect(two.value).toEqual([60, 90]);
  expect(out[1].textContent).toBe("60 – 90");
  fillForm(form, { size: "30" });
  expect(out[2].textContent).toBe("30");
  expect(readForm(form)["price-max"]).toBe("90");
  stop();
});

test("Rating: given by hand, shown in part", async () => {
  const v = signal(2);
  const { all, $, stop } = await draw(() => (
    <>
      <Rating label="How was it?" value={v} />
      <Rating label="Rated" value={4.3} />
    </>
  ));
  const r = all<HTMLInputElement>("input");
  expect(r.map((x) => x.checked)).toEqual([false, true, false, false, false]);
  r[3].click();
  expect(v.value).toBe(4);
  v.value = 1;
  expect(r[0].checked).toBe(true);
  expect($("[role=img]").getAttribute("aria-label")).toBe("Rated: 4.3 of 5 stars");
  stop();
});

test("CodeField: takes what was pasted, and tells when it is full", async () => {
  const v = signal(""),
    full: string[] = [];
  const { $, stop } = await draw(() => (
    <CodeField label="Code" value={v} onFull={(c) => full.push(c)} />
  ));
  const input = $<HTMLInputElement>("input");
  type(input, "12a");
  expect(v.value).toBe("12");
  type(input, "123 456 7");
  expect([v.value, input.value, full.join()]).toEqual(["123456", "123456", "123456"]);
  v.value = "";
  expect(input.value).toBe("");
  stop();
});

test("FileField: what it takes, what it says about the rest", async () => {
  expect(fileSize(999)).toBe("999 B");
  expect(fileSize(5_240_000)).toBe("5.2 MB");
  expect(fileSize(52_000)).toBe("52 KB");
  const png = { name: "a.PNG", type: "image/png" };
  expect([accepts("image/*", png), accepts(".pdf,.png", png), accepts("text/csv", png)]).toEqual([
    true,
    true,
    false,
  ]);
  const files = signal<File[]>([]);
  const { $, all, stop } = await draw(() => (
    <FileField label="Photos" value={files} accept="image/*" maxSize={10} multiple />
  ));
  const drop = (...list: File[]) => {
    const e = new Event("drop", { bubbles: true, cancelable: true });
    Object.defineProperty(e, "dataTransfer", { value: { files: list } });
    $(".file-drop").dispatchEvent(e);
  };
  const a = new File(["abc"], "a.png", { type: "image/png" });
  drop(
    a,
    new File(["x"], "b.txt", { type: "text/plain" }),
    new File(["x".repeat(11)], "c.png", { type: "image/png" }),
  );
  expect(files.value.map((f) => f.name)).toEqual(["a.png"]);
  expect(all("[role=alert] small").map((x) => x.textContent)).toEqual([
    "b.txt is of a kind that is not taken here.",
    "c.png is larger than 10 B.",
  ]);
  drop(new File(["d"], "d.png", { type: "image/png" }));
  expect(all(".file-list li").length).toBe(2);
  expect(all("[role=alert] small").length).toBe(0);
  $(".file-list button").click();
  expect(files.value.map((f) => f.name)).toEqual(["d.png"]);
  stop();
});

test("Toolbar and Menubar: one stop of the Tab key", async () => {
  const { all, $, stop } = await draw(() => (
    <>
      <Toolbar label="Text">
        <Button>Bold</Button>
        <Button disabled>Off</Button>
        <Button>Link</Button>
      </Toolbar>
      <Menubar
        label="Report"
        menus={[
          { label: "File", items: [{ label: "New", run() {} }] },
          { label: "Edit", items: [{ label: "Undo", run() {} }] },
        ]}
      />
    </>
  ));
  const key = (k: string) =>
    document.activeElement!.dispatchEvent(
      new KeyboardEvent("keydown", { key: k, bubbles: true, cancelable: true }),
    );
  const tools = all<HTMLButtonElement>(".tools button");
  expect([tools[0].tabIndex, tools[2].tabIndex]).toEqual([0, -1]);
  tools[0].focus();
  key("ArrowRight");
  expect(document.activeElement!.textContent).toBe("Link");
  expect([tools[0].tabIndex, tools[2].tabIndex]).toEqual([-1, 0]);
  key("ArrowRight");
  expect(document.activeElement!.textContent).toBe("Bold");
  $(".mbar button").focus();
  key("ArrowRight");
  expect(document.activeElement!.textContent).toBe("Edit");
  stop();
});

test("Steps, TimeField, CopyButton", async () => {
  const now = signal(1),
    at = signal("14:30");
  const { all, $, stop } = await draw(() => (
    <>
      <Steps
        label="Order"
        now={() => now.value}
        items={[{ title: "Basket", href: "/basket" }, { title: "Pay" }]}
      />
      <TimeField label="At" value={at} />
      <CopyButton text="x" />
    </>
  ));
  expect(all("li").map((x) => x.dataset.state)).toEqual(["done", "now"]);
  expect($("a").textContent).toBe("Basket");
  now.value = 0;
  expect(all("li").map((x) => x.dataset.state)).toEqual(["now", "next"]);
  expect(all("a").length).toBe(0);
  const time = $<HTMLInputElement>("input[type=time]");
  expect(time.value).toBe("14:30");
  type(time, "09:15");
  expect(at.value).toBe("09:15");
  stop();
});

test("all of them are drawn on a server", async () => {
  const html = await renderToString(() => (
    <form>
      <Slider id="a" label="Price" value={signal<[number, number]>([1, 2])} />
      <Rating id="b" label="Stars" value={signal(2)} />
      <CodeField id="c" label="Code" />
      <FileField id="d" label="Files" value={signal<File[]>([])} />
      <CopyButton text="x" />
    </form>
  ));
  expect(html).toContain("1 – 2");
  expect(html).toContain("one-time-code");
});
