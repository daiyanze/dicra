/** The trial of examples/react: dicra in React and React in dicra. Run in happy-dom by bun test, and in Chrome by test/chrome.ts. */
import { afterAll, expect, test } from "bun:test";
import { GlobalRegistrator } from "@happy-dom/global-registrator";

GlobalRegistrator.register({ url: "http://localhost/" });
const { Catch, onCleanup, render, signal } = await import("../../src/index");
const { ReactPart, toReact } = await import("../../examples/react/bridge");
const { Component, createElement: h, StrictMode, useEffect, useState } = await import("react");
const { createRoot } = await import("react-dom/client");
type ReactNode = import("react").ReactNode;
// React looks at window once more after its last work
afterAll(async () => { await tick(); await GlobalRegistrator.unregister(); });

const box = () => { const el = document.createElement("div"); document.body.append(el); return el; };
const tick = () => new Promise((ok) => setTimeout(ok, 30));
const click = (el: Element | null) => el!.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));

test("dicra in React: new props change only what reads them, handlers see the newest state, and it ends with the React part", async () => {
  let runs = 0, ended = 0, effects = 0;
  const outside = signal(0);
  const Part = toReact<{ rows: string[]; note?: string; onHit: () => void }>((props) => {
    runs++;
    onCleanup(() => { ended++; });
    outside.subscribe(() => { effects++; });
    return <section><input /><button onClick={props.onHit}>hit</button><ul>{() => props.rows.map((r) => <li>{r}</li>)}</ul><i>{() => props.note}</i></section>;
  });
  let setN!: (n: number) => void, setShown!: (on: boolean) => void, hits = "";
  const App = () => {
    const [n, set] = useState(1), [shown, show] = useState(true);
    setN = set; setShown = show;
    return shown ? h(Part, { rows: Array.from({ length: n }, (_, i) => `row ${i}`), ...(n > 1 ? { note: "more" } : {}), onHit: () => { hits += n; } }) : null;
  };
  const el = box(), root = createRoot(el);
  root.render(h(StrictMode, null, h(App)));
  await tick();
  // StrictMode puts it there, takes it away and puts it there again: one is left
  expect(runs - ended).toBe(1);
  expect(el.querySelectorAll("section").length).toBe(1);
  const input = el.querySelector("input"), before = runs;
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

test("dicra in React: an error, also a later one in an effect, reaches React's error boundary", async () => {
  class Boundary extends Component<{ children: ReactNode }, { said: string }> {
    override state = { said: "" };
    static getDerivedStateFromError(e: Error) { return { said: e.message }; }
    override render() { return this.state.said || this.props.children; }
  }
  const bad = signal(false), quiet = console.error;
  const Part = toReact<{ now?: boolean }>((props) => { if (props.now) throw new Error("at once"); return <p>{() => { if (bad.value) throw new Error("later"); return "fine"; }}</p>; });
  const a = box(), b = box(), one = createRoot(a), two = createRoot(b);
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
  } finally { console.error = quiet; }
  one.unmount(); two.unmount();
});

test("React in dicra: a signal gives new props and React keeps its state, events come out, and it ends with the dicra part", async () => {
  let ended = 0, outer = 0;
  const Counter = (p: { name: string; onCount: (n: number) => void }) => {
    const [n, set] = useState(0);
    useEffect(() => () => { ended++; }, []);
    return h("button", { onClick: () => { set(n + 1); p.onCount(n + 1); } }, `${p.name} ${n}`);
  };
  const name = signal("a"), count = signal(0), shown = signal(true), el = box();
  const stop = render(el, () => <div onClick={() => { outer++; }}>{() => shown.value && <ReactPart of={Counter} props={() => ({ name: name.value, onCount: (n: number) => { count.value = n; } })} />}<b>{() => count.value}</b></div>);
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

test("React in dicra: a field held by a signal keeps what is typed and its caret, and an error reaches <Catch>", async () => {
  const text = signal("abc"), el = box();
  const Field = (p: { value: string; onText: (s: string) => void }) => {
    if (p.value === "boom") throw new Error("no field");
    return h("input", { value: p.value, onChange: (e: { target: { value: string } }) => p.onText(e.target.value) });
  };
  const stop = render(el, () => <Catch fallback={(e) => <p>{(e as Error).message}</p>}>{() => <ReactPart of={Field} props={() => ({ value: text.value, onText: (s: string) => { text.value = s.replace(/\d/g, ""); } })} />}</Catch>);
  await tick();
  const input = el.querySelector("input")!, set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;
  const type = (s: string, caret: number) => { set.call(input, s); input.setSelectionRange(caret, caret); input.dispatchEvent(new Event("input", { bubbles: true })); };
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
  const said: unknown[] = [], tell = console.error;
  let ended = 0;
  console.error = (...a: unknown[]) => { said.push(a[0]); };
  try {
    const Inner = (p: { text: string }) => { useEffect(() => () => { ended++; }, []); return h("b", null, p.text); };
    const Middle = toReact<{ text: string }>((props) => <p><ReactPart of={Inner} props={() => ({ text: props.text })} /></p>);
    const el = box(), root = createRoot(el);
    root.render(h(Middle, { text: "one" }));
    await tick();
    root.render(h(Middle, { text: "two" }));
    await tick();
    expect(el.textContent).toBe("two");
    root.unmount();
    await tick();
    expect(ended).toBe(1);
  } finally { console.error = tell; }
  expect(said.map(String)).toEqual([]);
});
