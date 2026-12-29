/**
 * A talk with a model: the messages, one message, and questions to begin with.
 *
 *   <Chat label="Ask about orders" foot={<Composer onSend={ask} busy={() => busy.value} onStop={stop} />}>
 *     <For each={messages} key={(m) => m.id}>
 *       {(m) => <Message from={m.value.from} live={() => m.value.live} copy={() => m.value.text} onRetry={again}>
 *         <Markdown text={() => m.value.text} live={() => m.value.live} />
 *       </Message>}
 *     </For>
 *   </Chat>
 *   <Suggestions label="Try" items={["Which orders are late?", "Sales by month"]} onPick={ask} />
 *
 * dicranum does not talk to a model: the page does, and writes what comes into its signals. A message holds whatever the page draws, a <DataTable> or a chart
 * too. <Chat> fills the height it is given and stays at the newest words until the reader scrolls up. Looks: shapes/chat.css.
 */
/** @jsxRuntime automatic */
/** @jsxImportSource dicranum */
import type { Child } from "../jsx-runtime";
import { computed, onCleanup, onMount, signal } from "../reactive";
import { CHAT_WORDS, type ChatWords, type EntryWords } from "../words";
import { now } from "./answer";
import { Button } from "./button";
import { CopyButton } from "./text";

/** From a message of the reader's own to the list it is in: go to the end, wherever they were. */
const SAID = "dicranum-said";

export function Chat(p: {
  /** What it is about, for screen readers: "Ask about orders" */
  label: string;
  /** Under the messages, and always in sight: the <Composer>. */
  foot?: Child;
  words?: Partial<ChatWords>;
  children?: Child;
}) {
  const words = { ...CHAT_WORDS, ...p.words },
    away = signal(false);
  let box!: HTMLElement,
    follow = true,
    was = 0,
    wasEnd = 0,
    hand = 0;
  const end = () => box.scrollHeight - box.clientHeight;
  const look = () => {
    const top = box.scrollTop,
      left = end() - top;
    // up, by a hand or while nothing became less (then the browser moves it): the reader wants to stay there
    if (left <= 2) follow = true;
    else if (top < was - 1 && (end() >= wasEnd || performance.now() - hand < 500)) follow = false;
    was = top;
    wasEnd = end();
    away.value = !follow && left > 40;
  };
  const grown = () => {
    if (follow) box.scrollTop = end();
    look();
  };
  const down = () => {
    follow = true;
    box.scrollTo({
      top: end(),
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
    });
    away.value = false;
    box.focus({ preventScroll: true });
  };
  return (
    <section class="chat" aria-label={p.label}>
      {/* log: a screen reader reads what is added, a message once it is whole (aria-busy) */}
      <div
        class="chat-box"
        role="log"
        aria-label={p.label}
        tabindex="0"
        ref={(el) => {
          box = el;
          el.addEventListener("scroll", look, { passive: true });
          for (const type of ["wheel", "touchmove", "keydown"])
            el.addEventListener(
              type,
              () => {
                hand = performance.now();
              },
              { passive: true },
            );
          // what the reader opens is what they want to see, not the end
          el.addEventListener("click", (e) => {
            if ((e.target as Element).closest("summary")) follow = false;
          });
          el.addEventListener(SAID, (e) => {
            const all = el.getElementsByClassName("msg");
            // not one of before that was put in above
            if (all[all.length - 1] !== e.target) return;
            follow = true;
            grown();
          });
          onMount(() => {
            if (typeof ResizeObserver !== "function") return;
            const size = new ResizeObserver(grown);
            size.observe(el);
            size.observe(el.firstElementChild!);
            onCleanup(() => size.disconnect());
          });
        }}
      >
        <div class="chat-list">{p.children}</div>
      </div>
      <div class="chat-foot">
        <button
          type="button"
          class="chat-down"
          aria-label={words.latest}
          hidden={() => !away.value}
          onClick={down}
        >
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="M8 3v10M3.5 8.5 8 13l4.5-4.5" />
          </svg>
        </button>
        {p.foot}
      </div>
    </section>
  );
}

export interface MessageProps {
  /** user: the reader. */
  from: "user" | "assistant";
  /** Who that is, when it is not "You" or "Assistant": for screen readers. */
  name?: string;
  /** Beside it: an <Avatar>. */
  avatar?: Child;
  /** It is still being written. */
  live?: boolean | (() => boolean);
  /** What the copy button copies. Left out or empty: no such button. */
  copy?: string | (() => string);
  /** Asks for the answer again: a button under it. */
  onRetry?: () => void;
  /** More buttons under it. */
  actions?: Child;
  /** What went wrong, said under what had come. */
  error?: string | null | (() => string | null | undefined);
  words?: Partial<ChatWords & Pick<EntryWords, "copy" | "copied" | "copyFailed">>;
  children?: Child;
}
export function Message(p: MessageProps) {
  const words = { ...CHAT_WORDS, ...p.words },
    live = () => !!now(p.live),
    copies = computed(() => !!now(p.copy)),
    retries = () => !!p.onRetry;
  return (
    <article
      class="msg"
      data-from={() => p.from}
      aria-label={() => p.name ?? words[p.from]}
      aria-busy={live}
      ref={(el) =>
        onMount(() => {
          if (p.from === "user") el.dispatchEvent(new CustomEvent(SAID, { bubbles: true }));
        })
      }
    >
      {p.avatar && <div class="msg-face">{p.avatar}</div>}
      <div class="msg-main">
        <div class="msg-body">{p.children}</div>
        {() => live() && <span class="msg-more" aria-hidden="true" />}
        {() => {
          const said = now(p.error);
          return (
            said && (
              <p class="msg-error" role="alert">
                {said}
              </p>
            )
          );
        }}
        <div class="msg-foot" hidden={live}>
          {() =>
            copies.value && (
              <CopyButton
                kind="quiet"
                size="small"
                text={() => now(p.copy) ?? ""}
                words={p.words}
              />
            )
          }
          {() =>
            retries() && (
              <Button kind="quiet" size="small" onClick={() => p.onRetry?.()}>
                {words.retry}
              </Button>
            )
          }
          {p.actions}
        </div>
      </div>
    </article>
  );
}

export type Suggestion = string | { label: string; text: string };
/** Questions to begin with, or to go on with: pressed, one is asked. */
export const Suggestions = (p: {
  /** What they are, over them: "Try asking" */
  label: string;
  hideLabel?: boolean;
  /** text: what is asked, when the button says less. */
  items: readonly Suggestion[] | (() => readonly Suggestion[]);
  onPick: (text: string) => void;
}) => (
  <div class="hints" role="group" aria-label={p.label}>
    <span class={{ "ui-sr": p.hideLabel }} aria-hidden="true">
      {p.label}
    </span>
    <ul>
      {() =>
        (now(p.items) ?? []).map((x) => {
          const s = typeof x === "string" ? { label: x, text: x } : x;
          return (
            <li>
              <button type="button" onClick={() => p.onPick(s.text)}>
                {s.label}
              </button>
            </li>
          );
        })
      }
    </ul>
  </div>
);
