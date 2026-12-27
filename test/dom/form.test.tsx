/** Forms with their fields, what stands round the data, data that follows signals. In happy-dom by bun test, in Chrome by test/chrome.ts. */
import { afterAll, expect, test } from "bun:test";
import { GlobalRegistrator } from "@happy-dom/global-registrator";

GlobalRegistrator.register({ url: "http://localhost/" });
const { action, Badge, Check, Facts, Field, Form, liveData, PageHead, render, signal } =
  await import("../../src/index");
type Child = import("../../src/index").Child;
type Values = import("../../src/index").Values;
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
  const type = (s: string, v: string) => {
    const f = $(s);
    f.value = v;
    f.dispatchEvent(new Event("input", { bubbles: true }));
  };
  return {
    el,
    stop,
    $,
    type,
    send: async () => {
      $("form").dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
      await wait();
    },
  };
}

test("Form: filled at first, checked, sent as values, a refusal in words, changed until it is saved", async () => {
  const sent: Values[] = [],
    changed = signal(false);
  const save = action(async (v: Values) => {
    if (v.name === "Taken") throw new Error("Another has that name.");
    sent.push(v);
  });
  const { $, type, send, stop } = await make(() => (
    <Form
      values={{ name: "Ada", tax: 10, plan: "b", open: true, note: "hi" }}
      action={save}
      changed={changed}
      rules={{ name: (v) => v === "no" && "Not that" }}
    >
      <Field name="name" label="Name" id="n" required hint="On receipts" />
      <Field name="tax" label="Tax" type="number" />
      <Field
        name="plan"
        label="Plan"
        options={[
          { value: "a", label: "A" },
          { value: "b", label: "B" },
        ]}
      />
      <Field name="note" label="Note" type="textarea" />
      <Check name="open" label="Open" toggle />
    </Form>
  ));
  const name = $("#n");
  expect([
    name.value,
    $("[name=tax]").value,
    $("select").value,
    $("textarea").value,
    $("[name=open]").checked,
    $("[name=open]").getAttribute("role"),
  ]).toEqual(["Ada", "10", "b", "hi", true, "switch"]);
  expect([
    $("label").getAttribute("for"),
    name.getAttribute("aria-describedby"),
    $("[type=submit]").textContent,
    changed.value,
  ]).toEqual(["n", "n-hint", "Save", false]);

  type("#n", "no");
  await send();
  const box = $("[data-error-for=name]");
  expect([
    changed.value,
    sent.length,
    box.textContent,
    name.getAttribute("aria-invalid"),
    name.getAttribute("aria-describedby"),
  ]).toEqual([true, 0, "Not that", "true", `${box.id} n-hint`]);
  type("#n", "Taken");
  expect([
    box.textContent,
    name.getAttribute("aria-invalid"),
    name.getAttribute("aria-describedby"),
  ]).toEqual(["", null, "n-hint"]);
  await send();
  expect([$("[role=alert]").textContent, changed.value]).toEqual(["Another has that name.", true]);
  type("#n", "Bo");
  await send();
  expect([sent, changed.value, !!$("[role=alert]")]).toEqual([
    [{ name: "Bo", tax: "10", plan: "b", note: "hi", open: true }],
    false,
    false,
  ]);
  stop();
});

test("a field without a name, or a checkbox as a field, is refused with the fix", () => {
  expect(() => <Field name="" label="A" />).toThrow('<Field label="A"> needs a name');
  expect(() => <Field name="a" label="A" type="checkbox" />).toThrow(
    'a checkbox is <Check name="a" label="A" />',
  );
});

test("PageHead, Facts, Badge", async () => {
  const { $, el, stop } = await make(() => (
    <>
      <PageHead title="Order 1" back={{ href: "/orders", label: "Orders" }} />
      <Facts
        items={[
          ["Items", 0],
          ["Note", null],
          ["State", <Badge tone="good">Paid</Badge>],
        ]}
      />
    </>
  ));
  expect([
    $("h1").textContent,
    $("a").getAttribute("href"),
    [...el.querySelectorAll("dd")].map((d) => d.textContent),
    $(".badge").dataset.tone,
  ]).toEqual(["Order 1", "/orders", ["0", "–", "Paid"], "good"]);
  stop();
});

test("liveData: reads again when its address changes, drops a late answer, keeps the old data through a failure", async () => {
  const id = signal(1),
    asked: string[] = [],
    answers: Record<string, (v: string | Error) => void> = {};
  const load = <T,>(url: string) => {
    asked.push(url);
    return new Promise<T>((ok, no) => {
      answers[url] = (v) => (v instanceof Error ? no(v) : ok(v as T));
    });
  };
  let live!: ReturnType<typeof liveData<string>>;
  const { stop } = await make(() => {
    live = liveData<string>(load, () => `/x/${id.value}`, "first");
    return <p />;
  });
  expect([asked, live.data.value, live.busy.value]).toEqual([[], "first", false]);
  id.value = 2;
  id.value = 3;
  expect([asked, live.busy.value]).toEqual([["/x/2", "/x/3"], true]);
  answers["/x/3"]("three");
  await wait();
  answers["/x/2"]("two");
  await wait();
  expect([live.data.value, live.busy.value]).toEqual(["three", false]);
  id.value = 4;
  answers["/x/4"](new Error("away"));
  await wait();
  expect([live.data.value, live.error.value?.message, live.busy.value]).toEqual([
    "three",
    "away",
    false,
  ]);
  live.reload();
  answers["/x/4"]("four");
  await wait();
  expect([live.data.value, live.error.value]).toEqual(["four", null]);
  stop();
  id.value = 5;
  expect(asked.length).toBe(4);
});
