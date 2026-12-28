/** The parts of a talk with a model, where a browser is needed: the same walk in React, Preact, Vue and Svelte (examples/frameworks), what stays in sight while an answer grows, and the keys of the field. */
import { expect, test } from "bun:test";
import { Chat, Composer, For, Markdown, Message, render, signal, ToolCall } from "../../src/index";
import base from "../../src/shapes/base.css" with { type: "text" };
import buttons from "../../src/shapes/button.css" with { type: "text" };
import chat from "../../src/shapes/chat.css" with { type: "text" };
import prose from "../../src/shapes/text.css" with { type: "text" };
import soft from "../../src/themes/soft.css" with { type: "text" };

const frames = () => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)));
async function until(what: string, ok: () => unknown, ms = 8000) {
  for (const end = performance.now() + ms; performance.now() < end; ) {
    try {
      if (ok()) return;
    } catch {
      /* not drawn yet */
    }
    await new Promise((r) => setTimeout(r, 10));
  }
  throw new Error(`waited ${ms / 1000} seconds: ${what}`);
}

for (const name of ["react", "preact", "vue", "svelte"])
  test(`a talk in ${name}: a question pressed, thoughts, a tool, a table and a chart in the answer, one that is agreed to, a draft kept, stopped, asked again`, async () => {
    const frame = document.createElement("iframe");
    frame.style.cssText = "width:900px;height:700px";
    frame.src = `/?app=${name}-chat`;
    document.body.replaceChildren(frame);
    const doc = () => frame.contentDocument!,
      all = <E extends HTMLElement = HTMLElement>(s: string) => [...doc().querySelectorAll<E>(s)],
      button = (words: string) =>
        all<HTMLButtonElement>("button")
          .filter((b) => (b.getAttribute("aria-label") ?? b.textContent!.trim()) === words)
          .at(-1)!,
      done = (n: number) => () =>
        all(".msg[data-from=assistant]").length === n && !all(".msg[aria-busy=true]").length;
    const errors: string[] = [];
    await until("questions to try", () => button("Which orders are open?"));
    frame.contentWindow!.addEventListener("error", (e) => errors.push(e.message));

    button("Which orders are open?").click();
    await until("a paragraph that is whole", () => all(".chat-text p").length === 2);
    const first = all(".chat-text p")[0],
      field = all<HTMLTextAreaElement>("textarea")[0];
    field.value = "And then";
    field.dispatchEvent(new Event("input", { bubbles: true }));
    await until("the answer", done(1));
    expect(all(".hints").length).toBe(0);
    expect(all(".chat-text p")[0] === first).toBe(true);
    expect(first.innerHTML).toContain("<strong>5 orders</strong>");
    expect(all(".cite").length).toBe(1);
    expect(
      all("details").map((d) => d.querySelector("summary")!.textContent!.replace(/ for .*/, "")),
    ).toEqual(["Thought", "Look up the open ordersDone", "1 source"]);
    expect(all(".tbl-box>table>tbody>tr").length).toBe(5);
    expect(field.value).toBe("And then");

    expect(all(".approve").length).toBe(1);
    button("Send 5 emails").click();
    await until("that it was agreed to", () =>
      all(".approve-said")[0]?.textContent!.includes("Approved"),
    );
    expect(!button("Send 5 emails")).toBe(true);

    field.value = "Sales by month";
    field.dispatchEvent(new Event("input", { bubbles: true }));
    field.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }),
    );
    await until("the field is empty", () => field.value === "" && button("Stop"));
    await until("the chart", () => all(".cht-plot svg").length === 1);
    const chart = all(".cht-plot svg")[0];
    await until("the second answer", done(2));
    expect(all(".cht-plot svg")[0] === chart).toBe(true);
    expect(all(".chat-code").length).toBe(0);

    button("Try again").click();
    await until("a third", () => all(".msg").length === 6 && button("Stop"));
    button("Stop").click();
    await until("it is stopped", done(3));
    const words = doc().body.textContent;
    await new Promise((r) => setTimeout(r, 80));
    expect(doc().body.textContent).toBe(words);
    expect(errors).toEqual([]);
    frame.remove();
  });

function draw(what: Parameters<typeof render>[1]) {
  const el = document.createElement("div"),
    style = document.createElement("style");
  style.textContent = [base, buttons, chat, prose, soft].join("\n");
  el.style.cssText = "width:400px;height:400px";
  document.body.replaceChildren(style, el);
  const stop = render(el, what);
  return { el, stop, $: <E extends HTMLElement>(s: string) => el.querySelector<E>(s)! };
}

test("Chat: at the newest words while an answer grows, not for who scrolled up, and back by the button or a message of their own", async () => {
  const messages = signal(
      Array.from(
        { length: 12 },
        (_, i) => ({ id: i, from: i % 2 ? "assistant" : "user" }) as const,
      ),
    ),
    text = signal("Words. ");
  const { $, stop } = draw(() => (
    <Chat label="Orders" foot={<Composer onSend={() => {}} />}>
      <For each={messages} key={(m) => m.id}>
        {(m) => (
          <Message from={m.peek().from}>
            <Markdown text={() => (m.peek().id === 11 ? text.value : "A line of words.")} live />
          </Message>
        )}
      </For>
      <ToolCall label="Look" state="done" input={{ a: "1\n".repeat(40) }} />
    </Chat>
  ));
  const box = $<HTMLElement>(".chat-box"),
    down = $<HTMLButtonElement>(".chat-down");
  const left = () => box.scrollHeight - box.clientHeight - box.scrollTop;
  const more = async () => {
    text.value += "More of them, and more. ".repeat(12);
    await frames();
    await frames();
  };
  await frames();
  await frames();
  expect(box.scrollHeight > box.clientHeight).toBe(true);
  expect(left()).toBe(0);
  await more();
  expect([Math.round(left()), down.hidden]).toEqual([0, true]);

  box.dispatchEvent(new WheelEvent("wheel"));
  box.scrollTop -= 150;
  await frames();
  const at = box.scrollTop;
  await more();
  expect(box.scrollTop).toBe(at);
  expect(down.hidden).toBe(false);
  down.click();
  await until("the end again", () => left() <= 2 && down.hidden);
  await more();
  expect(Math.round(left())).toBe(0);

  // what is opened stays where it is
  const head = $<HTMLElement>("summary"),
    top = head.getBoundingClientRect().top;
  head.click();
  await frames();
  await frames();
  expect(Math.round(head.getBoundingClientRect().top)).toBe(Math.round(top));

  messages.value = [...messages.peek(), { id: 12, from: "user" }];
  await until("their own message in sight", () => left() <= 2);
  stop();
});

test("Composer: grows with what is written up to a limit, and nothing is wider than its place", async () => {
  const draft = signal("");
  const { $, stop } = draw(() => (
    <Chat label="Orders" foot={<Composer value={draft} onSend={() => {}} />}>
      <Message from="user">{"x".repeat(400)}</Message>
      <Message from="assistant">
        <Markdown
          text={`${"https://example.com/".repeat(20)}\n\n\`\`\`js\n${"let a = 1; ".repeat(40)}\n\`\`\`\n\n| a | b |\n|---|---|\n| ${"y".repeat(300)} | 1 |`}
        />
      </Message>
    </Chat>
  ));
  await frames();
  const field = $<HTMLTextAreaElement>("textarea"),
    box = $<HTMLElement>(".chat-box"),
    one = field.clientHeight;
  expect(box.scrollWidth).toBe(box.clientWidth);
  draft.value = "a\nb\nc";
  await frames();
  const three = field.clientHeight;
  expect([one, three, three > one]).toEqual([one, three, true]);
  draft.value = "a\n".repeat(100);
  await frames();
  expect(field.clientHeight > three && field.clientHeight < 300).toBe(true);
  draft.value = "";
  await frames();
  expect(field.clientHeight).toBe(one);
  stop();
});
