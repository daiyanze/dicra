/** Ask the shop's data: the answer is written as it comes, with a table to sort and filter or a chart in it, and nothing is sent before a person agrees. */
import {
  Approval,
  Badge,
  BarChart,
  Button,
  Chat,
  Composer,
  createTable,
  DataTable,
  Empty,
  For,
  localSource,
  Markdown,
  Message,
  onCleanup,
  signal,
  Sources,
  Suggestions,
  Thinking,
  ToolCall,
  type Column,
  type ReadSignal,
  type SourceItem,
  type ToolState,
} from "dicranum";

interface Order {
  id: number;
  customer: string;
  city: string;
  days: number;
  total: number;
}
interface Month {
  month: string;
  web: number;
  shop: number;
}
/** What an answer is made of, in the order it comes. */
type Part =
  | { kind: "thinking"; text: string; live: boolean }
  | { kind: "text"; text: string; live: boolean }
  | { kind: "tool"; label: string; state: ToolState; note?: string; input: unknown; error?: string }
  | { kind: "orders"; rows: Order[] }
  | { kind: "months"; rows: Month[] }
  | { kind: "approval"; title: string; text: string; yes: string; answer: boolean | null };
/** n: its place among the parts of an answer. */
type Placed = Part & { n: number };
interface Turn {
  id: number;
  from: "user" | "assistant";
  parts: Placed[];
  sources: SourceItem[];
  live: boolean;
  error?: string;
}
/** What the server sends while it works: more words for the last part, or a part that is new, or the last one again with more in it. */
type Sent =
  | { more: string }
  | { part: Part }
  | { change: Partial<Extract<Part, { kind: "tool" }>> }
  | { sources: SourceItem[] };

// ---------------------------------------------------------------- your server's answer goes here

const ORDERS: Order[] = [
  { id: 1041, customer: "Mio Jansen", city: "Utrecht", days: 9, total: 142.5 },
  { id: 1036, customer: "Omar Diaz", city: "Porto", days: 7, total: 86 },
  { id: 1032, customer: "Lena Frey", city: "Graz", days: 6, total: 210 },
  { id: 1029, customer: "Kai Endo", city: "Porto", days: 5, total: 64.9 },
  { id: 1027, customer: "Ines Costa", city: "Porto", days: 5, total: 38 },
  { id: 1022, customer: "Nils Berg", city: "Malmo", days: 4, total: 119 },
  { id: 1019, customer: "Hana Ito", city: "Graz", days: 4, total: 27.5 },
];
const MONTHS: Month[] = [
  { month: "Jul", web: 18200, shop: 9400 },
  { month: "Aug", web: 17100, shop: 8800 },
  { month: "Sep", web: 21400, shop: 9100 },
  { month: "Oct", web: 24800, shop: 9900 },
  { month: "Nov", web: 33900, shop: 11200 },
  { month: "Dec", web: 38600, shop: 14700 },
];
const wait = (ms: number, stop: AbortSignal) =>
  new Promise<void>((ok, no) => {
    const end = () => no(stop.reason);
    if (stop.aborted) return end();
    setTimeout(ok, ms);
    stop.addEventListener("abort", end, { once: true });
  });
async function* say(kind: "thinking" | "text", text: string, stop: AbortSignal) {
  yield { part: { kind, text: "", live: true } } as Sent;
  for (const more of text.match(/\s*\S+/g)!) {
    await wait(28, stop);
    yield { more } as Sent;
  }
}
async function* look(label: string, input: object, note: string, stop: AbortSignal) {
  yield { part: { kind: "tool", label, input, state: "running" } } as Sent;
  await wait(900, stop);
  yield { change: { state: "done", note } } as Sent;
}
/** A script in place of a model. With a real one: read the lines of fetch("/api/ask", { method: "POST", body, signal: stop }) and yield each. */
async function* ask(question: string, stop: AbortSignal): AsyncGenerator<Sent> {
  await wait(400, stop);
  if (/late|reminder|parcel/i.test(question)) {
    yield* say(
      "thinking",
      "Late means paid, not sent, and older than the three days the shop promises. I need the orders with their day of payment.",
      stop,
    );
    yield* look(
      "Look up the open orders",
      { table: "orders", where: { state: "paid", sent: null }, olderThanDays: 3 },
      "7 of 64 orders",
      stop,
    );
    yield {
      sources: [
        { title: "Orders", url: "/orders", note: "64 rows, read just now" },
        { title: "Delivery promise", url: "/help/delivery", note: "3 working days" },
      ],
    };
    yield* say(
      "text",
      "**7 orders** are paid and still here after the three days you promise [2]. Together they are worth $687.90 [1]. Three of them go to **Porto**, so it may be one carrier.",
      stop,
    );
    yield { part: { kind: "orders", rows: ORDERS } };
    yield* say("text", "The two oldest have waited a week or more. I can write to both.", stop);
    yield {
      part: {
        kind: "approval",
        title: "Write to 2 customers?",
        text: "Mio Jansen and Omar Diaz get an email that says their order is late and will leave tomorrow.",
        yes: "Send 2 emails",
        answer: null,
      },
    };
  } else if (/month|sales|chart/i.test(question)) {
    yield* look(
      "Add up the sales",
      { table: "orders", sum: "total", by: ["month", "channel"], months: 6 },
      "6 months",
      stop,
    );
    yield { sources: [{ title: "Orders", url: "/orders", note: "July to December" }] };
    yield* say(
      "text",
      "Sales nearly **doubled** since July, and almost all of that came from the web [1]:",
      stop,
    );
    yield { part: { kind: "months", rows: MONTHS } };
    yield* say(
      "text",
      "- The web went from $18,200 to $38,600 a month.\n- The shop grew too, but more slowly: from $9,400 to $14,700.\n- November was the largest step, $10,400 more than October.",
      stop,
    );
  } else if (/stock/i.test(question)) {
    yield {
      part: {
        kind: "tool",
        label: "Look up the stock",
        input: { table: "stock" },
        state: "running",
      },
    };
    await wait(900, stop);
    yield {
      change: { state: "failed", error: "The warehouse did not answer in time." },
    };
    throw new Error("I could not read the stock, so there is no answer yet.");
  } else
    yield* say(
      "text",
      "This page has a script in place of a model, so it only knows three questions:\n\n1. Which orders are late?\n2. Sales by month\n3. What is low in stock?\n\nPut your own server behind `ask()` and it answers anything.",
      stop,
    );
}
/** After a person agreed, or not. */
async function* act(yes: boolean, stop: AbortSignal): AsyncGenerator<Sent> {
  if (yes) yield* look("Send the emails", { to: ["Mio Jansen", "Omar Diaz"] }, "2 sent", stop);
  yield* say(
    "text",
    yes
      ? "Both emails are out. Their orders are at the top of tomorrow's packing list."
      : "Nothing was sent. The orders stay in the list above.",
    stop,
  );
}

// ---------------------------------------------------------------- what the parts look like

const COLUMNS: Column<Order>[] = [
  { key: "id", label: "Order", cell: (r) => <a href={`/orders/${r.id}`}>{r.id}</a> },
  { key: "customer", label: "Customer", filter: "text" },
  { key: "city", label: "City", filter: "choice" },
  {
    key: "days",
    label: "Waiting",
    align: "end",
    cell: (r) => <Badge tone={r.days > 6 ? "bad" : "warn"}>{`${r.days} days`}</Badge>,
  },
  { key: "total", label: "Total", align: "end", cell: (r) => `$${r.total.toFixed(2)}` },
];
function Late({ rows }: { rows: Order[] }) {
  const table = createTable({
    columns: COLUMNS,
    key: (r) => r.id,
    source: localSource(rows, COLUMNS),
    sort: { key: "days", dir: "desc" },
  });
  return <DataTable table={table} label="Late orders" />;
}
const ByMonth = ({ rows }: { rows: Month[] }) => (
  <BarChart
    label="Sales by month"
    data={rows}
    x="month"
    series={[
      { key: "web", label: "Web" },
      { key: "shop", label: "Shop" },
    ]}
    stacked
    height={220}
    format={(n, short) => (short ? `$${n ? `${n / 1000}K` : 0}` : `$${n.toLocaleString("en-US")}`)}
  />
);

const QUESTIONS = ["Which orders are late?", "Sales by month", "What is low in stock?"];

export default function AskData() {
  const turns = signal<Turn[]>([]),
    busy = signal(false);
  let run: AbortController | undefined,
    made = 0;
  onCleanup(() => run?.abort());

  const change = (id: number, to: (t: Turn) => Turn) => {
    turns.value = turns.value.map((t) => (t.id === id ? to(t) : t));
  };
  const last = (t: Turn, to: (p: Placed) => Placed): Turn => ({
    ...t,
    parts: t.parts.map((p, i) => (i === t.parts.length - 1 ? to(p) : p)),
  });
  /** No words are coming for what is there: another part begins, or the answer is over. */
  const settle = (t: Turn): Turn => last(t, (p) => ("live" in p ? { ...p, live: false } : p));
  const take = (t: Turn, s: Sent): Turn =>
    "more" in s
      ? last(t, (p) => ("live" in p ? { ...p, text: p.text + s.more } : p))
      : "change" in s
        ? last(t, (p) => ({ ...p, ...s.change }) as Placed)
        : "part" in s
          ? { ...settle(t), parts: [...settle(t).parts, { ...s.part, n: t.parts.length }] }
          : { ...t, sources: s.sources };

  /** Writes what comes into the answer with this id, until it is over or stopped. */
  async function follow(id: number, from: (stop: AbortSignal) => AsyncGenerator<Sent>) {
    run?.abort();
    const mine = (run = new AbortController());
    busy.value = true;
    change(id, (t) => ({ ...t, live: true, error: undefined }));
    let error: string | undefined;
    try {
      for await (const s of from(mine.signal)) change(id, (t) => take(t, s));
    } catch (e) {
      if (!mine.signal.aborted) error = e instanceof Error ? e.message : String(e);
    }
    change(id, (t) => {
      const end = settle(t);
      return {
        ...end,
        // a tool that was stopped half way is not running any more
        parts: end.parts.map((p) =>
          p.kind === "tool" && p.state === "running" ? { ...p, state: "denied" } : p,
        ),
        live: false,
        error: error ?? (end.parts.length ? undefined : "Stopped before there was an answer."),
      };
    });
    if (run === mine) busy.value = false;
  }
  const answer = (question: string) => {
    const id = ++made;
    turns.value = [...turns.value, { id, from: "assistant", parts: [], sources: [], live: true }];
    void follow(id, (stop) => ask(question, stop));
  };
  const send = (text: string) => {
    if (busy.value) return;
    turns.value = [
      ...turns.value,
      {
        id: ++made,
        from: "user",
        parts: [{ n: 0, kind: "text", text, live: false }],
        sources: [],
        live: false,
      },
    ];
    answer(text);
  };
  const wordsOf = (t: Turn) =>
    t.parts.flatMap((p) => (p.kind === "text" ? [p.text] : [])).join("\n\n");
  /** The question again: the last answer makes room for the new one, an older one stays. */
  const again = (id: number) => {
    if (busy.value) return;
    const at = turns.value.findIndex((t) => t.id === id),
      question = wordsOf(turns.value[at - 1]);
    if (at < turns.value.length - 1) return send(question);
    turns.value = turns.value.slice(0, at);
    answer(question);
  };

  const draw = (turn: ReadSignal<Turn>, part: ReadSignal<Placed>) => {
    /** The part as it is now: its kind never changes. */
    const now = <K extends Part["kind"]>(_: K) => part.value as Placed & { kind: K };
    const first = part.peek();
    switch (first.kind) {
      case "thinking":
        return <Thinking text={() => now("thinking").text} live={() => now("thinking").live} />;
      case "text":
        return (
          <Markdown
            text={() => now("text").text}
            live={() => now("text").live}
            sources={() => turn.value.sources}
          />
        );
      case "tool":
        return (
          <ToolCall
            label={first.label}
            input={first.input}
            state={() => now("tool").state}
            note={() => now("tool").note}
            error={() => now("tool").error}
          />
        );
      case "orders":
        return <Late rows={first.rows} />;
      case "months":
        return <ByMonth rows={first.rows} />;
      case "approval":
        return (
          <Approval
            title={first.title}
            yes={first.yes}
            no="Not now"
            answer={() => now("approval").answer}
            onAnswer={(yes) => {
              const id = turn.peek().id;
              change(id, (t) => ({
                ...t,
                parts: t.parts.map((p) => (p.kind === "approval" ? { ...p, answer: yes } : p)),
              }));
              void follow(id, (stop) => act(yes, stop));
            }}
          >
            {first.text}
          </Approval>
        );
    }
  };

  return (
    <main class="ui-page" style="display:grid;grid-template-rows:auto minmax(0,1fr);height:100dvh">
      <header
        class="row"
        style="justify-content:space-between;padding:var(--ui-space-3) var(--ui-space-4)"
      >
        <h1 style="margin:0;font-size:var(--ui-text-lg);font-weight:var(--ui-strong)">
          Ask the shop
        </h1>
        <Button
          size="small"
          disabled={() => !turns.value.length}
          onClick={() => {
            run?.abort();
            turns.value = [];
          }}
        >
          New chat
        </Button>
      </header>
      <Chat
        label="Ask the shop"
        foot={
          <Composer
            label="Question"
            placeholder="Ask about orders, sales or stock"
            onSend={send}
            busy={() => busy.value}
            onStop={() => run?.abort()}
          />
        }
      >
        {() =>
          !turns.value.length && (
            <Empty
              title="What do you want to know?"
              actions={
                <Suggestions label="Questions to try" hideLabel items={QUESTIONS} onPick={send} />
              }
            >
              Answers come from the orders of this shop, with the rows they are based on.
            </Empty>
          )
        }
        <For each={turns} key={(t) => t.id}>
          {(turn) =>
            turn.peek().from === "user" ? (
              <Message from="user">{wordsOf(turn.peek())}</Message>
            ) : (
              <Message
                from="assistant"
                live={() => turn.value.live}
                error={() => turn.value.error}
                copy={() => wordsOf(turn.value)}
                onRetry={() => again(turn.peek().id)}
              >
                <For each={() => turn.value.parts} key={(p) => p.n}>
                  {(part) => draw(turn, part)}
                </For>
                {() => !turn.value.live && <Sources items={() => turn.value.sources} />}
              </Message>
            )
          }
        </For>
      </Chat>
    </main>
  );
}
