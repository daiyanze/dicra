/**
 * What a model does before it answers: its thoughts, the tools it calls, and what it may only do when a person agrees.
 *
 *   <Thinking text={() => part.value.text} live={() => part.value.live} />
 *   <ToolCall label="Looked up the orders" state="done" note="1,284 rows" input={{ month: "2026-12" }} output={rows} />
 *   <Approval title="Refund 3 orders?" danger yes="Refund" onAnswer={(ok) => reply(call.id, ok)}>$412.50 goes back to the customers.</Approval>
 *
 * The first two are one line that opens. toolState() turns the states of Vercel's AI SDK into those of <ToolCall>. Looks: shapes/chat.css.
 */
/** @jsxRuntime automatic */
/** @jsxImportSource dicranum */
import type { Child } from "../jsx-runtime";
import { effect, signal, untrack } from "../reactive";
import { CHAT_WORDS, type ChatWords } from "../words";
import { Markdown, now } from "./answer";
import { Button } from "./button";

/** One line, and what is under it once it is opened. */
function Step(p: {
  kind: string;
  state?: () => string;
  open?: boolean;
  line: Child;
  body: () => Child;
  /** There is nothing to open. */
  bare?: () => boolean;
}) {
  const seen = signal(!!p.open),
    bare = () => !!p.bare?.();
  return (
    <details
      class="step"
      data-kind={p.kind}
      data-state={p.state}
      data-bare={bare}
      open={p.open}
      onToggle={(e) => {
        if (e.currentTarget.open) seen.value = true;
      }}
    >
      <summary
        tabindex={() => (bare() ? -1 : undefined)}
        onClick={(e) => {
          if (bare()) e.preventDefault();
        }}
      >
        {p.line}
      </summary>
      <div class="step-body">{() => seen.value && untrack(p.body)}</div>
    </details>
  );
}

/** What the model thought: closed, since most readers want the answer. */
export function Thinking(p: {
  /** Markdown, all of it so far. */
  text: string | (() => string);
  /** It is still thinking. */
  live?: boolean | (() => boolean);
  /** How long it took. Left out, it is measured here while live is true. */
  seconds?: number | (() => number | undefined);
  /** Open at first. */
  open?: boolean;
  words?: Partial<ChatWords>;
}) {
  const words = { ...CHAT_WORDS, ...p.words },
    live = () => !!now(p.live),
    took = signal<number | null>(null);
  let since = 0;
  effect(() => {
    if (live()) since = performance.now();
    else if (since) {
      took.value = Math.max(1, Math.round((performance.now() - since) / 1000));
      since = 0;
    }
  });
  return (
    <Step
      kind="thinking"
      state={() => (live() ? "running" : "done")}
      open={untrack(() => p.open)}
      line={
        <span class="step-name">
          {() => (live() ? words.thinking : words.thought(now(p.seconds) ?? took.value))}
        </span>
      }
      body={() => <Markdown text={() => now(p.text)} live={live} words={p.words} />}
    />
  );
}

/** waiting: what it is asked for is still being written, or a person has to agree. */
export type ToolState = "waiting" | "running" | "done" | "failed" | "denied";
const STATES: Record<string, ToolState> = {
  "input-available": "running",
  "approval-responded": "running",
  "output-available": "done",
  "output-error": "failed",
  "output-denied": "denied",
};
/** The state of a tool part of the AI SDK ("output-available") as <ToolCall> has it. */
export const toolState = (state: string): ToolState => STATES[state] ?? "waiting";

const MOST = 20_000;
function show(v: unknown, cut: string): string {
  let s: string;
  try {
    s = typeof v === "string" ? v : (JSON.stringify(v, null, 2) ?? String(v));
  } catch {
    s = String(v);
  }
  return s.length > MOST ? `${s.slice(0, MOST)}\n${cut}` : s;
}
/** A tool the model called: what for, how it stands, and, once opened, what went in and what came out. */
export function ToolCall(p: {
  /** In words of the reader's: "Looked up the orders", not "query_orders". */
  label: string | (() => string);
  state: ToolState | (() => ToolState);
  /** What came of it, in short: "1,284 rows" */
  note?: string | (() => string | undefined);
  /** An object, or text. */
  input?: unknown;
  output?: unknown;
  /** Why it failed. It is on show without opening. */
  error?: string | (() => string | undefined);
  /** In place of the output as text: a table of it. */
  children?: Child;
  /** Open at first. */
  open?: boolean;
  words?: Partial<ChatWords>;
}) {
  const words = { ...CHAT_WORDS, ...p.words },
    state = () => now(p.state);
  const Part = ({ name, of }: { name: string; of: () => unknown }) => (
    <>
      {() => {
        const v = now(of());
        return (
          v !== undefined && (
            <>
              <b>{name}</b>
              <pre tabindex="0">{show(v, words.cut)}</pre>
            </>
          )
        );
      }}
    </>
  );
  return (
    <div class="tool">
      <Step
        kind="tool"
        state={state}
        open={untrack(() => p.open)}
        bare={() => !p.children && now(p.input) === undefined && now(p.output) === undefined}
        line={
          <>
            <span class="step-mark" aria-hidden="true" />
            <span class="step-name">{() => now(p.label)}</span>
            <span class="ui-sr">{() => words[state()]}</span>
            <small>{() => now(p.note)}</small>
          </>
        }
        body={() => (
          <>
            <Part name={words.input} of={() => p.input} />
            {p.children ?? <Part name={words.output} of={() => p.output} />}
          </>
        )}
      />
      {() => {
        const why = now(p.error);
        return why && <p class="tool-error">{why}</p>;
      }}
    </div>
  );
}

/** Asks a person before something is done. What it will do goes in the text, with its numbers: it is all they have to decide by. */
export function Approval(p: {
  /** A question: "Refund 3 orders?" */
  title: string;
  /** What the buttons say: "Refund", "Leave them". */
  yes?: string;
  no?: string;
  /** It takes something away, or cannot be undone. */
  danger?: boolean;
  /** What was answered, when the page holds it; null while nobody has. Without it the part does. */
  answer?: boolean | null | (() => boolean | null | undefined);
  /** A promise keeps the button busy. If it fails, the question stands again. */
  onAnswer: (yes: boolean) => unknown;
  words?: Partial<ChatWords>;
  children?: Child;
}) {
  const words = { ...CHAT_WORDS, ...p.words },
    own = signal<boolean | null>(null),
    going = signal<boolean | null>(null),
    failed = signal(false),
    said = () => {
      const given = now(p.answer);
      return given === undefined ? own.value : given;
    };
  let box!: HTMLElement;
  const reply = async (yes: boolean) => {
    if (going.peek() !== null || said() !== null) return;
    failed.value = false;
    going.value = yes;
    try {
      await p.onAnswer(yes);
      own.value = yes;
    } catch {
      failed.value = true;
    }
    going.value = null;
    // the buttons are gone, and the focus was on one
    if (said() !== null && (!document.activeElement || document.activeElement === document.body))
      box.focus({ preventScroll: true });
  };
  return (
    <div
      class="approve"
      role="group"
      aria-label={() => p.title}
      tabindex="-1"
      data-danger={() => p.danger}
      ref={(el) => {
        box = el;
      }}
    >
      <b>{() => p.title}</b>
      {p.children && <div class="approve-text">{p.children}</div>}
      {() => {
        const yes = said();
        return yes === null ? (
          <div class="approve-foot">
            <Button
              kind={p.danger ? "danger" : "main"}
              busy={() => going.value === true}
              disabled={() => going.value === false}
              onClick={() => reply(true)}
            >
              {p.yes ?? words.yes}
            </Button>
            <Button
              busy={() => going.value === false}
              disabled={() => going.value === true}
              onClick={() => reply(false)}
            >
              {p.no ?? words.no}
            </Button>
          </div>
        ) : (
          <p class="approve-said" role="status" data-yes={yes}>
            {yes ? words.approved : words.refused}
          </p>
        );
      }}
      <div role="alert">
        {() => failed.value && <small class="ui-error">{words.notSent}</small>}
      </div>
    </div>
  );
}
