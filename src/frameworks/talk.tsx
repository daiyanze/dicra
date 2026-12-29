/**
 * dicranum's parts for a talk with a model, with props that any framework can give: see parts.tsx. Theirs are read where they are used, so each is
 * followed as it changes; only the words and the labels of the buttons are read once.
 */
/** @jsxRuntime automatic */
/** @jsxImportSource dicranum */
import * as answer from "../components/answer";
import type { SourceItem } from "../components/answer";
import * as chat from "../components/chat";
import type { Suggestion } from "../components/chat";
import * as composer from "../components/composer";
import * as work from "../components/work";
import type { ToolState } from "../components/work";
import * as block from "../components/code";
import type { Child } from "../jsx-runtime";
import type { ChatWords, EntryWords } from "../words";
import { Slot } from "./core";
import { held, piece } from "./parts";

/** The page's props, with some of them in place of the page's. */
const over = <P extends object, O extends object>(p: P, own: O) =>
  new Proxy(p, {
    get: (_, k) => (k in own ? own[k as keyof O] : p[k as keyof P]),
  }) as unknown as Omit<P, keyof O> & O;
type Words = Partial<ChatWords & Pick<EntryWords, "copy" | "copied" | "copyFailed">>;

export interface ChatProps<N = never> {
  /** What it is about, for screen readers: "Ask about orders" */
  label: string;
  /** Under the messages, and always in sight: the <Composer>. */
  foot?: N;
  words?: Partial<ChatWords>;
  children?: N;
}
export const Chat = (p: ChatProps<unknown>): Child =>
  chat.Chat(over(p, { foot: piece(() => p.foot), children: piece(() => p.children) }));

export interface MessageProps<N = never> {
  /** user: the reader. */
  from: "user" | "assistant";
  /** Who that is, when it is not "You" or "Assistant": for screen readers. */
  name?: string;
  /** Beside it. */
  avatar?: N;
  /** It is still being written. */
  live?: boolean;
  /** What the copy button copies. Left out: no such button. */
  copy?: string;
  /** Asks for the answer again: a button under it. */
  onRetry?: () => void;
  /** More buttons under it. */
  actions?: N;
  /** What went wrong, said under what had come. */
  error?: string | null;
  words?: Words;
  children?: N;
}
export const Message = (p: MessageProps<unknown>): Child =>
  chat.Message(
    over(p, {
      avatar: piece(() => p.avatar),
      actions: piece(() => p.actions),
      children: piece(() => p.children),
    }),
  );

export interface SuggestionsProps {
  /** What they are, over them: "Try asking" */
  label: string;
  hideLabel?: boolean;
  /** text: what is asked, when the button says less. */
  items: readonly Suggestion[];
  onPick: (text: string) => void;
}
export const Suggestions = (p: SuggestionsProps): Child =>
  chat.Suggestions(over(p, { items: () => p.items }));

export interface MarkdownProps<N = never> {
  /** All of it so far. */
  text: string;
  /** More is coming: what is not closed yet at the end is shown as if it were. */
  live?: boolean;
  /** [1] in the text leads to the first of them. */
  sources?: readonly SourceItem[];
  /** Fenced code of these languages is drawn by the page, once all of it is there: { chart: (code) => <MyChart data={JSON.parse(code)} /> } */
  draw?: { [lang: string]: (code: string) => N };
  words?: Words;
}
export const Markdown = (p: MarkdownProps<unknown>): Child =>
  answer.Markdown(
    over(p, {
      draw: Object.fromEntries(
        Object.keys(p.draw ?? {}).map((lang) => [
          lang,
          (code: string) => (
            <Slot<string> of={(...given: [string]) => p.draw?.[lang]?.(...given)} args={code} />
          ),
        ]),
      ),
    }),
  );

export interface CodeBlockProps<N = never> {
  code: string;
  /** "ts", "json", "sql", "python" ...; "diff" colours the lines that came and went. Left out: plain text. */
  lang?: string;
  /** The file it is from, in place of the language. */
  name?: string;
  /** The lines are numbered: true, or the number of the first. */
  numbers?: boolean | number;
  /** The lines to point out, by the numbers they are shown with. */
  marks?: readonly number[];
  /** Long lines go on in the next one. */
  wrap?: boolean;
  /** More beside the copy button. */
  actions?: N;
  words?: Partial<Pick<EntryWords, "copy" | "copied" | "copyFailed">>;
}
export const CodeBlock = (p: CodeBlockProps<unknown>): Child =>
  block.CodeBlock(
    over(p, { code: () => p.code, actions: piece(() => p.actions), style: undefined }),
  );

export interface SourcesProps {
  items: readonly SourceItem[];
  /** Open at first. */
  open?: boolean;
  words?: Partial<ChatWords>;
}
export const Sources = (p: SourcesProps): Child =>
  answer.Sources(over(p, { items: () => p.items }));

export interface ComposerProps<N = never> {
  /** For screen readers: "Message" */
  label?: string;
  placeholder?: string;
  /** What is written, when the page holds it: to put a question in, or to keep a draft. */
  value?: string | null;
  onChange?: (value: string) => void;
  /** The field is empty afterwards. Return false to keep what is in it. */
  onSend: (text: string, files: File[]) => unknown;
  /** An answer is on its way. */
  busy?: boolean;
  /** Ends the answer. Left out: while busy nothing can be sent, and nothing stopped. */
  onStop?: () => void;
  disabled?: boolean;
  /** Files can be sent along: true, or which ones. accept is as on an <input>, maxSize in bytes. */
  attach?: boolean | { accept?: string; multiple?: boolean; maxSize?: number };
  /** Beside the button for files: which model, which data. */
  tools?: N;
  words?: Partial<ChatWords & EntryWords>;
}
export const Composer = (p: ComposerProps<unknown>): Child =>
  composer.Composer(
    over(p, {
      value: held<string>({ value: () => p.value, tell: (v) => p.onChange?.(v), none: "" }),
      tools: piece(() => p.tools),
    }),
  );

export interface ThinkingProps {
  /** Markdown, all of it so far. */
  text: string;
  /** It is still thinking. */
  live?: boolean;
  /** How long it took. Left out, it is measured here while live is true. */
  seconds?: number;
  /** Open at first. */
  open?: boolean;
  words?: Partial<ChatWords>;
}
export const Thinking = (p: ThinkingProps): Child => work.Thinking(p);

export interface ToolCallProps<N = never> {
  /** In words of the reader's: "Looked up the orders", not "query_orders". */
  label: string;
  state: ToolState;
  /** What came of it, in short: "1,284 rows" */
  note?: string;
  /** An object, or text. */
  input?: unknown;
  output?: unknown;
  /** Why it failed. It is on show without opening. */
  error?: string;
  /** In place of the output as text: a table of it. */
  children?: N;
  /** Open at first. */
  open?: boolean;
  words?: Partial<ChatWords>;
}
export const ToolCall = (p: ToolCallProps<unknown>): Child =>
  work.ToolCall(
    over(p, { children: p.children === undefined ? undefined : piece(() => p.children) }),
  );

export interface ApprovalProps<N = never> {
  /** A question: "Refund 3 orders?" */
  title: string;
  /** What the buttons say: "Refund", "Leave them". */
  yes?: string;
  no?: string;
  /** It takes something away, or cannot be undone. */
  danger?: boolean;
  /** What was answered, when the page holds it; null while nobody has. Without it the part does. */
  answer?: boolean | null;
  /** A promise keeps the button busy. If it fails, the question stands again. */
  onAnswer: (yes: boolean) => unknown;
  words?: Partial<ChatWords>;
  /** What will be done, with its numbers. */
  children?: N;
}
export const Approval = (p: ApprovalProps<unknown>): Child =>
  work.Approval(over(p, { children: piece(() => p.children) }));

export { toolState } from "../components/work";
export type { SourceItem, Suggestion, ToolState };
