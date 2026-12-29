/** dicranum/vue, in happy-dom by bun test and in Chrome by test/chrome.ts. examples/frameworks has a whole page with a template. */
import { afterAll, expect, test } from "bun:test";
import { GlobalRegistrator } from "@happy-dom/global-registrator";

GlobalRegistrator.register({ url: "http://localhost/" });
const { computed, createApp, defineComponent, h, reactive, onErrorCaptured, ref } = await import(
  "vue"
);
const ui = await import("../../src/vue");
await import("../../src/filters");
const { columnWidths, csvButton, groupRows } = await import("../../src/index");
type Filter = import("../../src/index").Filter;
type Component = import("vue").Component;
afterAll(async () => {
  await tick();
  await GlobalRegistrator.unregister();
});

const tick = () => new Promise((ok) => setTimeout(ok, 40));
/** The parts are typed for templates; h() takes them as any component. */
const draw = (c: unknown, props: object, slots?: object) =>
  h(c as Component, props, slots as never);
async function page(setup: () => () => unknown) {
  const el = document.createElement("div"),
    said: string[] = [],
    quiet = console.warn;
  document.body.append(el);
  console.warn = (...a: unknown[]) => {
    said.push(String(a[0]));
  };
  const app = createApp({ setup });
  app.mount(el);
  await tick();
  return {
    el,
    said,
    $: <E extends HTMLElement = HTMLElement>(s: string) => el.querySelector<E>(s)!,
    $$: (s: string) => [...el.querySelectorAll<HTMLElement>(s)],
    click: async (s: string) => {
      el.querySelector<HTMLElement>(s)!.click();
      await tick();
    },
    type: async (s: string, text: string) => {
      const i = el.querySelector<HTMLInputElement>(s)!;
      i.value = text;
      i.dispatchEvent(new Event("input", { bubbles: true }));
      await tick();
    },
    end: () => {
      app.unmount();
      el.remove();
      console.warn = quiet;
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

test("vue: a table follows rows changed in place, its slots, and v-model:selected; it stays the same one", async () => {
  const s = reactive({
      rows: ROWS.map((r) => ({ ...r })),
      picked: [] as Row[],
      unit: "$",
      bold: false,
      label: "Orders",
    }),
    heard: number[] = [];
  const p = await page(
    () => () =>
      draw(
        ui.DataTable,
        {
          label: s.label,
          rows: s.rows,
          rowKey: (r: Row) => r.id,
          columns: [
            { key: "name", label: "Name" },
            { key: "total", label: "Total", align: "end" },
          ],
          select: true,
          selected: s.picked,
          "onUpdate:selected": (v: Row[]) => {
            s.picked = v;
          },
          onSelect: (v: Row[]) => {
            heard.push(v.length);
          },
        },
        {
          ...(s.bold ? { "cell-name": (r: Row) => h("b", s.unit + r.name) } : {}),
          "cell-total": (r: Row) => h("i", s.unit + r.total),
          tools: () =>
            s.picked.length
              ? h(
                  "button",
                  {
                    onClick: () => {
                      s.picked = [];
                    },
                  },
                  `Drop ${s.picked.length}`,
                )
              : null,
          empty: () => h("em", "No orders."),
        },
      ),
  );
  expect(p.$$("tbody i").map((x) => x.textContent)).toEqual(["$3", "$5", "$4"]);
  const table = p.$(".tbl"),
    last = p.$$("tbody i")[2];
  // the first column stays in view by itself: a switch that is not given is not one that is off
  expect(table.dataset.pin === "false").toBe(false);
  s.unit = "€";
  s.rows[0].total = 9;
  await tick();
  expect(p.$$("tbody i").map((x) => x.textContent)).toEqual(["€9", "€5", "€4"]);
  expect(p.$$("tbody i")[2] === last && p.$(".tbl") === table).toBe(true);
  s.rows.push({ id: 4, name: "Di", total: 1 });
  await tick();
  expect(p.$$("tbody i").length).toBe(4);
  await p.click("tbody input");
  expect(s.picked.map((r) => r.id)).toEqual([1]);
  expect(heard).toEqual([1]);
  expect(p.$(".tbl-tools").textContent).toBe("Drop 1");
  await p.click(".tbl-tools button");
  expect(p.$<HTMLInputElement>("tbody input").checked).toBe(false);
  // a slot that comes later
  s.bold = true;
  await tick();
  expect(p.$("tbody b").textContent).toBe("€Ada");
  s.rows.length = 0;
  await tick();
  expect(p.$(".tbl-none em").textContent).toBe("No orders.");
  expect(p.said).toEqual([]);
  p.end();
});

test("vue: another page takes over the rows, and no cell keeps what the one before had", async () => {
  const Cell = defineComponent({
    props: { name: String },
    setup(props) {
      const n = ref(0);
      return () =>
        h("button", { class: "own", onClick: () => n.value++ }, `${props.name}:${n.value}`);
    },
  });
  const s = reactive({ rows: [...ROWS, { id: 4, name: "Di", total: 1 }].map((r) => ({ ...r })) });
  const p = await page(
    () => () =>
      draw(
        ui.DataTable,
        {
          label: "Orders",
          rows: s.rows,
          rowKey: "id",
          size: 2,
          columns: [
            { key: "name", label: "Name" },
            { key: "total", label: "Total" },
          ],
        },
        // words alone will do too
        {
          "cell-name": (r: Row) => h(Cell, { name: r.name }),
          "cell-total": (r: Row) => `${r.total} pcs`,
        },
      ),
  );
  const texts = () => p.$$("tbody tr").map((x) => x.textContent),
    turn = async (to: string) => {
      p.$$("button")
        .find((b) => b.textContent === to)!
        .click();
      await tick();
    },
    was = p.$$("tbody tr");
  await p.click(".own");
  expect(texts()).toEqual(["Ada:13 pcs", "Bo:05 pcs"]);
  // the same row with other data keeps its state
  s.rows[0].total = 9;
  await tick();
  expect(texts()).toEqual(["Ada:19 pcs", "Bo:05 pcs"]);
  await turn("Next");
  expect(texts()).toEqual(["Cy:04 pcs", "Di:01 pcs"]);
  expect(p.$$("tbody tr").every((x, i) => x === was[i])).toBe(true);
  await turn("Previous");
  expect(texts()).toEqual(["Ada:09 pcs", "Bo:05 pcs"]);
  expect(p.said).toEqual([]);
  p.end();
});

test("vue: rows that open, with v-model:expanded and #detail", async () => {
  const s = reactive({ rows: ROWS.map((r) => ({ ...r })), open: [2] as (string | number)[] }),
    heard: (string | number)[][] = [];
  const p = await page(
    () => () =>
      draw(
        ui.DataTable,
        {
          label: "Orders",
          rows: s.rows,
          rowKey: (r: Row) => r.id,
          columns: [{ key: "name", label: "Name" }],
          expanded: s.open,
          "onUpdate:expanded": (v: (string | number)[]) => {
            s.open = v;
          },
          onExpand: (v: (string | number)[]) => {
            heard.push(v);
          },
        },
        { detail: (r: Row) => h("i", r.total) },
      ),
  );
  const under = () => p.$$(".tbl-detail i").map((x) => x.textContent),
    first = p.$(".tbl-detail i");
  expect(under()).toEqual(["5"]);
  s.rows[1].total = 6;
  await tick();
  expect([under(), p.$(".tbl-detail i") === first]).toEqual([["6"], true]);
  await p.click(".tbl-more button");
  expect([under(), [...s.open], heard]).toEqual([["3", "6"], [2, 1], [[2, 1]]]);
  // changed in place
  s.open.splice(0, 1);
  await tick();
  expect(under()).toEqual(["3"]);
  expect(p.said).toEqual([]);
  p.end();
});

test("vue: rows under rows, with v-model:branches", async () => {
  const s = reactive({
      rows: [{ id: "b", name: "Books", items: [{ id: "n", name: "Novels" }] }],
      open: [] as (string | number)[],
    }),
    heard: (string | number)[][] = [];
  const p = await page(
    () => () =>
      draw(ui.DataTable, {
        label: "Goods",
        rows: s.rows,
        rowKey: (r: { id: string }) => r.id,
        columns: [{ key: "name", label: "Name" }],
        tree: { children: "items" },
        branches: s.open,
        "onUpdate:branches": (v: (string | number)[]) => {
          s.open = v;
        },
        onBranch: (v: (string | number)[]) => {
          heard.push(v);
        },
      }),
  );
  const names = () => p.$$("tbody .tbl-twig > div").map((x) => x.textContent);
  await p.click(".tbl-twig button");
  expect([names(), [...s.open], heard]).toEqual([["Books", "Novels"], ["b"], [["b"]]]);
  // changed in place
  s.rows[0].items.push({ id: "t", name: "Atlases" });
  await tick();
  expect(names()).toEqual(["Books", "Novels", "Atlases"]);
  expect(p.said).toEqual([]);
  p.end();
});

test("vue: the fields with v-model, also changed in place, their slot, charts and chips", async () => {
  const s = reactive({
      text: {} as Filter,
      kind: { in: ["a"] } as { in: string[] },
      who: "",
      chips: [
        { value: 1, label: "One" },
        { value: 2, label: "Two" },
      ],
    }),
    rows = ref<Row[]>(),
    data = computed(() => rows.value?.filter((r) => r.total > 3));
  const p = await page(() => () => [
    draw(ui.TextFilter, {
      id: "text",
      label: "Name",
      modelValue: s.text,
      "onUpdate:modelValue": (v: Filter) => {
        s.text = v;
      },
    }),
    draw(
      ui.MultiSelect,
      {
        id: "kind",
        label: "Kind",
        modelValue: s.kind,
        "onUpdate:modelValue": (v: { in: string[] }) => {
          s.kind = v;
        },
        items: [
          { value: "a", label: "Apple" },
          { value: "b", label: "Bean" },
        ],
      },
      { option: (i: { label: string }) => h("i", `${i.label}!`) },
    ),
    draw(ui.Autocomplete, {
      id: "who",
      label: "Who",
      modelValue: s.who,
      "onUpdate:modelValue": (v: string) => {
        s.who = v;
      },
      items: [{ value: "1", label: "Ada" }],
    }),
    draw(ui.BarChart, {
      label: "Bars",
      data: data.value,
      x: "name",
      series: [{ key: "total", label: "Total" }],
    }),
    draw(ui.Chips, {
      items: s.chips,
      onRemove: (v: number) => {
        s.chips = s.chips.filter((c) => c.value !== v);
      },
    }),
  ]);
  await p.type("#text", "ad");
  expect(s.text).toEqual({ text: "ad" });
  s.text.text = "bo";
  s.kind.in.push("b");
  await tick();
  expect(p.$<HTMLInputElement>("#text").value).toBe("bo");
  expect(p.$("#kind").textContent).toBe("Apple +1");
  await p.click("#kind");
  expect(p.$$("#kind-list i").map((x) => x.textContent)).toEqual(["Apple!", "Bean!"]);
  s.who = "1";
  await tick();
  expect(p.$<HTMLInputElement>("#who").value).toBe("Ada");
  expect(p.$$(".cht-none").length).toBe(1);
  rows.value = ROWS;
  await tick();
  expect(p.$$(".cht-bar").length).toBe(2);
  // nobody listens to @clear: no button for it
  expect(p.$$(".chips-all").length).toBe(0);
  await p.click(".chip button");
  expect(s.chips.map((c) => c.value)).toEqual([2]);
  expect(p.said).toEqual([]);
  p.end();
});

test("vue: an error in a dicranum part reaches onErrorCaptured, and all ends with the page", async () => {
  let said = "";
  const Bad = ui.toVue(
      (q: { broken: boolean }) => [
        () => {
          if (q.broken) throw new Error("It broke.");
          return "whole";
        },
      ],
      { props: { broken: Boolean } },
    ),
    broken = ref(false);
  const p = await page(() => {
    onErrorCaptured((e) => {
      said = e.message;
      return false;
    });
    return () => (said ? said : h(Bad, { broken: broken.value }));
  });
  expect(p.el.textContent).toBe("whole");
  broken.value = true;
  await tick();
  expect(said).toBe("It broke.");
  p.end();
});

test("vue: a field in a form: @blur, aria-invalid, disabled, and the focus by a template ref", async () => {
  const s = reactive({ wrong: false, off: false }),
    field = ref<{ focus: () => void } | null>(null);
  let left = 0;
  const p = await page(() => () => [
    draw(ui.TextFilter, {
      ref: field,
      id: "text",
      label: "Name",
      disabled: s.off,
      "aria-invalid": s.wrong,
      onBlur: () => {
        left++;
      },
    }),
    draw("button", { id: "after" }),
  ]);
  const input = p.$("#text");
  field.value!.focus();
  expect(document.activeElement === input).toBe(true);
  p.$("#after").focus();
  expect(left).toBe(1);
  s.wrong = s.off = true;
  await tick();
  expect([input.getAttribute("aria-invalid"), input.matches(":disabled")]).toEqual(["true", true]);
  expect(p.said).toEqual([]);
  p.end();
});

test("vue: groups with sums, the extras, and the bar of the picked rows with its slot and @clear", async () => {
  const s = reactive({ rows: ROWS.map((r) => ({ ...r })), picked: [] as Row[] });
  const p = await page(() => () => [
    draw(ui.DataTable, {
      label: "Orders",
      rows: s.rows,
      rowKey: "id",
      columns: [
        { key: "name", label: "Name" },
        { key: "total", label: "Total" },
      ],
      select: true,
      selected: s.picked,
      "onUpdate:selected": (v: Row[]) => {
        s.picked = v;
      },
      groupBy: groupRows("name", { sums: { total: "sum" } }),
      extras: [columnWidths(), csvButton()],
    }),
    draw(
      ui.PickedBar,
      {
        count: s.picked.length,
        onClear: () => {
          s.picked = [];
        },
      },
      { default: () => h("b", `Ship ${s.picked.length}`) },
    ),
  ]);
  expect(p.$$(".tbl-group td").map((x) => x.textContent)).toEqual(["3", "5", "4"]);
  s.rows[0].total = 8;
  await tick();
  expect(p.$(".tbl-group td").textContent).toBe("8");
  expect(p.$$(".tbl-grip").length).toBe(2);
  await p.click("tbody input");
  expect(p.$(".picked-bar b").textContent).toBe("Ship 1");
  await p.click(".picked-clear");
  expect(s.picked).toEqual([]);
  expect(p.$(".picked-bar") === null).toBe(true);
  p.end();
});
