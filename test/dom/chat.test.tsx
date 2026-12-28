/** The parts of a talk with a model: text that grows, steps, questions to a person, the field. In happy-dom by bun test, in Chrome by test/chrome.ts. */
import { afterAll, expect, test } from "bun:test";
import { GlobalRegistrator } from "@happy-dom/global-registrator";

GlobalRegistrator.register({ url: "http://localhost/" });
const {
  Approval,
  Chat,
  Composer,
  For,
  hydrate,
  Markdown,
  Message,
  render,
  signal,
  Sources,
  Suggestions,
  Thinking,
  ToolCall,
  toolState,
} = await import("../../src/index");
const { renderToString } = await import("../../src/server");
type Child = import("../../src/index").Child;
afterAll(async () => {
  await GlobalRegistrator.unregister();
});

const tick = (ms = 40) => new Promise((ok) => setTimeout(ok, ms));
async function draw(what: () => Child) {
  const el = document.createElement("div");
  document.body.replaceChildren(el);
  const stop = render(el, what);
  await tick(5);
  return {
    el,
    stop,
    $: <E extends HTMLElement = HTMLElement>(s: string) => el.querySelector<E>(s)!,
    all: <E extends HTMLElement = HTMLElement>(s: string) => [...el.querySelectorAll<E>(s)],
  };
}
const press = (el: Element, key: string, init: KeyboardEventInit = {}) =>
  el.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...init }));
const type = (el: HTMLTextAreaElement, text: string) => {
  el.value = text;
  el.dispatchEvent(new Event("input", { bubbles: true }));
};

test("Markdown: what is written stays the same elements while more comes, and the last words are there at once when it ends", async () => {
  const text = signal("First **one**.\n\nSec"),
    live = signal(true);
  const { all, $, stop } = await draw(() => (
    <Markdown text={() => text.value} live={() => live.value} />
  ));
  const [first] = all("p");
  expect(first.textContent).toBe("First one.");
  text.value += "ond\n\n- a\n- **b";
  await tick();
  expect(all("p")[0] === first).toBe(true);
  expect(all("li").map((x) => x.innerHTML)).toEqual(["a", "<strong>b</strong>"]);
  text.value += "**\n\nThe end";
  live.value = false;
  expect(all("p").at(-1)!.textContent).toBe("The end");
  text.value = "Another";
  expect($(".chat-text").textContent).toBe("Another");
  expect(all("p").length).toBe(1);
  stop();
});

test("Markdown: nothing a model writes runs or loads: HTML is text, a picture is a link, script addresses go nowhere", async () => {
  const { all, el, stop } = await draw(() => (
    <Markdown
      text={
        "# Big\n\n<img src=x onerror=alert(1)> ![chart](https://evil.example/x?d=secret) [a](javascript:alert(1)) [b](https://b.example) [c](/orders)\n\n<script>alert(1)</script> [1] [2] [3] `[1]`"
      }
      sources={[
        { title: 'Say "hi" <b>', url: "https://c.example/?a=1&b=2" },
        { title: "Own", url: "javascript:alert(1)" },
      ]}
    />
  ));
  expect(all("img, script, h1, [id]").length).toBe(0);
  expect(all("h3").length).toBe(1);
  const links = all<HTMLAnchorElement>("a:not(.cite)");
  expect(links.map((a) => [a.textContent, a.getAttribute("href"), a.target])).toEqual([
    ["chart", "https://evil.example/x?d=secret", "_blank"],
    ["a", "#", ""],
    ["b", "https://b.example", "_blank"],
    ["c", "/orders", ""],
  ]);
  const cites = all(".cite");
  expect(cites.map((c) => c.localName)).toEqual(["a", "span"]);
  expect(cites[0].getAttribute("aria-label")).toBe('Source 1: Say "hi" <b>');
  expect(cites[0].getAttribute("href")).toBe("https://c.example/?a=1&b=2");
  expect(cites[0].getAttribute("rel")).toBe("noopener noreferrer");
  expect(el.textContent!.includes("[3]") && el.querySelector("code")!.textContent === "[1]").toBe(
    true,
  );
  stop();
});

test("Markdown draw: a fence is drawn once it is whole, once, and shown as code when that fails", async () => {
  const text = signal("```chart\n[1,"),
    live = signal(true),
    drawn: string[] = [];
  const { $, all, stop } = await draw(() => (
    <Markdown
      text={() => text.value}
      live={() => live.value}
      draw={{
        chart: (code) => {
          drawn.push(code);
          return <output>{(JSON.parse(code) as number[]).length}</output>;
        },
      }}
    />
  ));
  expect($(".chat-wait").textContent).toBe("Drawing");
  text.value += "2]\n```\n\nAnd";
  await tick();
  const out = $("output");
  expect(out.textContent).toBe("2");
  text.value += " more\n\n```chart\n[broken\n```\n\n```js\nlet a = 1;";
  await tick();
  expect($("output") === out).toBe(true);
  expect(drawn).toEqual(["[1,2]", "[broken"]);
  expect(all(".chat-code code").map((c) => c.textContent)).toEqual(["[broken", "let a = 1;"]);
  const code = all(".chat-code").at(-1)!;
  text.value += "\nlet b;";
  await tick();
  expect(all(".chat-code").at(-1) === code).toBe(true);
  expect(code.querySelector("code")!.textContent).toBe("let a = 1;\nlet b;");
  stop();
});

test("Message: who, busy while it is written, buttons under it when it is done, what went wrong", async () => {
  const live = signal(true),
    error = signal<string | null>(null),
    asked: string[] = [];
  const { $, all, stop } = await draw(() => (
    <Chat label="Orders">
      <Message from="user">{"two\nlines"}</Message>
      <Message
        from="assistant"
        live={() => live.value}
        copy="x"
        error={() => error.value}
        onRetry={() => asked.push("again")}
      >
        <p>Hello</p>
      </Message>
    </Chat>
  ));
  const [mine, answer] = all(".msg");
  expect(mine.getAttribute("aria-label")).toBe("You");
  expect(mine.querySelector(".msg-body")!.textContent).toBe("two\nlines");
  expect(mine.querySelectorAll("button").length).toBe(0);
  expect(answer.getAttribute("aria-busy")).toBe("true");
  expect(answer.querySelector<HTMLElement>(".msg-foot")!.hidden).toBe(true);
  live.value = false;
  error.value = "The line went dead.";
  expect(answer.getAttribute("aria-busy")).toBe("false");
  expect(answer.querySelector("[role=alert]")!.textContent).toBe("The line went dead.");
  const buttons = [...answer.querySelectorAll("button")];
  expect(buttons.map((b) => b.textContent)).toEqual(["Copy", "Try again"]);
  buttons[1].click();
  expect(asked).toEqual(["again"]);
  expect($("[role=log]").getAttribute("aria-label")).toBe("Orders");
  stop();
});

test("Composer: Enter sends, Shift+Enter and an input method do not; busy it stops, and what is written stays", async () => {
  const sent: [string, number][] = [],
    busy = signal(false),
    draft = signal("");
  let stopped = 0,
    let_ = true;
  const { $, stop } = await draw(() => (
    <Composer
      label="Message"
      value={draft}
      busy={() => busy.value}
      onStop={() => {
        stopped++;
      }}
      onSend={(text, files) => {
        if (!let_) return false;
        sent.push([text, files.length]);
      }}
    />
  ));
  const field = $<HTMLTextAreaElement>("textarea"),
    go = $<HTMLButtonElement>(".send-go");
  expect(go.disabled).toBe(true);
  type(field, "  ");
  press(field, "Enter");
  expect(sent.length).toBe(0);
  type(field, " hello ");
  expect(go.disabled).toBe(false);
  press(field, "Enter", { shiftKey: true });
  press(field, "Enter", { isComposing: true });
  expect(sent.length).toBe(0);
  press(field, "Enter");
  expect(sent).toEqual([["hello", 0]]);
  expect([field.value, draft.value]).toEqual(["", ""]);
  draft.value = "put in";
  expect(field.value).toBe("put in");
  busy.value = true;
  press(field, "Enter");
  expect(sent.length).toBe(1);
  expect(go.getAttribute("aria-label")).toBe("Stop");
  go.click();
  expect(stopped).toBe(1);
  expect(field.value).toBe("put in");
  busy.value = false;
  let_ = false;
  go.click();
  expect(field.value).toBe("put in");
  stop();
});

test("Composer attach: files by the button, the wrong ones named, taken out again, sent without a word", async () => {
  const sent: string[][] = [];
  const { $, all, stop } = await draw(() => (
    <Composer
      attach={{ accept: ".csv", maxSize: 10 }}
      onSend={(_, files) => sent.push(files.map((f) => f.name))}
    />
  ));
  const picker = $<HTMLInputElement>("input[type=file]");
  Object.defineProperty(picker, "files", {
    value: [
      new File(["a"], "a.csv"),
      new File(["b"], "b.csv"),
      new File(["c"], "c.exe"),
      new File(["0123456789ab"], "d.csv"),
    ],
  });
  picker.dispatchEvent(new Event("change", { bubbles: true }));
  expect(all(".send-files li > span").map((x) => x.textContent)).toEqual(["a.csv", "b.csv"]);
  expect(all("[role=alert] small").length).toBe(2);
  $("[aria-label='Remove a.csv']").click();
  $(".send-go").click();
  expect(sent).toEqual([["b.csv"]]);
  expect(all(".send-files li, [role=alert] small").length).toBe(0);
  stop();
});

test("Thinking and ToolCall: a line that opens, its state in words, the reason of a failure in sight", async () => {
  const state = signal<import("../../src/index").ToolState>("running"),
    live = signal(true);
  const bare = await draw(() => <ToolCall label="Write" state="waiting" />);
  const line = bare.$("summary");
  line.click();
  expect([line.tabIndex, bare.$<HTMLDetailsElement>("details").open]).toEqual([-1, false]);
  bare.stop();
  const loop: Record<string, unknown> = {};
  loop.self = loop;
  const { all, $, stop } = await draw(() => (
    <>
      <Thinking text="Hm" live={() => live.value} />
      <ToolCall
        label="Look up"
        state={() => state.value}
        note={() => (state.value === "done" ? "3 rows" : undefined)}
        error={() => (state.value === "failed" ? "No answer" : undefined)}
        input={{ a: 1 }}
        output={loop}
        open
      />
    </>
  ));
  const [thinking, tool] = all("details");
  expect(thinking.textContent).toBe("Thinking");
  live.value = false;
  expect(/^Thought for \d+ s$/.test(thinking.textContent!)).toBe(true);
  expect(tool.dataset.state).toBe("running");
  expect(tool.querySelector("summary")!.textContent).toBe("Look upRunning");
  expect([...tool.querySelectorAll("pre")].map((p) => p.textContent)).toEqual([
    '{\n  "a": 1\n}',
    "[object Object]",
  ]);
  state.value = "done";
  expect(tool.querySelector("summary")!.textContent).toBe("Look upDone3 rows");
  state.value = "failed";
  expect(tool.dataset.bare).toBe(undefined);
  expect($(".tool-error").textContent).toBe("No answer");
  expect(
    ["input-streaming", "input-available", "approval-requested", "output-error"].map(toolState),
  ).toEqual(["waiting", "running", "waiting", "failed"]);
  stop();
});

test("Approval: one answer, busy until it is through, asked again when it is not; held by the page or by itself", async () => {
  const said: boolean[] = [];
  let through!: () => void, not!: (e: Error) => void;
  const { $, all, stop } = await draw(() => (
    <Approval
      title="Refund?"
      yes="Refund"
      danger
      onAnswer={(yes) => {
        said.push(yes);
        return new Promise<void>((ok, no) => {
          through = ok;
          not = no;
        });
      }}
    >
      $12
    </Approval>
  ));
  const buttons = () => all<HTMLButtonElement>("button");
  buttons()[0].click();
  buttons()[0].click();
  buttons()[1].click();
  expect(said).toEqual([true]);
  expect(buttons()[0].getAttribute("aria-busy")).toBe("true");
  not(new Error("offline"));
  await tick(5);
  expect($("[role=alert]").textContent).toContain("Try again");
  buttons()[1].click();
  through();
  await tick(5);
  expect(said).toEqual([true, false]);
  expect(buttons().length).toBe(0);
  expect($("[role=status]").textContent).toBe("Refused");
  stop();

  const answer = signal<boolean | null>(null);
  const two = await draw(() => (
    <Approval title="Send?" answer={() => answer.value} onAnswer={() => {}} />
  ));
  two.all("button")[0].click();
  await tick(5);
  expect(two.all("button").length).toBe(2);
  answer.value = true;
  expect(two.$("[role=status]").textContent).toBe("Approved");
  two.stop();
});

test("Suggestions and Sources: pressed, one is asked; a source that is no address is only named; none is nothing", async () => {
  const asked: string[] = [],
    found = signal<import("../../src/index").SourceItem[]>([]);
  const { all, stop } = await draw(() => (
    <>
      <Suggestions
        label="Try"
        items={["One", { label: "Two", text: "The second" }]}
        onPick={(t) => asked.push(t)}
      />
      <Sources items={() => found.value} />
    </>
  ));
  for (const b of all("button")) b.click();
  expect(asked).toEqual(["One", "The second"]);
  expect(all("details").length).toBe(0);
  found.value = [{ title: "Orders", url: "/orders", note: "3 rows" }, { title: "Memory" }];
  expect(all("summary")[0].textContent).toBe("2 sources");
  expect(all("details li").map((x) => x.querySelector("a")?.getAttribute("href") ?? null)).toEqual([
    "/orders",
    null,
  ]);
  stop();
});

test("a talk written on a server is taken over as it is, and goes on from there", async () => {
  const text = signal("One **two**\n\n```js\nlet a;\n```\n\nThree"),
    ids = signal([1]);
  const page = () => (
    <Chat label="Orders" foot={<Composer onSend={() => {}} />}>
      <For each={ids} key={(x) => x}>
        {() => (
          <Message from="assistant" live copy="a">
            <Thinking text="Hm" />
            <ToolCall label="Look" state="done" input={{ a: 1 }} />
            <Markdown text={() => text.value} live />
            <Approval title="Go?" onAnswer={() => {}} />
            <Sources items={[{ title: "Orders" }]} />
          </Message>
        )}
      </For>
    </Chat>
  );
  const el = document.createElement("div"),
    said: unknown[] = [],
    was = console.error;
  document.body.replaceChildren(el);
  el.innerHTML = renderToString(page);
  const [p] = el.querySelectorAll("p");
  expect(p.innerHTML).toBe("One <strong>two</strong>");
  console.error = (...a: unknown[]) => said.push(a);
  const stop = hydrate(el, page);
  console.error = was;
  expect(said).toEqual([]);
  text.value += " and four";
  await tick();
  expect(el.querySelector("p") === p).toBe(true);
  expect(el.querySelector(".chat-text")!.textContent).toContain("Three and four");
  stop();
});
