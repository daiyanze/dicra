/** What is made for a phone: what it says and does without a finger. In happy-dom by bun test, in Chrome by test/chrome.ts; the finger is in test/chrome/touch.tsx. */
import { afterAll, expect, test } from "bun:test";
import { GlobalRegistrator } from "@happy-dom/global-registrator";

GlobalRegistrator.register({ url: "http://localhost/" });
const {
  Carousel,
  choose,
  Item,
  Keypad,
  List,
  LoadMore,
  NavBar,
  PullRefresh,
  render,
  Screen,
  signal,
  SwipeActions,
  TabBar,
  Wheel,
} = await import("../../src/index");
const { renderToString } = await import("../../src/server");
const { buzz, startWebview } = await import("../../src/webview");
type Child = import("../../src/index").Child;
afterAll(async () => {
  await GlobalRegistrator.unregister();
});

const wait = (ms = 5) => new Promise((ok) => setTimeout(ok, ms));
async function draw(what: () => Child) {
  const el = document.createElement("div");
  document.body.replaceChildren(el);
  const stop = render(el, what);
  await wait();
  return {
    el,
    stop,
    $: <E extends HTMLElement = HTMLElement>(s: string) => el.querySelector<E>(s)!,
    all: <E extends HTMLElement = HTMLElement>(s: string) => [...el.querySelectorAll<E>(s)],
  };
}

test("TabBar marks the place the path is in, NavBar has a way back", async () => {
  const path = signal("/orders/5?x=1");
  let went = 0;
  const { all, $, stop } = await draw(() => (
    <Screen
      foot={
        <TabBar
          path={() => path.value}
          links={[
            { href: "/", label: "Today" },
            { href: "/orders", label: "Orders", badge: 3 },
          ]}
        />
      }
    >
      <NavBar title="Order 5" back={() => went++} />
    </Screen>
  ));
  const now = () => all(".tabbar a").map((a) => a.getAttribute("aria-current"));
  expect(now()).toEqual([null, "true"]);
  path.value = "/orders";
  expect(now()).toEqual([null, "page"]);
  path.value = "/";
  expect(now()).toEqual(["page", null]);
  expect($(".navbar button").getAttribute("aria-label")).toBe("Back");
  $(".navbar button").click();
  expect(went).toBe(1);
  stop();
});

test("Keypad: a sum, and a PIN", async () => {
  const sum = signal(""),
    pin = signal("");
  let done = 0;
  const { all, stop } = await draw(() => (
    <>
      <Keypad label="Sum" value={sum} decimals={2} onDone={() => done++} />
      <Keypad label="PIN" value={pin} code length={4} />
    </>
  ));
  const [a, b] = all(".pad");
  const press = (pad: HTMLElement, keys: string) => {
    for (const k of keys)
      [...pad.querySelectorAll("button")]
        .find((x) => (k === "<" ? x.hasAttribute("aria-label") : x.textContent === k))!
        .click();
  };
  press(a, "0");
  press(a, "42.505"); // the third sign after the point is not taken, nor is a second point
  press(a, ".");
  expect(sum.value).toBe("42.50");
  press(a, "<<<");
  expect(sum.value).toBe("42");
  sum.value = "";
  press(a, ".5");
  expect(sum.value).toBe("0.5");
  press(b, "00123");
  expect(pin.value).toBe("0012");
  b.dispatchEvent(new KeyboardEvent("keydown", { key: "Backspace", bubbles: true }));
  b.dispatchEvent(new KeyboardEvent("keydown", { key: "9", bubbles: true }));
  expect(pin.value).toBe("0019");
  [...a.querySelectorAll("button")].at(-1)!.click();
  expect(done).toBe(1);
  stop();
});

test("Wheel: the keys, and a value its row no longer has", async () => {
  const day = signal("31"),
    n = signal(31);
  const { all, $, stop } = await draw(() => (
    <Wheel
      label="Day"
      value={day}
      options={() =>
        Array.from({ length: n.value }, (_, i) => ({ value: `${i + 1}`, label: `${i + 1}` }))
      }
    />
  ));
  const wheel = $(".wheel"),
    key = (k: string) => wheel.dispatchEvent(new KeyboardEvent("keydown", { key: k }));
  const on = () => document.getElementById(wheel.getAttribute("aria-activedescendant")!)!;
  expect(on().textContent).toBe("31");
  n.value = 28;
  await wait();
  expect(day.value).toBe("28");
  expect(on().textContent).toBe("28");
  key("ArrowDown"); // the last one: it does not go round
  expect(day.value).toBe("28");
  key("ArrowUp");
  expect(day.value).toBe("27");
  key("Home");
  expect(day.value).toBe("1");
  expect(all("[aria-selected=true]").map((x) => x.textContent)).toEqual(["1"]);
  stop();
});

test("LoadMore: by its button, a failure and again, and the end", async () => {
  const n = signal(1);
  let fail = true;
  const was = globalThis.IntersectionObserver;
  (globalThis as { IntersectionObserver?: unknown }).IntersectionObserver = undefined;
  const { $, el, stop } = await draw(() => (
    <LoadMore
      more={() => n.value < 2}
      load={async () => {
        await wait();
        if (fail) throw new Error("no");
        n.value++;
      }}
    />
  ));
  $("button").click();
  expect(!!$("[role=status]")).toBe(true);
  await wait(20);
  expect($("[role=alert]").textContent).toContain("Could not load more.");
  fail = false;
  $("button").click();
  await wait(20);
  expect(el.textContent).toBe("That is all.");
  stop();
  globalThis.IntersectionObserver = was;
});

test("choose: what was pressed, or nothing", async () => {
  await draw(() => null);
  const ask = () =>
    choose({
      title: "Photo",
      items: [
        { label: "Take one", value: 1 },
        { label: "Remove", value: 2, danger: true },
      ],
    });
  const press = async (text: string) => {
    await wait();
    [...document.querySelectorAll<HTMLElement>("dialog button")]
      .find((b) => b.textContent === text)!
      .click();
  };
  let got = ask();
  await press("Remove");
  expect(await got).toBe(2);
  got = ask();
  await press("Cancel");
  expect(await got).toBe(undefined);
  expect(document.querySelectorAll("dialog").length).toBe(0);
});

test("PullRefresh and SwipeActions have a way without the finger", async () => {
  const did: string[] = [];
  let end!: () => void;
  const { $, all, stop } = await draw(() => (
    <PullRefresh
      run={() => {
        did.push("run");
        return new Promise<void>((ok) => {
          end = ok;
        });
      }}
    >
      <List>
        <Item
          title="One"
          swipe={<SwipeActions items={[{ label: "Delete", run: () => did.push("delete") }]} />}
        />
      </List>
    </PullRefresh>
  ));
  $(".pull-button button").click();
  $(".pull-button button").click(); // still at it
  expect(did).toEqual(["run"]);
  expect($(".pull").hasAttribute("data-busy")).toBe(true);
  end();
  await wait();
  expect($(".pull").hasAttribute("data-busy")).toBe(false);
  all("li > .swipe button")[0].click();
  expect(did).toEqual(["run", "delete"]);
  stop();
});

test("Carousel: its buttons and what it says", async () => {
  const at = signal(0);
  const { all, $, stop } = await draw(() => (
    <Carousel label="Hills" at={at} slides={["a", "b", "c"]} />
  ));
  const [back, next] = all<HTMLButtonElement>(".slides-foot button");
  expect([back.disabled, next.disabled]).toEqual([true, false]);
  next.click();
  next.click();
  expect(at.value).toBe(2);
  expect(next.disabled).toBe(true);
  expect($("[role=status]").textContent).toBe("3 of 3");
  expect(all("[aria-roledescription=slide]")[1].getAttribute("aria-label")).toBe("2 of 3");
  stop();
});

test("buzz: to the app, or the browser's own", () => {
  const sent: string[] = [],
    shaken: unknown[] = [];
  Object.defineProperty(navigator, "vibrate", {
    value: (x: unknown) => shaken.push(x),
    configurable: true,
  });
  buzz();
  expect(shaken).toEqual([10]);
  const stop = startWebview({ post: (t) => sent.push(t) });
  buzz("success");
  expect(sent.at(-1)).toBe('{"dicranum":"buzz","data":"success"}');
  expect(shaken.length).toBe(1);
  stop();
});

test("they are drawn on a server", async () => {
  const html = await renderToString(() => (
    <Screen foot={<TabBar path={() => "/"} links={[{ href: "/", label: "Today" }]} />}>
      <Keypad label="Sum" value={signal("")} />
      <Wheel id="w" label="Size" value={signal("a")} options={[{ value: "a", label: "A" }]} />
      <PullRefresh run={() => {}}>
        <LoadMore more={() => true} load={() => {}} />
      </PullRefresh>
      <Carousel label="Hills" slides={["a", "b"]} />
    </Screen>
  ));
  expect(html).toContain('aria-current="page"');
  expect(html).toContain("Load more");
});
