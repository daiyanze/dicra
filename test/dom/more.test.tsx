/** Trees, orders, parts, tags, colours, time, codes. In happy-dom by bun test, in Chrome by test/chrome.ts; what is dragged is in test/chrome/more.tsx. */
import { afterAll, expect, test } from "bun:test";
import { GlobalRegistrator } from "@happy-dom/global-registrator";

GlobalRegistrator.register({ url: "http://localhost/" });
const {
  ColorField,
  hexColor,
  PieChart,
  QrCode,
  qrCode,
  readForm,
  render,
  signal,
  SortList,
  Split,
  TagsField,
  Timeline,
  Tree,
} = await import("../../src/index");
const { slice } = await import("../../src/components/pie");
const { renderToString } = await import("../../src/server");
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
const key = async (...keys: string[]) => {
  for (const k of keys) {
    document.activeElement!.dispatchEvent(
      new KeyboardEvent("keydown", { key: k, bubbles: true, cancelable: true }),
    );
    await wait();
  }
};
const at = () => document.activeElement!.getAttribute("aria-label");

test("Tree: the keys, what is asked for when it is opened, a failure and again", async () => {
  const chosen = signal("");
  let asked = 0,
    fail = true;
  const { all, $, stop } = await draw(() => (
    <Tree
      label="Files"
      value={chosen}
      items={[
        {
          id: "src",
          label: "src",
          items: [{ id: "themes", label: "themes", items: [{ id: "soft", label: "soft.css" }] }],
        },
        {
          id: "docs",
          label: "docs",
          items: async () => {
            asked++;
            await wait();
            if (fail) throw new Error("no");
            return [{ id: "a", label: "a.md" }];
          },
        },
        { id: "read", label: "README" },
      ]}
    />
  ));
  const seen = () =>
    all("[role=treeitem]")
      .filter((r) => !r.parentElement!.closest("[hidden]"))
      .map((r) => r.getAttribute("aria-label"));
  expect(seen()).toEqual(["src", "docs", "README"]);
  expect(all('[tabindex="0"]').length).toBe(1);
  $("[role=treeitem]").focus();
  await key("ArrowUp"); // the first one: it does not go round
  expect(at()).toBe("src");
  await key("ArrowRight", "ArrowRight");
  expect(at()).toBe("themes");
  await key("ArrowRight", "ArrowDown", "Enter");
  expect([at(), chosen.value]).toEqual(["soft.css", "soft"]);
  await key("ArrowLeft", "ArrowLeft", "ArrowLeft");
  expect(at()).toBe("src");
  expect(seen()).toEqual(["src", "themes", "docs", "README"]);
  await key("ArrowLeft", "r");
  expect(at()).toBe("README");
  await key("ArrowUp");
  expect([at(), asked]).toEqual(["docs", 0]);
  await key("ArrowRight");
  await wait(20);
  expect(asked).toBe(1);
  expect($(".tree-note").textContent).toContain("Could not load it.");
  fail = false;
  $(".tree-note button").click();
  await wait(20);
  expect(seen()).toEqual(["src", "docs", "a.md", "README"]);
  await key("ArrowRight", "Home", "End");
  expect(at()).toBe("README");
  stop();
});

test("Tree: closed from outside, the focus goes to the folder", async () => {
  const open = signal<readonly string[]>(["a", "b"]);
  const { $, stop } = await draw(() => (
    <Tree
      label="Files"
      open={open}
      items={[
        { id: "a", label: "a", items: [{ id: "b", label: "b", items: [{ id: "c", label: "c" }] }] },
      ]}
    />
  ));
  $("[data-id=c]").focus();
  open.value = [];
  await wait();
  expect(at()).toBe("a");
  // nothing to choose: a press anywhere on the row opens it
  $("[data-id=a] > .tree-row").click();
  expect(open.value).toEqual(["a"]);
  stop();
});

test("SortList: the arrow keys move a thing, and say where it is", async () => {
  const items = signal(["a", "b", "c"]),
    moves: string[] = [];
  const { all, $, stop } = await draw(() => (
    <SortList
      label="Steps"
      items={items}
      id={(s) => s}
      name={(s) => s}
      onMove={(a, b) => moves.push(`${a}>${b}`)}
    >
      {(s) => () => s.value}
    </SortList>
  ));
  const b = all("li")[1];
  b.querySelector("button")!.focus();
  await key("ArrowDown", "ArrowDown", "Home");
  expect(items.value).toEqual(["b", "a", "c"]);
  expect(all("li")[0] === b).toBe(true);
  expect(document.activeElement === b.querySelector("button")).toBe(true);
  expect(moves).toEqual(["1>2", "2>0"]);
  expect($("[role=status]").textContent).toBe("b is now 1 of 3");
  stop();
});

test("Split: the keys, and its ends", async () => {
  const share = signal(35);
  const { $, stop } = await draw(() => (
    <Split label="List and letter" at={share} start="a" end="b" min={20} max={60} />
  ));
  $("[role=separator]").focus();
  await key("ArrowRight");
  expect(share.value).toBe(37);
  await key("End", "ArrowRight");
  expect($("[role=separator]").getAttribute("aria-valuenow")).toBe("60");
  await key("Home");
  expect(share.value).toBe(20);
  stop();
});

test("TagsField: typed, pasted, taken back, turned away, and in a form", async () => {
  const tags = signal<string[]>(["gift"]);
  const { $, all, stop } = await draw(() => (
    <form>
      <TagsField
        label="Labels"
        name="labels"
        value={tags}
        max={4}
        check={(t) => t.includes("!") && "No !"}
      />
    </form>
  ));
  const input = $<HTMLInputElement>("input[type=text]");
  const type = (s: string) => {
    input.value = s;
    input.dispatchEvent(new Event("input", { bubbles: true }));
  };
  input.focus();
  type("urgent");
  expect(tags.value.length).toBe(1);
  await key("Enter");
  expect(tags.value).toEqual(["gift", "urgent"]);
  type(" paid, gift,");
  expect([tags.value.join(), input.value]).toEqual(["gift,urgent,paid", ""]);
  type("oh!");
  await key("Enter");
  expect([input.value, $("[role=status]").textContent]).toEqual(["oh!", "No !"]);
  type("a,b");
  expect([tags.value.length, input.value]).toEqual([4, "b"]);
  expect(readForm($<HTMLFormElement>("form")).labels).toEqual(["gift", "urgent", "paid", "a"]);
  type("");
  await key("Backspace");
  expect(tags.value.length).toBe(3);
  all(".chip button")[0].click();
  expect(tags.value).toEqual(["urgent", "paid"]);
  expect(document.activeElement === input).toBe(true);
  stop();
});

test("ColorField: typed short, picked, and one of a few", async () => {
  expect([hexColor("#1a9"), hexColor("1A9A4E"), hexColor("red")]).toEqual([
    "#11aa99",
    "#1a9a4e",
    null,
  ]);
  const c = signal("#3a7d44");
  const { $, all, stop } = await draw(() => (
    <ColorField label="Colour" value={c} swatches={["#3a7d44", "#a65d57"]} />
  ));
  const text = $<HTMLInputElement>("input[type=text]"),
    pick = $<HTMLInputElement>("input[type=color]");
  expect([text.value, pick.value]).toEqual(["#3a7d44", "#3a7d44"]);
  text.value = "F00";
  for (const e of ["input", "change"]) text.dispatchEvent(new Event(e, { bubbles: true }));
  expect([c.value, pick.value]).toEqual(["#ff0000", "#ff0000"]);
  pick.value = "#0000ff";
  pick.dispatchEvent(new Event("input", { bubbles: true }));
  expect([c.value, text.value]).toEqual(["#0000ff", "#0000ff"]);
  all(".swatches button")[1].click();
  expect(c.value).toBe("#a65d57");
  expect(all(".swatches button").map((b) => b.getAttribute("aria-pressed"))).toEqual([
    "false",
    "true",
  ]);
  stop();
});

test("PieChart: the numbers beside it, one part, none, and what is no part", async () => {
  const data = signal([
    { name: "Shop", value: 3 },
    { name: "Web", value: 1 },
  ]);
  const { all, $, stop } = await draw(() => (
    <PieChart ring label="Sales" data={() => data.value} />
  ));
  expect(all("tr").map((r) => r.textContent)).toEqual(["Shop375%", "Web125%"]);
  expect($(".pie-sum").textContent).toBe("4");
  data.value = [{ name: "Shop", value: 5 }];
  expect(all(".pie-part").length).toBe(1);
  data.value = [{ name: "Shop", value: 0 }];
  expect([all(".pie-part").length, all(".pie-none").length]).toEqual([0, 1]);
  stop();
  // a quarter from the top, clockwise
  expect(slice(0, 0.25, 0)).toBe(
    "M0.000 -49.000A49 49 0 0 1 49.000 0.000L0 0Z".replace(" 0.000L", " -0.000L"),
  );
  let said = "";
  try {
    render(document.createElement("div"), () => (
      <PieChart label="Sales" data={[{ name: "Loss", value: -1 }]} />
    ));
  } catch (e) {
    said = String(e);
  }
  expect(said).toContain("less than nothing");
});

test("qrCode: squares another reader read (jsQR), and too much text", () => {
  const rows = (t: string) =>
    qrCode(t)
      .map((r) => r.map((x) => (x ? "#" : ".")).join(""))
      .join("\n");
  const hash = (s: string) => {
    let h = 7;
    for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    return h;
  };
  expect(rows("A").split("\n").length).toBe(21);
  expect(rows("A").startsWith("#######.")).toBe(true);
  expect(
    ["A", "https://dicranum.dev/orders/1042", "你好，世界 🌿", "x7q".repeat(100)].map((t) =>
      hash(rows(t)),
    ),
  ).toEqual([2957767887, 1162148134, 2999098283, 3187323287]);
  expect(qrCode("x".repeat(2331)).length).toBe(177);
  let said = "";
  try {
    qrCode("x".repeat(2332));
  } catch (e) {
    said = String(e);
  }
  expect(said).toContain("2331 bytes");
});

test("they are drawn on a server", async () => {
  const html = await renderToString(() => (
    <>
      <Tree
        label="Files"
        open={signal<readonly string[]>(["a"])}
        items={[{ id: "a", label: "a", items: [{ id: "b", label: "b" }] }]}
      />
      <SortList label="Steps" items={signal(["one"])} id={(s) => s} name={(s) => s}>
        {(s) => () => s.value}
      </SortList>
      <TagsField id="t" label="Labels" value={signal(["gift"])} />
      <ColorField id="c" label="Colour" value={signal("#123456")} />
      <Timeline items={[{ title: "Sent", time: "2 Dec" }]} />
      <QrCode label="This page" text="A" />
      <PieChart label="Sales" data={[{ name: "Shop", value: 3 }]} />
    </>
  ));
  for (const x of ['data-id="b"', "Move one, 1 of 1", "gift", "#123456", "Sent", "<path", "100%"])
    expect(html).toContain(x);
});
