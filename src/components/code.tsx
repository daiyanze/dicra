/**
 * A piece of code with its words in colour, its language or its file, and a button that copies it.
 *
 *   <CodeBlock lang="ts" code={source} />
 *   <CodeBlock name="orders.sql" lang="sql" code={query} numbers marks={[3, 4]} />
 *   <CodeBlock lang="diff" code={patch} />                                             lines that begin with + and −
 *   <CodeBlock lang="json" code={() => answer.value} style="--codebox-h:240px" />      code that is still being written
 *
 * <Markdown> shows the code of an answer with it. When the code changes, only the lines that differ are drawn again. What it knows: JavaScript and TypeScript, JSON,
 * HTML, CSS, SQL, Python, Ruby, PHP, shell, YAML and TOML, and the languages with braces (Java, C, C#, Go, Rust, Swift, Kotlin ...); others are shown plain.
 * To write code in: an editor of its own, such as CodeMirror. Looks: shapes/code.css.
 */
/** @jsxRuntime automatic */
/** @jsxImportSource dicranum */
import { raw } from "../html";
import type { Child } from "../jsx-runtime";
import { For } from "../list";
import { computed } from "../reactive";
import { codeLines } from "../syntax";
import type { EntryWords } from "../words";
import { CopyButton } from "./text";

export interface CodeBlockProps {
  code: string | (() => string);
  /** "ts", "json", "sql", "python" ...; "diff" colours the lines that came and went. Left out: plain text. */
  lang?: string;
  /** The file it is from, in place of the language: "src/app.ts" */
  name?: string;
  /** The lines are numbered: true, or the number of the first. */
  numbers?: boolean | number;
  /** The lines to point out, by the numbers they are shown with. */
  marks?: readonly number[];
  /** Long lines go on in the next one. Otherwise the box scrolls. */
  wrap?: boolean;
  /** More beside the copy button. */
  actions?: Child;
  /** How high it gets: "--codebox-h:240px". */
  style?: string;
  words?: Partial<Pick<EntryWords, "copy" | "copied" | "copyFailed">>;
}
interface Line {
  n: number;
  html: string;
  /** Its number as it is shown, all of them equally wide. */
  no?: string;
}
export function CodeBlock(p: CodeBlockProps) {
  // p is read where it is used: in the other frameworks each of them may change
  const text = () => (typeof p.code === "function" ? p.code() : p.code),
    lang = () => p.lang ?? "",
    name = () => p.name || lang(),
    first = () => (typeof p.numbers === "number" ? p.numbers : 1),
    marks = computed(() => new Set(p.marks)),
    diff = computed(() => /^(diff|patch)$/i.test(lang()));
  let last: Line[] = [];
  const lines = computed(() => {
    const all = codeLines(text(), lang()),
      from = first(),
      numbers = p.numbers !== undefined && p.numbers !== false,
      wide = String(from + all.length - 1).length;
    // a line that is as it was stays the same object: nothing in it is drawn again
    return (last = all.map((l, i) => {
      const no = numbers ? String(from + i).padStart(wide) : undefined,
        html = i < all.length - 1 ? `${l}\n` : l,
        was = last[i];
      return was?.html === html && was.no === no ? was : { n: i, html, no };
    }));
  });
  const mark = ({ n, html }: Line) => {
    if (marks.value.has(first() + n)) return "on";
    if (!diff.value || /^(\+\+\+|---) /.test(html)) return undefined;
    if (html.startsWith("@@")) return "at";
    return html[0] === "+" ? "add" : html[0] === "-" ? "gone" : undefined;
  };
  return (
    <div
      class="codebox"
      role="group"
      aria-label={() => name() || undefined}
      data-wrap={() => p.wrap}
      style={p.style}
    >
      <div class="codebox-head">
        <span>{name}</span>
        {p.actions}
        <CopyButton kind="quiet" size="small" text={text} words={p.words} />
      </div>
      <pre tabindex="0">
        <code>
          <For each={lines} key={(l) => l.n}>
            {(l) => (
              <span class="codebox-line" data-no={() => l.value.no} data-mark={() => mark(l.value)}>
                {() => raw(l.value.html)}
              </span>
            )}
          </For>
        </code>
      </pre>
    </div>
  );
}
