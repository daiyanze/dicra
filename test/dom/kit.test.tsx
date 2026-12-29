/** Buttons, tabs, cards, the frame: what they say and what the keys do. In happy-dom by bun test, in Chrome by test/chrome.ts. */
import { afterAll, expect, test } from "bun:test";
import { GlobalRegistrator } from "@happy-dom/global-registrator";

GlobalRegistrator.register({ url: "http://localhost/" });
const {
  Button,
  Card,
  Chips,
  Dialog,
  hydrate,
  LinkTabs,
  PageHead,
  render,
  Shell,
  signal,
  Skeleton,
  StatCard,
  Tabs,
  Tip,
} = await import("../../src/index");
const { renderToString } = await import("../../src/server");
type Child = import("../../src/index").Child;
afterAll(async () => {
  await GlobalRegistrator.unregister();
});

function make(draw: () => Child) {
  const el = document.createElement("div");
  document.body.replaceChildren(el);
  const stop = render(el, draw);
  const key = (at: Element, k: string) => {
    const e = new KeyboardEvent("keydown", { key: k, bubbles: true, cancelable: true });
    at.dispatchEvent(e);
    return e.defaultPrevented;
  };
  return {
    el,
    stop,
    key,
    $: <E extends HTMLElement = HTMLElement>(s: string) => el.querySelector<E>(s)!,
    all: (s: string) => [...el.querySelectorAll<HTMLElement>(s)],
  };
}

/** The same, once it is mounted. */
const draw = async (d: () => Child) => {
  const m = make(d);
  await new Promise((ok) => setTimeout(ok, 5));
  return m;
};

test("Button: no submit unless told, no press while busy, a link with href, words for an icon", () => {
  const busy = signal(true),
    seen: string[] = [];
  const { all, stop } = make(() => (
    <>
      <Button kind="main" busy={() => busy.value} onClick={() => seen.push("press")}>
        Save
      </Button>
      <Button type="submit">Send</Button>
      <Button href="/x" download="x.csv">
        All
      </Button>
      <Button label="Close" icon="×" />
    </>
  ));
  const [save, send, link, close] = all(".btn") as HTMLButtonElement[];
  save.click();
  expect([
    save.type,
    save.getAttribute("aria-busy"),
    save.getAttribute("aria-disabled"),
    save.disabled,
    seen.length,
  ]).toEqual(["button", "true", "true", false, 0]);
  busy.value = false;
  save.click();
  expect([
    seen,
    save.getAttribute("aria-busy"),
    send.type,
    link.tagName,
    link.getAttribute("href"),
    link.getAttribute("download"),
  ]).toEqual([["press"], "false", "submit", "A", "/x", "x.csv"]);
  expect([
    close.getAttribute("aria-label"),
    close.querySelector("[aria-hidden]")!.textContent,
  ]).toEqual(["Close", "×"]);
  expect(() => make(() => <Button icon="×" />)).toThrow("<Button> shows no text");
  stop();
});

test("Tabs: one stop, the arrows go round past one that is off, a panel is made once and kept", () => {
  const tab = signal("gone"),
    made: string[] = [],
    panel = (n: string) => () => {
      made.push(n);
      return <input aria-label={n} />;
    };
  const { all, key, stop } = make(() => (
    <Tabs
      label="T"
      id="t"
      value={tab}
      items={[
        { value: "a", label: "A", panel: panel("a") },
        { value: "b", label: "B", panel: panel("b"), disabled: true },
        { value: "c", label: "C", panel: panel("c") },
      ]}
    />
  ));
  const [a, , c] = all("[role=tab]"),
    shown = () =>
      all("[role=tabpanel]")
        .filter((p) => !p.hidden)
        .map((p) => p.id);
  expect([a.getAttribute("aria-selected"), a.tabIndex, c.tabIndex, made, shown()]).toEqual([
    "true",
    0,
    -1,
    ["a"],
    ["t-a-panel"],
  ]);
  all("input")[0].setAttribute("data-typed", "1");
  a.focus();
  expect(key(a, "ArrowRight")).toBe(true);
  expect([tab.value, document.activeElement === c, shown(), made]).toEqual([
    "c",
    true,
    ["t-c-panel"],
    ["a", "c"],
  ]);
  key(c, "ArrowRight");
  expect([tab.value, made.length, all("input")[0].getAttribute("data-typed")]).toEqual([
    "a",
    2,
    "1",
  ]);
  key(a, "End");
  expect(tab.value).toBe("c");
  key(c, "Home");
  expect(tab.value).toBe("a");
  expect(c.getAttribute("aria-controls")).toBe("t-c-panel");
  expect(() => make(() => <Tabs label="T" value={tab} items={[]} />)).toThrow(
    "has no tab that can be opened",
  );
  expect(() =>
    make(() => (
      <Tabs label="T" value={tab} items={[{ value: "a", label: "", panel: (<p />) as never }]} />
    )),
  ).toThrow("panel is a function");
  stop();
});

test("StatCard: the change in words and in the right colour, grey shapes while it loads", () => {
  const wait = signal(false);
  const { all, stop } = make(() => (
    <>
      <StatCard
        label="Refunds"
        value="38"
        change={0.041}
        good="down"
        note="than May"
        loading={() => wait.value}
      />
      <StatCard label="B" value="1" change={-0.2} good="none" />
      <StatCard label="C" value="1" change={0.0001} />
      <StatCard label="D" value="1" change={null} note="new" href="/d" />
    </>
  ));
  const text = () =>
    all(".stat-change").map((x) => [
      x.textContent,
      x.querySelector("b")?.getAttribute("data-tone") ?? null,
    ]);
  expect(text()).toEqual([
    ["▲ up 4.1% than May", "bad"],
    ["▼ down 20% ", null],
    ["no change, 0% ", null],
    ["new", null],
  ]);
  expect(all(".stat a").map((a) => a.textContent)).toEqual(["D"]);
  wait.value = true;
  expect([
    all(".stat")[0].getAttribute("aria-busy"),
    all(".stat")[0].querySelectorAll(".skel").length,
    all(".stat")[0].textContent,
  ]).toEqual(["true", 2, "Refunds"]);
  stop();
});

test("StatCard: a value and a change that are functions follow what they read", () => {
  const n = signal(5),
    { $, stop } = make(() => (
      <StatCard label="A" value={() => n.value} change={() => n.value / 10} />
    ));
  n.value = -2;
  expect([$(".stat-value").textContent, $(".stat-change").textContent]).toEqual([
    "-2",
    "▼ down 20% ",
  ]);
  stop();
});

test("Card is named by its heading; Skeleton is silent unless it has a label", () => {
  const { $, all, stop } = make(() => (
    <Card title="Orders" level={3}>
      <Skeleton lines={3} />
      <Skeleton height="80px" label="Loading" />
    </Card>
  ));
  expect([
    $("h3").id === $("section").getAttribute("aria-labelledby"),
    all(".skel i").length,
    all("[role=status]").map((x) => x.textContent),
  ]).toEqual([true, 4, ["Loading"]]);
  stop();
});

test("Tip: its words belong to the control; nothing to focus is said to be wrong", async () => {
  const { $, stop } = make(() => (
    <Tip id="why" text="Every hour">
      <Button>Refresh</Button>
    </Tip>
  ));
  await null;
  expect([
    $(".btn").getAttribute("aria-describedby"),
    $("#why").hidden,
    $("#why").getAttribute("role"),
  ]).toEqual(["why", true, "tooltip"]);
  stop();
  const said: string[] = [],
    was = console.error;
  console.error = (m: unknown) => {
    said.push(String(m));
  };
  try {
    make(() => (
      <Tip text="x">
        <b>plain</b>
      </Tip>
    ));
    await null;
  } finally {
    console.error = was;
  }
  expect(said.map((x) => x.slice(0, 60))).toEqual([
    "dicranum: <Tip> has nothing in it that takes the focus, so t",
  ]);
});

test("Shell: the longest address the path begins with is marked, / only for itself", () => {
  const path = signal("/orders/new?x=1");
  let outlet: HTMLElement | undefined;
  const { all, $, stop } = make(() => (
    <Shell
      name="S"
      path={() => path.value}
      outlet={(el) => {
        outlet = el;
      }}
      links={[
        { href: "/", label: "Home" },
        {
          title: "Sales",
          links: [
            { href: "/orders", label: "Orders" },
            { href: "/orders/new", label: "New" },
          ],
        },
      ]}
    />
  ));
  const on = () =>
    all("[aria-current]").map((a) => `${a.textContent} ${a.getAttribute("aria-current")}`);
  expect(on()).toEqual(["New page"]);
  path.value = "/orders/5";
  expect(on()).toEqual(["Orders true"]);
  path.value = "/ordersx";
  expect(on()).toEqual([]);
  path.value = "/";
  expect(on()).toEqual(["Home page"]);
  $(".shell-skip").click();
  expect([outlet === $("main"), document.activeElement === outlet]).toEqual([true, true]);
  stop();
});

test("drawn on a server, taken over in the browser", () => {
  const tab = signal("a"),
    open = signal(false);
  const Page = () => (
    <Shell name="S" path={() => "/"} links={[{ href: "/", label: "Home" }]}>
      <StatCard label="A" value="1" change={0.1} trend={[1, 2]} />
      <Tabs
        id="t"
        label="T"
        value={tab}
        items={[
          { value: "a", label: "A", panel: () => <p>one</p> },
          { value: "b", label: "B", panel: () => <p>two</p> },
        ]}
      />
      <Dialog id="d" open={open} title="D">
        {() => "x"}
      </Dialog>
    </Shell>
  );
  const el = document.createElement("div");
  el.innerHTML = renderToString(Page);
  document.body.replaceChildren(el);
  const main = el.querySelector("main");
  hydrate(el, Page);
  el.querySelectorAll<HTMLElement>("[role=tab]")[1].click();
  expect([
    el.querySelector("main") === main,
    el.querySelectorAll("[role=tabpanel]")[1].textContent,
  ]).toEqual([true, "two"]);
});

test("Card: without a title it has no heading and claims none", () => {
  const { $, stop } = make(() => (
    <Card>
      <p>x</p>
    </Card>
  ));
  expect([
    $(".card").hasAttribute("aria-labelledby"),
    !!$(".card-head"),
    $(".card p").textContent,
  ]).toEqual([false, false, "x"]);
  stop();
});

test("<LinkTabs>: links in a nav, the one on screen marked, an address that follows a signal", async () => {
  const q = signal("a"),
    now = signal("all");
  const { el, stop } = await draw(() => (
    <LinkTabs
      label="Lists"
      now={() => now.value}
      items={[
        { value: "all", label: "All", href: "/items" },
        { value: "new", label: "New", href: () => `/items?b=new&q=${q.value}` },
      ]}
    />
  ));
  const says = () =>
    [...el.querySelectorAll("a")].map((a) => [
      a.textContent,
      a.getAttribute("href"),
      a.getAttribute("aria-current"),
    ]);
  expect(el.querySelector("nav")!.getAttribute("aria-label")).toBe("Lists");
  expect(says()).toEqual([
    ["All", "/items", "page"],
    ["New", "/items?b=new&q=a", null],
  ]);
  q.value = "b";
  now.value = "new";
  expect(says()).toEqual([
    ["All", "/items", null],
    ["New", "/items?b=new&q=b", "page"],
  ]);
  stop();
});

test("<Chips>: one taken out hands the focus to the next, and the group is gone with the last", async () => {
  const list = signal(["a", "b", "c"]);
  const { el, stop } = await draw(() => (
    <Chips
      label="Picked"
      items={() => list.value.map((x) => ({ value: x, label: x.toUpperCase() }))}
      remove={(v) => {
        list.value = list.value.filter((x) => x !== v);
      }}
      clear={() => {
        list.value = [];
      }}
    />
  ));
  const buttons = () => [...el.querySelectorAll("button")],
    names = () => buttons().map((b) => b.getAttribute("aria-label") ?? b.textContent);
  expect(names()).toEqual(["Remove A", "Remove B", "Remove C", "Clear all"]);
  buttons()[1].click();
  expect([names(), document.activeElement!.getAttribute("aria-label")]).toEqual([
    ["Remove A", "Remove C", "Clear all"],
    "Remove C",
  ]);
  buttons()[2].click();
  expect([names(), el.querySelector<HTMLElement>("[role=group]")!.hidden]).toEqual([[], true]);
  stop();
});

test("<PageHead> names the browser's tab: with the site, live, not at all, and what it was once the page is left", async () => {
  document.title = "Shop";
  const n = signal(1);
  const a = await draw(() => <PageHead title="Orders" />);
  expect(document.title).toBe("Orders · Shop");
  const b = await draw(() => <PageHead title="Order" tabTitle={() => `Order ${n.value}`} />);
  a.stop();
  expect(document.title).toBe("Order 1 · Shop");
  n.value = 2;
  expect(document.title).toBe("Order 2 · Shop");
  const c = await draw(() => <PageHead title="A sample" tabTitle={false} />);
  c.stop();
  expect(document.title).toBe("Order 2 · Shop");
  b.stop();
  expect(document.title).toBe("Shop");
});
