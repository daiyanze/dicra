# A talk with a model: <Chat>, <Message>, <Composer>, <Markdown>, <Suggestions>, <Thinking>, <ToolCall>, <Approval>, <Sources>

Every prop with its type and a comment: `components/chat`, `components/composer`, `components/answer`, `components/work`. Nothing else of dicranum needs reading to use what is on this page. A whole page to copy: `examples/blocks/ask-data.tsx`.

dicranum does not talk to a model, and has no key for one. The page asks its own server and writes what comes into a signal; the parts draw it.

```tsx
import { Approval, Chat, Composer, For, LineChart, Markdown, Message, signal, Sources, Suggestions, Thinking, ToolCall } from "dicranum";

const turns = signal<Turn[]>([]), busy = signal(false);      // Turn: { id, from: "user" | "assistant", text, live, ... }, a new object each time it changes
let run: AbortController | undefined;
const add = (id: number, more: string) => { turns.value = turns.value.map((t) => (t.id === id ? { ...t, text: t.text + more } : t)); };

<Chat label="Ask about orders" foot={<Composer label="Question" onSend={ask} busy={() => busy.value} onStop={() => run?.abort()} />}>
  {() => !turns.value.length && <Suggestions label="Try asking" items={["Which orders are late?", { label: "Sales", text: "Sales by month, this year" }]} onPick={ask} />}
  <For each={turns} key={(t) => t.id}>
    {(t) => <Message from={t.peek().from} live={() => t.value.live} copy={() => t.value.text} error={() => t.value.error} onRetry={again}>
      <Thinking text={() => t.value.thought} live={() => t.value.thinks} />
      <ToolCall label="Look up the orders" state={() => t.value.tool} note="7 of 64 orders" input={{ sent: null }} />
      <Markdown text={() => t.value.text} live={() => t.value.live} sources={() => t.value.sources} draw={{ chart: (code) => <LineChart {...JSON.parse(code)} /> }} />
      <Approval title="Refund 3 orders?" yes="Refund" danger onAnswer={(yes) => reply(yes)}>$412.50 goes back to the customers.</Approval>
      <Sources items={() => t.value.sources} />
    </Message>}
  </For>
</Chat>
```

- **What changes is a function**: `text={() => t.value.text}`. `text={t.value.text}` stays at the first words.
- **`<Chat>` fills a place with a height**: `height:100dvh` on the page, or the `minmax(0,1fr)` row of a grid. It stays at the newest words until the reader scrolls up, and has a button back.
- **`<Markdown>` gets all of the text so far**, not the piece that came. `live` closes what is still open at the end (`**bold`, a fence), so nothing jumps; set it to false when the answer is over.
  Only the last block is drawn again. What a model writes does not run: HTML is text, a picture is a link, links open in a tab of their own.
- **Tables and charts in an answer**: draw them as parts of the message, `<DataTable>` or `<BarChart>` between two `<Markdown>`, from rows that your server sends beside the words. Or let the model write fenced
  code in a language of your own, `chart`, and give `draw`: it is called once, when the fence is whole, and the code is shown when it throws. Read the JSON as you would any input.
- Code in an answer is drawn with `<CodeBlock>` (agents/show.md), in colour, with a copy button. A tool that gives code: `<CodeBlock>` as the child of `<ToolCall>`.
- `[1]` in the text leads to the first of `sources`. A source: `{ title, url?, note? }`.
- `<ToolCall>`: `label` says what it does for the reader, "Look up the orders", not `query_orders`. `state`: "waiting", "running", "done", "failed", "denied"; `toolState(part.state)` makes one of the AI SDK's. `error` shows
  without opening; `children` takes the place of `output`.
- **`<Approval>` before anything that is sent, paid or deleted.** The text says what will happen, with its numbers; `yes` names it ("Send 5 emails", not "OK"). `onAnswer` may return a promise: the button waits, and the question
  stands again when it fails. With `answer` (null while nobody answered) the page keeps the answer. It only asks: your server must refuse what nobody agreed to.
- `<Composer>`: Enter sends, Shift+Enter begins a line; on a phone Enter begins a line. `onSend(text, files)`; return `false` to keep what is written. `attach={{ accept: ".csv", maxSize: 5e6 }}` takes files, `value={draft}` holds the text,
  `tools` stands beside the button.
- `<Message>` of the reader: its text as children. `actions` for more buttons, `avatar={<Avatar name="Ada" />}`, `name` for who it is.
- Words in another language: `words={{ thinking: "思考中" }}` on each part (`ChatWords`).
- With hundreds of messages all of them may stay: one more word took 4 ms with 1,000 (bench/README.md).
