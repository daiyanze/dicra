/**
 * dicranum/react and dicranum/preact, the same page through both; React in dicranum (the trial of examples/react). In happy-dom by bun test and in Chrome by
 * test/chrome.ts. One file: React keeps the window it is loaded in.
 */
import { afterAll, expect, test } from "bun:test";
import { GlobalRegistrator } from "@happy-dom/global-registrator";

GlobalRegistrator.register({ url: "http://localhost/" });
const { Catch, columnWidths, csvButton, groupRows, onCleanup, render, signal } = await import(
  "../../src/index"
);
await import("../../src/filters");
const { ReactPart, toReact } = await import("../../examples/react/bridge");
const { Component, createElement: h, StrictMode, useEffect, useState } = await import("react");
const { createRoot } = await import("react-dom/client");
type ReactNode = import("react").ReactNode;
type Filter = import("../../src/index").Filter;
// React looks at window once more after its last work
afterAll(async () => {
  await tick();
  await GlobalRegistrator.unregister();
});

const box = () => {
  const el = document.createElement("div");
  document.body.append(el);
  return el;
};
const tick = () => new Promise((ok) => setTimeout(ok, 30));
const click = (el: Element | null) =>
  el!.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));

test("dicranum in React: new props change only what reads them, handlers see the newest state, and it ends with the React part", async () => {
  let runs = 0,
    ended = 0,
    effects = 0;
  const outside = signal(0);
  const Part = toReact<{ rows: string[]; note?: string; onHit: () => void }>((props) => {
    runs++;
    onCleanup(() => {
      ended++;
    });
    outside.subscribe(() => {
      effects++;
    });
    return (
      <section>
        <input />
        <button onClick={props.onHit}>hit</button>
        <ul>{() => props.rows.map((r) => <li>{r}</li>)}</ul>
        <i>{() => props.note}</i>
      </section>
    );
  });
  let setN!: (n: number) => void,
    setShown!: (on: boolean) => void,
    hits = "";
  const App = () => {
    const [n, set] = useState(1),
      [shown, show] = useState(true);
    setN = set;
    setShown = show;
    return shown
      ? h(Part, {
          rows: Array.from({ length: n }, (_, i) => `row ${i}`),
          ...(n > 1 ? { note: "more" } : {}),
          onHit: () => {
            hits += n;
          },
        })
      : null;
  };
  const el = box(),
    root = createRoot(el);
  root.render(h(StrictMode, null, h(App)));
  // StrictMode puts it there, takes it away and puts it there again, in Safari not always within a tick: one is left
  for (let i = 0; i < 50 && runs < 2; i++) await tick();
  expect(runs - ended).toBe(1);
  expect(el.querySelectorAll("section").length).toBe(1);
  const input = el.querySelector("input"),
    before = runs;
  setN(3);
  await tick();
  expect(el.querySelectorAll("li").length).toBe(3);
  expect(el.querySelector("i")!.textContent).toBe("more");
  expect(el.querySelector("input")).toBe(input);
  expect(runs).toBe(before);
  click(el.querySelector("button"));
  expect(hits).toBe("3");
  // a prop that is no longer given
  setN(1);
  await tick();
  expect(el.querySelector("i")!.textContent).toBe("");
  setShown(false);
  await tick();
  expect(el.innerHTML).toBe("");
  expect(runs).toBe(ended);
  effects = 0;
  outside.value++;
  expect(effects).toBe(0);
  root.unmount();
});

test("dicranum in React: an error, also a later one in an effect, reaches React's error boundary", async () => {
  class Boundary extends Component<{ children: ReactNode }, { said: string }> {
    override state = { said: "" };
    static getDerivedStateFromError(e: Error) {
      return { said: e.message };
    }
    override render() {
      return this.state.said || this.props.children;
    }
  }
  const bad = signal(false),
    quiet = console.error;
  const Part = toReact<{ now?: boolean }>((props) => {
    if (props.now) throw new Error("at once");
    return (
      <p>
        {() => {
          if (bad.value) throw new Error("later");
          return "fine";
        }}
      </p>
    );
  });
  const a = box(),
    b = box(),
    one = createRoot(a),
    two = createRoot(b);
  console.error = () => {};
  try {
    one.render(h(Boundary, null, h(Part, { now: true })));
    two.render(h(Boundary, null, h(Part, {})));
    await tick();
    expect(a.textContent).toBe("at once");
    expect(b.textContent).toBe("fine");
    bad.value = true;
    await tick();
    expect(b.textContent).toBe("later");
  } finally {
    console.error = quiet;
  }
  one.unmount();
  two.unmount();
});

test("React in dicranum: a signal gives new props and React keeps its state, events come out, and it ends with the dicranum part", async () => {
  let ended = 0,
    outer = 0;
  const Counter = (p: { name: string; onCount: (n: number) => void }) => {
    const [n, set] = useState(0);
    useEffect(
      () => () => {
        ended++;
      },
      [],
    );
    return h(
      "button",
      {
        onClick: () => {
          set(n + 1);
          p.onCount(n + 1);
        },
      },
      `${p.name} ${n}`,
    );
  };
  const name = signal("a"),
    count = signal(0),
    shown = signal(true),
    el = box();
  const stop = render(el, () => (
    <div
      onClick={() => {
        outer++;
      }}
    >
      {() =>
        shown.value && (
          <ReactPart
            of={Counter}
            props={() => ({
              name: name.value,
              onCount: (n: number) => {
                count.value = n;
              },
            })}
          />
        )
      }
      <b>{() => count.value}</b>
    </div>
  ));
  await tick();
  click(el.querySelector("button"));
  await tick();
  expect(el.textContent).toBe("a 11");
  expect(outer).toBe(1);
  name.value = "b";
  await tick();
  expect(el.querySelector("button")!.textContent).toBe("b 1");
  shown.value = false;
  await tick();
  expect(ended).toBe(1);
  expect(el.querySelector("button")).toBe(null);
  shown.value = true;
  await tick();
  expect(el.querySelector("button")!.textContent).toBe("b 0");
  stop();
  await tick();
  expect(ended).toBe(2);
});

test("React in dicranum: a field held by a signal keeps what is typed and its caret, and an error reaches <Catch>", async () => {
  const text = signal("abc"),
    el = box();
  const Field = (p: { value: string; onText: (s: string) => void }) => {
    if (p.value === "boom") throw new Error("no field");
    return h("input", {
      value: p.value,
      onChange: (e: { target: { value: string } }) => p.onText(e.target.value),
    });
  };
  const stop = render(el, () => (
    <Catch fallback={(e) => <p>{(e as Error).message}</p>}>
      {() => (
        <ReactPart
          of={Field}
          props={() => ({
            value: text.value,
            onText: (s: string) => {
              text.value = s.replace(/\d/g, "");
            },
          })}
        />
      )}
    </Catch>
  ));
  await tick();
  const input = el.querySelector("input")!,
    set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;
  const type = (s: string, caret: number) => {
    set.call(input, s);
    input.setSelectionRange(caret, caret);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  };
  type("aXbc", 2);
  expect(text.value).toBe("aXbc");
  await tick();
  expect(input.value).toBe("aXbc");
  expect(input.selectionStart).toBe(2);
  // the signal takes no digits: the field goes back to what it holds
  type("aXbc1", 5);
  await tick();
  expect(input.value).toBe("aXbc");
  text.value = "boom";
  await tick();
  expect(el.textContent).toBe("no field");
  stop();
});

test("one inside the other inside the other: all of it ends, without a word from React", async () => {
  const said: unknown[] = [],
    tell = console.error;
  let ended = 0;
  console.error = (...a: unknown[]) => {
    said.push(a[0]);
  };
  try {
    const Inner = (p: { text: string }) => {
      useEffect(
        () => () => {
          ended++;
        },
        [],
      );
      return h("b", null, p.text);
    };
    const Middle = toReact<{ text: string }>((props) => (
      <p>
        <ReactPart of={Inner} props={() => ({ text: props.text })} />
      </p>
    ));
    const el = box(),
      root = createRoot(el);
    root.render(h(Middle, { text: "one" }));
    await tick();
    root.render(h(Middle, { text: "two" }));
    await tick();
    expect(el.textContent).toBe("two");
    root.unmount();
    await tick();
    expect(ended).toBe(1);
  } finally {
    console.error = tell;
  }
  expect(said.map(String)).toEqual([]);
});

// ---------------------------------------------------------------- the components, in React and in Preact

const React = await import("react"),
  ofReact = await import("../../src/react");
const Preact = await import("preact"),
  PreactHooks = await import("preact/hooks"),
  ofPreact = await import("../../src/preact");
type Layer = typeof ofReact;
interface Framework {
  name: string;
  ui: Layer;
  h: typeof React.createElement;
  useState: typeof React.useState;
  draw: (el: HTMLElement, App: () => ReactNode) => () => void;
}
const FRAMEWORKS: Framework[] = [
  {
    name: "react",
    ui: ofReact,
    h: React.createElement,
    useState: React.useState,
    draw: (el, App) => {
      const root = createRoot(el);
      root.render(React.createElement(App));
      return () => root.unmount();
    },
  },
  {
    name: "preact",
    ui: ofPreact as unknown as Layer,
    h: Preact.createElement as unknown as typeof React.createElement,
    useState: PreactHooks.useState as typeof React.useState,
    draw: (el, App) => {
      Preact.render(Preact.createElement(App as never, null), el);
      return () => Preact.render(null, el);
    },
  },
];
/** A page whose state is one object: set() changes it from outside. */
async function page<S extends object>(
  f: Framework,
  first: S,
  view: (s: S, set: (part: Partial<S>) => void) => ReactNode,
) {
  const el = document.createElement("div");
  document.body.append(el);
  let now = first,
    again!: (n: number) => void,
    n = 0;
  const set = (part: Partial<S>) => {
    now = { ...now, ...part };
    again(++n);
  };
  const stop = f.draw(el, () => {
    again = f.useState(0)[1];
    return view(now, set);
  });
  await tick();
  return {
    el,
    $: <E extends HTMLElement = HTMLElement>(s: string) => el.querySelector<E>(s)!,
    $$: (s: string) => [...el.querySelectorAll<HTMLElement>(s)],
    state: () => now,
    set: async (part: Partial<S>) => {
      set(part);
      await tick();
    },
    click: async (s: string | HTMLElement) => {
      (typeof s === "string" ? el.querySelector<HTMLElement>(s)! : s).click();
      await tick();
    },
    type: async (s: string, text: string) => {
      const i = el.querySelector<HTMLInputElement>(s)!;
      i.value = text;
      i.dispatchEvent(new Event("input", { bubbles: true }));
      await tick();
    },
    end: () => {
      stop();
      el.remove();
    },
  };
}
interface Row {
  id: number;
  name: string;
  total: number;
}
const ROWS: Row[] = [
  { id: 1, name: "Ada", total: 3 },
  { id: 2, name: "Bo", total: 5 },
  { id: 3, name: "Cy", total: 4 },
];

for (const f of FRAMEWORKS) {
  const { ui, h } = f;

  test(`${f.name}: a table whose props are all written in the page stays the same one, and what the page draws in it follows`, async () => {
    const p = await page(
      f,
      {
        rows: undefined as Row[] | undefined,
        picked: [] as Row[],
        sums: false,
        label: "Orders",
        unit: "$",
      },
      (s, set) =>
        h(ui.DataTable<Row>, {
          label: s.label,
          rows: s.rows && [...s.rows],
          rowKey: (r) => r.id,
          sort: { key: "name", dir: "asc" },
          sizes: [10, 20],
          select: { label: (r) => `Pick ${r.name}` },
          columns: [
            { key: "name", label: "Name", filter: "text" },
            { key: "total", label: "Total", align: "end", cell: (r) => `$${r.total}` },
            { key: "x", label: "", sort: false, value: () => "" },
          ],
          cells: { x: (r) => h("i", null, `${s.unit}${r.name}`) },
          selected: s.picked,
          onSelect: (picked) => set({ picked }),
          tools:
            s.picked.length > 0 &&
            h(
              "button",
              { type: "button", onClick: () => set({ picked: [] }) },
              `Drop ${s.picked.length}`,
            ),
          banner: s.sums ? h("b", null, "Sums") : null,
          empty: h("em", null, "No orders."),
        }),
    );
    expect(p.$(".tbl").dataset.status).toBe("loading");
    await p.set({ rows: ROWS });
    expect(p.$$("tbody i").map((x) => x.textContent)).toEqual(["$Ada", "$Bo", "$Cy"]);
    const table = p.$(".tbl"),
      first = p.$("tbody i");
    await p.set({ unit: "€" });
    expect(first.textContent).toBe("€Ada");
    expect(p.$("tbody i") === first && p.$(".tbl") === table).toBe(true);

    expect(p.$("[aria-label='Pick Bo']") === null).toBe(false);
    await p.click("[aria-label='Pick Bo']");
    expect(p.state().picked).toEqual([ROWS[1]]);
    expect(p.$(".tbl-tools").textContent).toBe("Drop 1");
    await p.click(".tbl-tools button");
    expect(p.$<HTMLInputElement>("[aria-label='Pick Bo']").checked).toBe(false);
    expect(p.$(".tbl-tools").textContent).toBe("");
    await p.set({ picked: [ROWS[0]] });
    expect(p.$<HTMLInputElement>("[aria-label='Pick Ada']").checked).toBe(true);
    await p.set({ sums: true });
    expect(p.$(".tbl-banner b").textContent).toBe("Sums");
    expect(p.$(".tbl") === table).toBe(true);
    await p.set({ rows: [] });
    expect(p.$(".tbl-none em").textContent).toBe("No orders.");
    // another setting is another table, with the picked rows of the page
    await p.set({ label: "Sales", rows: ROWS });
    expect(p.$("[role=region]").getAttribute("aria-label")).toBe("Sales");
    expect(p.$<HTMLInputElement>("[aria-label='Pick Ada']").checked).toBe(true);
    p.end();
  });

  test(`${f.name}: groups with sums, the extras and the bar of the picked rows; settings written in the page keep the table`, async () => {
    const p = await page(f, { rows: ROWS, picked: [] as Row[], word: "Ship" }, (s, set) =>
      h(
        "section",
        null,
        h(ui.DataTable<Row>, {
          label: "Orders",
          rows: s.rows,
          rowKey: "id",
          columns: [
            { key: "name", label: "Name" },
            { key: "total", label: "Total", align: "end" },
          ],
          cells: { name: (r) => h("i", null, r.name) },
          select: true,
          selected: s.picked,
          onSelect: (picked) => set({ picked }),
          groupBy: groupRows((r: Row) => (r.total > 3 ? "much" : "little"), {
            sums: { total: "sum" },
          }),
          extras: [columnWidths(), csvButton({ name: "orders" })],
        }),
        h(
          ui.PickedBar,
          { count: s.picked.length, onClear: () => set({ picked: [] }) },
          h("button", { type: "button" }, `${s.word} ${s.picked.length}`),
        ),
      ),
    );
    const sums = () => p.$$(".tbl-group").map((x) => x.textContent!.replace(/\s+/g, " "));
    expect(sums()).toEqual(["little 1 rows3", "much 2 rows9"]);
    const table = p.$(".tbl");
    await p.click(".tbl-group button");
    expect(p.$$("tbody i").map((x) => x.textContent)).toEqual(["Bo", "Cy"]);
    expect(p.$$(".tbl-grip").length).toBe(2);
    expect(p.$$(".picked-bar").length).toBe(0);
    await p.click("tbody input");
    expect(p.$(".picked-bar div").textContent).toBe("Ship 1");
    await p.set({ word: "Send", rows: ROWS.map((r) => ({ ...r, total: r.total + 1 })) });
    expect(p.$(".picked-bar div").textContent).toBe("Send 1");
    expect(p.$(".tbl") === table).toBe(true);
    expect(sums()).toEqual(["much 3 rows15"]);
    await p.click(".picked-clear");
    expect(p.state().picked).toEqual([]);
    expect(p.$$(".picked-bar").length).toBe(0);
    p.end();
  });

  test(`${f.name}: the page holds which rows are open, and what it draws under them follows it`, async () => {
    const p = await page(
      f,
      { open: [2] as (string | number)[], unit: "$", more: true, rows: ROWS },
      (s, set) =>
        h(ui.DataTable<Row>, {
          label: "Orders",
          rows: s.rows,
          rowKey: (r) => r.id,
          columns: [{ key: "name", label: "Name" }],
          expand: { one: true, can: (r) => r.id !== 3, label: (r) => `More of ${r.name}` },
          expanded: s.open,
          onExpand: (open) => set({ open }),
          detail: s.more ? (r) => h("i", null, `${s.unit}${r.total}`) : undefined,
        }),
    );
    const under = () => p.$$(".tbl-detail i").map((x) => x.textContent),
      table = p.$(".tbl"),
      first = p.$(".tbl-detail i");
    expect(under()).toEqual(["$5"]);
    expect(p.$$(".tbl-more button").map((b) => b.getAttribute("aria-label"))).toEqual([
      "More of Ada",
      "More of Bo",
    ]);
    await p.set({ unit: "€", rows: ROWS.map((r) => (r.id === 2 ? { ...r, total: 6 } : r)) });
    expect([under(), p.$(".tbl-detail i") === first, p.$(".tbl") === table]).toEqual([
      ["€6"],
      true,
      true,
    ]);
    await p.click("[aria-label='More of Ada']");
    expect([under(), p.state().open]).toEqual([["€3"], [1]]);
    await p.set({ open: [] });
    expect(under()).toEqual([]);
    await p.set({ more: false });
    expect(p.$$(".tbl-more").length).toBe(0);
    p.end();
  });

  test(`${f.name}: rows under rows by the name of a field, and the page holds which are open`, async () => {
    type Part = { id: string; name: string; items?: Part[] };
    const rows: Part[] = [
      { id: "b", name: "Books", items: [{ id: "n", name: "Novels" }] },
      { id: "a", name: "Art" },
    ];
    const p = await page(f, { open: [] as (string | number)[], rows }, (s, set) =>
      h(ui.DataTable<Part>, {
        label: "Goods",
        rows: s.rows,
        rowKey: (r) => r.id,
        columns: [{ key: "name", label: "Name", group: "What it is" }],
        tree: { children: "items" },
        branches: s.open,
        onBranch: (open) => set({ open }),
      }),
    );
    const names = () => p.$$("tbody .tbl-twig > div").map((x) => x.textContent),
      table = p.$(".tbl");
    expect([names(), p.$(".tbl-groups th").textContent]).toEqual([["Books", "Art"], "What it is"]);
    await p.click("[aria-label='Rows under Books']");
    expect([names(), p.state().open]).toEqual([["Books", "Novels", "Art"], ["b"]]);
    await p.set({
      rows: [{ ...rows[0], items: [...rows[0].items!, { id: "t", name: "Atlases" }] }, rows[1]],
    });
    expect([names(), p.$(".tbl") === table]).toEqual([["Books", "Novels", "Atlases", "Art"], true]);
    await p.set({ open: [] });
    expect(names()).toEqual(["Books", "Art"]);
    p.end();
  });

  test(`${f.name}: a source is asked once however often the page is drawn, and again for another version`, async () => {
    let asked = 0;
    const p = await page(f, { version: 1, by: 1 }, (s) =>
      h(ui.DataTable<Row>, {
        label: "Orders",
        rowKey: (r) => r.id,
        columns: [{ key: "name", label: "Name" }],
        version: s.version,
        source: async () => {
          asked++;
          return { rows: [{ ...ROWS[0], name: `Ada ${s.by}` }], matched: 1, page: 1 };
        },
      }),
    );
    expect(p.$("table").textContent).toContain("Ada 1");
    await p.set({ by: 2 });
    expect(asked).toBe(1);
    await p.set({ version: 2 });
    expect(asked).toBe(2);
    expect(p.$("table").textContent).toContain("Ada 2");
    p.end();
  });

  test(`${f.name}: a form empties a field with undefined or null, says what is wrong, hears that it was left, and gives it the focus`, async () => {
    let left = 0;
    const handle: { current: { focus: () => void } | null } = { current: null };
    const p = await page(
      f,
      {
        kind: undefined as Filter | null | undefined,
        who: "Ada" as string | null | undefined,
        wrong: false,
      },
      (s, set) =>
        h(
          "div",
          null,
          h(ui.MultiSelect, {
            id: "kind",
            label: "Kind",
            value: s.kind,
            onChange: (kind) => set({ kind }),
            items: [{ value: "a", label: "Apple" }],
            "aria-invalid": s.wrong,
            onBlur: () => {
              left++;
            },
            ...(f.name === "react" && { ref: handle }),
          }),
          h(ui.Autocomplete, {
            id: "who",
            label: "Who",
            value: s.who,
            free: true,
            items: [],
            onChange: (who) => set({ who }),
          }),
        ),
    );
    const button = p.$("#kind");
    await p.click("#kind");
    await p.click("#kind-list [role=option]");
    expect([button.textContent, p.state().kind]).toEqual(["Apple", { in: ["a"] }]);
    p.$("#who").focus();
    expect(left).toBe(1);
    await p.set({ kind: undefined, who: null, wrong: true });
    expect([
      button.textContent,
      p.$<HTMLInputElement>("#who").value,
      button.getAttribute("aria-invalid"),
    ]).toEqual(["All", "", "true"]);
    // the same button all along
    expect(p.$("#kind") === button).toBe(true);
    if (f.name === "react") {
      handle.current!.focus();
      expect(document.activeElement === button).toBe(true);
    }
    p.end();
  });

  test(`${f.name}: the fields give and take their value, and keep it when they are drawn anew`, async () => {
    const p = await page(
      f,
      {
        text: {} as Filter,
        total: {} as Filter,
        day: {} as Filter,
        kind: {} as Filter,
        who: "",
        label: "Name",
      },
      (s, set) =>
        h(
          "div",
          null,
          h(ui.TextFilter, {
            id: "text",
            label: s.label,
            value: s.text,
            onChange: (text) => set({ text }),
          }),
          h(ui.NumberRange, {
            id: "total",
            label: "Total",
            value: s.total,
            onChange: (total) => set({ total }),
          }),
          h(ui.DateRange, {
            id: "day",
            label: "Day",
            value: s.day,
            onChange: (day) => set({ day }),
            words: { anyDate: "Whenever" },
          }),
          h(ui.MultiSelect, {
            id: "kind",
            label: "Kind",
            value: s.kind,
            onChange: (kind) => set({ kind }),
            items: [
              { value: "a", label: "Apple" },
              { value: "b", label: "Bean" },
            ],
            option: (i) => h("i", null, `${i.label}!`),
          }),
          h(ui.Autocomplete, {
            id: "who",
            label: "Who",
            value: s.who,
            onChange: (who) => set({ who }),
            pause: 0,
            search: async (t) =>
              [
                { value: "1", label: "Ada" },
                { value: "2", label: "Bo" },
              ].filter((x) => x.label.toLowerCase().startsWith(t)),
          }),
        ),
    );
    await p.type("#text", "ad");
    expect(p.state().text).toEqual({ text: "ad" });
    const field = p.$("#text");
    await p.set({ total: { min: 5 } });
    expect(p.$("#text") === field).toBe(true);
    expect(p.$<HTMLInputElement>(".fld-pair input").value).toBe("5");
    await p.set({ label: "Customer" });
    expect(p.$<HTMLInputElement>("#text").value).toBe("ad");
    expect(p.$("label").textContent).toBe("Customer");
    expect(p.$("#day").textContent).toBe("Whenever");
    await p.set({ day: { from: "2026-12-01" }, text: {} });
    expect(p.$("#day").textContent).toContain("2026");
    expect(p.$<HTMLInputElement>("#text").value).toBe("");
    await p.click("#kind");
    expect(p.$$("#kind-list i").map((x) => x.textContent)).toEqual(["Apple!", "Bean!"]);
    await p.click(p.$$("#kind-list [role=option]")[1]);
    expect(p.state().kind).toEqual({ in: ["b"] });
    expect(p.$("#kind").textContent).toBe("Bean");
    await p.type("#who", "a");
    await tick();
    await p.click("#who-list [role=option]");
    expect(p.state().who).toBe("1");
    expect(p.$<HTMLInputElement>("#who").value).toBe("Ada");
    p.end();
  });

  test(`${f.name}: a field without a value keeps its own, and tells also when it is emptied`, async () => {
    const said: Filter[] = [],
      p = await page(f, { n: 0 }, () =>
        h(ui.TextFilter, {
          id: "own",
          label: "Name",
          onChange: (v) => {
            said.push(v);
          },
        }),
      );
    await p.type("#own", "a");
    await p.set({ n: 1 });
    expect(p.$<HTMLInputElement>("#own").value).toBe("a");
    await p.type("#own", "");
    expect(said).toEqual([{ text: "a" }, {}]);
    p.end();
  });

  test(`${f.name}: charts and chips`, async () => {
    const p = await page(
      f,
      {
        rows: undefined as Row[] | undefined,
        unit: "$",
        chips: [
          { value: 1, label: "One" },
          { value: 2, label: "Two" },
        ],
      },
      (s, set) => {
        const all = { data: s.rows, x: "name" as const, format: (n: number) => `${s.unit}${n}` };
        return h(
          "div",
          null,
          h(ui.LineChart<Row>, {
            ...all,
            label: "Line",
            series: [{ key: (r) => r.total, label: "Total" }],
            smooth: true,
          }),
          h(ui.AreaChart<Row>, {
            ...all,
            label: "Area",
            series: [{ key: "total", label: "Total" }],
          }),
          h(ui.BarChart<Row>, {
            ...all,
            label: "Bars",
            series: [{ key: "total", label: "Total" }],
            across: true,
          }),
          h(ui.Sparkline, {
            label: "Spark",
            values: (s.rows ?? []).map((r) => r.total),
            format: all.format,
          }),
          h(ui.Chips, {
            items: s.chips,
            onRemove: (v) => set({ chips: s.chips.filter((c) => c.value !== v) }),
            onClear: () => set({ chips: [] }),
          }),
        );
      },
    );
    expect(p.$$(".cht-none").length).toBe(3);
    await p.set({ rows: ROWS });
    expect(p.$$(".cht-line, .cht-bar").length).toBe(6);
    expect(p.$(".spark").getAttribute("aria-label")).toContain("$5");
    const plot = p.$(".cht-plot");
    await p.set({ unit: "€" });
    expect(p.$(".spark").getAttribute("aria-label")).toContain("€5");
    expect(p.$("svg").textContent).toContain("€");
    expect(p.$(".cht-plot") === plot).toBe(true);
    await p.click(".chip button");
    expect(p.$$(".chip").map((c) => c.textContent)).toEqual(["Two×"]);
    p.end();
  });
}

for (const f of FRAMEWORKS)
  test(`${f.name}: another page takes over the rows, and no cell keeps what the one before had`, async () => {
    const { ui, h } = f;
    let ended = 0;
    const effectOf = f.name === "react" ? React.useEffect : PreactHooks.useEffect;
    const Cell = ({ name }: { name: string }) => {
      const [n, set] = f.useState(0);
      effectOf(
        () => () => {
          ended++;
        },
        [],
      );
      return h(
        "button",
        { className: "own", onClick: () => set(n + 1) },
        `${name}:${n}`,
        h("input"),
      );
    };
    const p = await page(f, { rows: [...ROWS, { id: 4, name: "Di", total: 1 }] }, (s) =>
      h(ui.DataTable<Row>, {
        label: "Orders",
        rows: s.rows,
        rowKey: "id",
        size: 2,
        columns: [
          { key: "name", label: "Name" },
          { key: "total", label: "Total" },
        ],
        cells: { name: (r) => h(Cell, { name: r.name }) },
      }),
    );
    const texts = () => p.$$("tbody tr").map((x) => x.textContent),
      turn = (to: string) => p.click(p.$$("button").find((b) => b.textContent === to)!),
      was = p.$$("tbody tr"),
      typed = () => p.$$("tbody input").map((i) => (i as HTMLInputElement).value);
    await p.click(".own");
    p.$<HTMLInputElement>("tbody input").value = "typed";
    expect(texts()).toEqual(["Ada:13", "Bo:05"]);
    // the same row with other data keeps its state
    await p.set({ rows: p.state().rows.map((r) => (r.id === 1 ? { ...r, total: 9 } : r)) });
    expect([texts(), typed(), ended]).toEqual([["Ada:19", "Bo:05"], ["typed", ""], 0]);
    await turn("Next");
    expect([texts(), typed(), ended]).toEqual([["Cy:04", "Di:01"], ["", ""], 2]);
    expect(p.$$("tbody tr").every((x, i) => x === was[i])).toBe(true);
    await turn("Previous");
    expect([texts(), typed(), ended]).toEqual([["Ada:09", "Bo:05"], ["", ""], 4]);
    p.end();
  });

test("dicranum/react: cells of rows that did not change are not drawn again, and a new page takes over the places of the old", async () => {
  const { DataTable } = await import("../../src/react");
  interface Item {
    id: number;
    name: string;
  }
  const all: Item[] = Array.from({ length: 30 }, (_, i) => ({ id: i, name: `n${i}` })),
    columns = [
      { key: "id", label: "Id" },
      { key: "name", label: "Name" },
    ],
    rowKey = (r: Item) => r.id;
  const drew: number[] = [],
    hit: string[] = [];
  const Cell = ({ row }: { row: Item }) => {
    const [n, set] = useState(0);
    return h(
      "button",
      {
        type: "button",
        onClick: () => {
          set(n + 1);
          hit.push(row.name);
        },
      },
      `${row.name}:${n}`,
    );
  };
  let setRows!: (rows: Item[]) => void;
  const cells = {
    name: (row: Item) => {
      drew.push(row.id);
      return h(Cell, { row });
    },
  };
  const App = () => {
    const [rows, set] = useState(all);
    setRows = set;
    return h(DataTable<Item>, { label: "Items", rows, columns, rowKey, size: 5, cells });
  };
  const el = box(),
    root = createRoot(el);
  root.render(h(StrictMode, null, h(App)));
  await tick();
  const texts = () => [...el.querySelectorAll("tbody td button")].map((b) => b.textContent),
    places = () => [...el.querySelectorAll("tbody td > span")],
    next = async () => {
      click([...el.querySelectorAll("button")].find((b) => b.textContent === "Next")!);
      await tick();
    };
  click(el.querySelector("tbody td button"));
  await tick();
  expect(texts()).toEqual(["n0:1", "n1:0", "n2:0", "n3:0", "n4:0"]);
  const first = places();
  await next();
  await next();
  // what a cell kept does not come along with the element
  expect(texts()).toEqual(["n10:0", "n11:0", "n12:0", "n13:0", "n14:0"]);
  expect(places().every((x) => first.includes(x))).toBe(true);
  hit.length = 0;
  click(el.querySelector("tbody td button"));
  await tick();
  expect(hit).toEqual(["n10"]);
  // one row changes: the page was drawn again, so each is asked once, and none a second time but the one
  const clicked = texts();
  expect(clicked[0]).toBe("n10:1");
  setRows(all.map((r) => (r.id === 11 ? { ...r, name: "new" } : r)));
  await tick();
  expect(texts()).toEqual(["n10:1", "new:0", "n12:0", "n13:0", "n14:0"]);
  // another order brings two other rows: those are drawn, the three that stay are not
  const byId = () => click([...el.querySelectorAll("button")].find((b) => b.textContent === "Id")!);
  setRows(all.slice(0, 7));
  await tick();
  byId();
  await tick();
  expect(texts()).toEqual(["n0:0", "n1:0", "n2:0", "n3:0", "n4:0"]);
  drew.length = 0;
  byId();
  await tick();
  expect(texts()).toEqual(["n6:0", "n5:0", "n4:0", "n3:0", "n2:0"]);
  expect([...new Set(drew)].sort()).toEqual([5, 6]);
  root.unmount();
  expect(el.innerHTML).toBe("");
});

test("a server's HTML is taken over once the file for it has come: the same elements, what changed meanwhile, the page's own cells; ended before that, nothing is drawn", async () => {
  const { DataTable } = await import("../../src/react");
  const table = await import("../../src/frameworks/parts");
  const { writePart } = await import("../../src/frameworks/core");
  const { renderToString } = await import("../../src/server");
  const { hydrateRoot } = await import("react-dom/client");
  interface Row {
    id: string;
    n: number;
  }
  const rows: Row[] = [
      { id: "a", n: 2 },
      { id: "b", n: 1 },
    ],
    columns = [
      { key: "id", label: "Id" },
      { key: "n", label: "N", type: "num" as const },
    ],
    cells = { n: (r: Row) => h("b", null, r.n) },
    props = { label: "Rows", rows, columns, rowKey: (r: Row) => r.id, cells };
  const written = `<div class="ui-part">${writePart(table.DataTable as never, props, renderToString)}</div>`;
  const page = () => {
    const el = box();
    el.innerHTML = written;
    return el;
  };
  const wrong: unknown[] = [],
    el = page(),
    had = el.querySelector("tbody tr");
  expect(had !== null).toBe(true);
  const root = hydrateRoot(el, h(DataTable<Row>, props), {
    onRecoverableError: (e) => wrong.push(e),
  });
  await tick();
  await tick();
  expect(wrong).toEqual([]);
  expect(el.querySelector("tbody tr")).toBe(had);
  expect([...el.querySelectorAll("tbody b")].map((b) => b.textContent)).toEqual(["2", "1"]);
  click([...el.querySelectorAll("thead button")].find((b) => b.textContent!.includes("N"))!);
  await tick();
  const order = [...el.querySelectorAll("tbody b")].map((b) => b.textContent);
  expect(order).toEqual(["1", "2"]);
  root.unmount();

  const { mountPart } = await import("../../src/frameworks/core");
  const host = { changed() {}, failed: (e: unknown) => wrong.push(e) };
  const late = page().firstElementChild!,
    row = late.querySelector("tbody tr"),
    part = mountPart(late, table.DataTable as never, props, host);
  part.set({ ...props, rows: [rows[0]!, { id: "c", n: 3 }] });
  const early = page().firstElementChild!;
  mountPart(early, table.DataTable as never, props, host).stop();
  await tick();
  expect(late.querySelector("tbody tr")).toBe(row);
  expect(late.querySelector("table")!.textContent).toContain("c");
  expect(early.childNodes.length).toBe(0);
  part.stop();
  expect(wrong).toEqual([]);
});
