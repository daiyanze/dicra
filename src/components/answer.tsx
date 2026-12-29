/**
 * What an answer is made of: text that is still being written, and where it comes from.
 *
 *   <Markdown text={() => part.value.text} live={() => message.value.live} sources={found} />
 *   <Markdown text={answer} draw={{ chart: (code) => <LineChart {...JSON.parse(code)} /> }} />        ```chart ... ``` in the text becomes a chart
 *   <Sources items={[{ title: "Orders, December", url: "/orders?m=12", note: "1,284 rows" }]} />
 *
 * Give text all that has come so far. It is drawn once a frame, and only the block being written: what stands above keeps its elements, and with
 * them what the reader selected. The text is a model's, so nothing in it runs: HTML is shown as text, links open in a tab of their own, and a
 * picture is a link, since its address could carry what the model has read to another site. Looks: shapes/chat.css.
 */
/** @jsxRuntime automatic */
/** @jsxImportSource dicranum */
import { esc, raw } from "../html";
import { Catch, type Child } from "../jsx-runtime";
import { For } from "../list";
import { markdownStream, type MdBlock } from "../markdown";
import { computed, effect, onCleanup, signal, untrack } from "../reactive";
import { CHAT_WORDS, type ChatWords, type EntryWords } from "../words";
import { CopyButton } from "./text";

export interface SourceItem {
  title: string;
  /** Left out: it is named, and leads nowhere. */
  url?: string;
  /** What was taken from it: "1,284 rows", "page 12". */
  note?: string;
}
/** A value, or a function that reads a signal. */
export const now = <T,>(v: T | (() => T)): T => (typeof v === "function" ? (v as () => T)() : v);

const AWAY = `target="_blank" rel="noopener noreferrer"`,
  isAway = (url: string) => /^(https?:)?\/\//i.test(url);
/** Links that a model wrote stay harmless in href: only the web, mail and addresses of the app. */
const safe = (url: string) => (/^(https?:|mailto:|[/#?.])/i.test(url) ? url : undefined);

/** The HTML that markdown.ts wrote, for a place in the middle of a page. */
function settle(html: string, sources: readonly SourceItem[], words: ChatWords): string {
  const out = html
    // the page has its own h1 and h2, and two answers may have the same heading
    .replace(
      /<(\/?)h([1-6])(?: id="[^"]*")?>/g,
      (_, end: string, n: string) => `<${end}h${Math.min(6, Number(n) + 2)}>`,
    )
    .replace(
      /<img src="([^"]*)" alt="([^"]*)"[^>]*>/g,
      (_, src: string, alt: string) => `<a href="${src}">${alt || src}</a>`,
    )
    .replace(/<a href="((?:https?:)?\/\/)/gi, `<a ${AWAY} href="$1`);
  if (!sources.length) return out;
  // [2] in the text, but not in code or in a link
  return out.replace(
    /<(pre|code|a)\b[\s\S]*?<\/\1>| ?\[(\d{1,3})\]/g,
    (all: string, _tag: string | undefined, n: string | undefined) => {
      const s = n && sources[Number(n) - 1];
      if (!s) return all;
      const says = `aria-label="${esc(words.source(Number(n), s.title))}" title="${esc(s.title)}"`,
        url = s.url && safe(s.url);
      return url
        ? `<a class="cite" ${says} ${isAway(url) ? AWAY : ""} href="${esc(url)}">${n}</a>`
        : `<span class="cite" role="note" ${says}>${n}</span>`;
    },
  );
}

const Code = ({
  lang,
  text,
  words,
}: {
  lang: string;
  text: () => string;
  words: MarkdownProps["words"];
}) => (
  <div class="chat-code">
    <div>
      <span>{lang}</span>
      <CopyButton kind="quiet" size="small" text={text} words={words} />
    </div>
    <pre tabindex="0">
      <code>{text}</code>
    </pre>
  </div>
);

export interface MarkdownProps {
  /** All of it so far. */
  text: string | (() => string);
  /** More is coming: what is not closed yet at the end is shown as if it were. */
  live?: boolean | (() => boolean);
  /** [1] in the text leads to the first of them. */
  sources?: readonly SourceItem[] | (() => readonly SourceItem[]);
  /** Fenced code of these languages is drawn by the page, once all of it is there: { chart: (code) => <LineChart {...JSON.parse(code)} /> }. If that fails the code is shown. */
  draw?: { [lang: string]: (code: string) => Child };
  words?: Partial<ChatWords & Pick<EntryWords, "copy" | "copied" | "copyFailed">>;
}
export function Markdown(p: MarkdownProps) {
  const words = { ...CHAT_WORDS, ...p.words },
    read = markdownStream(),
    text = () => now(p.text) ?? "",
    live = () => !!now(p.live),
    list = signal<MdBlock[]>(untrack(() => read(text(), live()))),
    sources = computed(() => now(p.sources) ?? []);
  let frame = 0,
    first = true;
  const show = () => {
    cancelAnimationFrame(frame);
    frame = 0;
    list.value = untrack(() => read(text(), live()));
  };
  effect(() => {
    text();
    const more = live();
    if (first) first = false;
    // a tab in the background gets no frames, and the last words must not wait for one
    else if (!more || document.hidden) show();
    else frame ||= requestAnimationFrame(show);
  });
  onCleanup(() => {
    if (frame) cancelAnimationFrame(frame);
  });
  return (
    <div class="prose chat-text">
      <For each={list} key={(b) => `${b.n} ${b.code ? b.code.lang : "."}`}>
        {(b) => {
          const code = b.peek().code;
          if (!code) {
            const html = computed(() => settle(b.value.html, sources.value, words));
            return <>{() => raw(html.value)}</>;
          }
          const { lang } = code,
            draw = p.draw?.[lang],
            own = () => <Code lang={lang} words={p.words} text={() => b.value.code!.text} />;
          if (!draw) return own();
          const whole = computed(() => b.value.code!.whole);
          return (
            <div class="chat-draw">
              {() =>
                whole.value ? (
                  <Catch fallback={own}>
                    {() => untrack(() => draw(b.peek().code!.text)) as Child}
                  </Catch>
                ) : (
                  <p class="chat-wait">{words.drawing}</p>
                )
              }
            </div>
          );
        }}
      </For>
    </div>
  );
}

/** Where an answer comes from, in the order of the numbers in it. */
export function Sources(p: {
  items: readonly SourceItem[] | (() => readonly SourceItem[]);
  /** Open at first. */
  open?: boolean;
  words?: Partial<ChatWords>;
}) {
  const words = { ...CHAT_WORDS, ...p.words },
    items = () => now(p.items) ?? [];
  return (
    <>
      {() =>
        items().length > 0 && (
          <details class="step sources" open={untrack(() => p.open)}>
            <summary>
              <span>{words.sources(items().length)}</span>
            </summary>
            <ol>
              {items().map((s) => {
                const url = s.url && safe(s.url);
                return (
                  <li>
                    {url ? (
                      <a
                        href={url}
                        target={isAway(url) ? "_blank" : undefined}
                        rel={isAway(url) ? "noopener noreferrer" : undefined}
                      >
                        {s.title}
                      </a>
                    ) : (
                      <span>{s.title}</span>
                    )}
                    {s.note && <small>{s.note}</small>}
                  </li>
                );
              })}
            </ol>
          </details>
        )
      }
    </>
  );
}
