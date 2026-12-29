/**
 * Where a message to a model is written.
 *
 *   <Composer onSend={(text, files) => ask(text, files)} busy={() => busy.value} onStop={() => run.abort()} />
 *   <Composer onSend={ask} attach={{ accept: "image/*,.csv", maxSize: 5e6 }} tools={<ModelMenu />} value={draft} />        draft = signal("")
 *
 * Enter sends and Shift+Enter begins a new line; on a phone, where Shift is far, Enter begins a new line. Enter that ends a word of an input method (Chinese,
 * Japanese) does not send. While busy the button stops the answer, and the next message can be written already. Files come by the button, by paste, or dropped
 * on it. Looks: shapes/chat.css.
 */
/** @jsxRuntime automatic */
/** @jsxImportSource dicranum */
import type { Child } from "../jsx-runtime";
import { effect, onMount, signal, type Signal } from "../reactive";
import { CHAT_WORDS, ENTRY_WORDS, type ChatWords, type EntryWords } from "../words";
import { now } from "./answer";
import { Button } from "./button";
import { accepts, fileSize } from "./entry";

export interface ComposerProps {
  /** For screen readers: "Message" */
  label?: string;
  placeholder?: string;
  /** What is written, when the page holds it: to put a question in, or to keep a draft. */
  value?: Signal<string>;
  /** The field is empty afterwards. Return false to keep what is in it: something is missing yet. */
  onSend: (text: string, files: File[]) => unknown;
  /** An answer is on its way. */
  busy?: boolean | (() => boolean);
  /** Ends the answer. Left out: while busy nothing can be sent, and nothing stopped. */
  onStop?: () => void;
  disabled?: boolean | (() => boolean);
  /** Files can be sent along: true, or which ones. accept is as on an <input>, maxSize in bytes. */
  attach?: boolean | { accept?: string; multiple?: boolean; maxSize?: number };
  /** Beside the button for files: which model, which data. */
  tools?: Child;
  words?: Partial<ChatWords & EntryWords>;
}
export function Composer(p: ComposerProps) {
  const words = { ...CHAT_WORDS, ...ENTRY_WORDS, ...p.words },
    value = p.value ?? signal(""),
    files = signal<File[]>([]),
    wrong = signal<string[]>([]),
    over = signal(false),
    busy = () => !!now(p.busy),
    off = () => !!now(p.disabled),
    empty = () => !value.value.trim() && !files.value.length;
  let field!: HTMLTextAreaElement, picker!: HTMLInputElement;
  const rules = () => (typeof p.attach === "object" ? p.attach : {});
  const take = (list: Iterable<File>) => {
    const { accept, multiple = true, maxSize } = rules(),
      bad: string[] = [],
      good: File[] = [];
    for (const f of list)
      if (!accepts(accept, f)) bad.push(words.wrongType(f.name));
      else if (maxSize && f.size > maxSize) bad.push(words.tooBig(f.name, fileSize(maxSize)));
      else good.push(f);
    wrong.value = bad;
    if (good.length) files.value = multiple ? [...files.peek(), ...good] : [good[0]];
    field.focus();
  };
  const send = () => {
    if (busy() || off() || empty()) return;
    if (p.onSend(value.peek().trim(), files.peek()) === false) return;
    value.value = "";
    files.value = [];
    wrong.value = [];
  };
  const attaches = () => !!p.attach;
  return (
    <form
      class="send"
      data-over={() => over.value}
      onSubmit={(e) => {
        e.preventDefault();
        send();
      }}
      onDragOver={(e) => {
        if (!attaches() || off() || !e.dataTransfer?.types.includes("Files")) return;
        e.preventDefault();
        over.value = true;
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) over.value = false;
      }}
      onDrop={(e) => {
        if (!over.peek()) return;
        e.preventDefault();
        over.value = false;
        take(e.dataTransfer?.files ?? []);
      }}
      onClick={(e) => {
        // the whole box is the field
        if (e.target === e.currentTarget) field.focus();
      }}
    >
      {() =>
        files.value.length > 0 && (
          <ul class="send-files">
            {files.value.map((f) => (
              <li>
                <span>{f.name}</span>
                <small>{fileSize(f.size)}</small>
                <button
                  type="button"
                  aria-label={words.takeOut(f.name)}
                  onClick={() => {
                    files.value = files.peek().filter((x) => x !== f);
                    field.focus();
                  }}
                >
                  <span aria-hidden="true">×</span>
                </button>
              </li>
            ))}
          </ul>
        )
      }
      <textarea
        rows="1"
        aria-label={() => p.label ?? p.placeholder ?? words.send}
        placeholder={() => p.placeholder}
        disabled={off}
        ref={(el) => {
          field = el;
          effect(() => {
            if (el.value !== value.value) el.value = value.value;
          });
          onMount(() => {
            if (CSS.supports("field-sizing", "content")) return;
            effect(() => {
              void value.value;
              el.style.height = "auto";
              el.style.height = `${el.scrollHeight}px`;
            });
          });
        }}
        onInput={(e) => {
          value.value = e.currentTarget.value;
        }}
        onKeyDown={(e) => {
          // 229: Safari says that a word is done before the Enter that ended it
          if (e.key !== "Enter" || e.shiftKey || e.isComposing || e.keyCode === 229) return;
          if (matchMedia("(pointer: coarse)").matches && !e.ctrlKey && !e.metaKey) return;
          e.preventDefault();
          send();
        }}
        onPaste={(e) => {
          const list = e.clipboardData?.files;
          // a table copied from a spreadsheet comes as text and as a picture: the text is meant
          if (!attaches() || !list?.length || e.clipboardData!.types.includes("text/plain")) return;
          e.preventDefault();
          take(list);
        }}
      />
      <div class="send-foot">
        {() =>
          attaches() && (
            <>
              <input
                type="file"
                aria-label={words.attach}
                hidden
                accept={rules().accept}
                multiple={rules().multiple ?? true}
                ref={(el) => {
                  picker = el;
                }}
                onChange={(e) => {
                  take([...(e.currentTarget.files ?? [])]);
                  // the same file again is a change too
                  e.currentTarget.value = "";
                }}
              />
              <Button
                kind="quiet"
                label={words.attach}
                disabled={off}
                icon={
                  <svg viewBox="0 0 16 16">
                    <path d="M13.2 7.3 8 12.5a3.2 3.2 0 0 1-4.6-4.6l5.4-5.3a2.1 2.1 0 0 1 3 3L6.6 10.9a1 1 0 0 1-1.5-1.5l4.8-4.7" />
                  </svg>
                }
                onClick={() => picker.click()}
              />
            </>
          )
        }
        {p.tools}
        {/* one button that changes: the focus stays on it */}
        <button
          type="submit"
          class="btn send-go"
          data-kind="main"
          data-bare
          aria-label={() => (busy() && p.onStop ? words.stop : words.send)}
          disabled={() => (busy() ? !p.onStop : off() || empty())}
          onClick={(e) => {
            if (!busy()) return;
            e.preventDefault();
            p.onStop?.();
            field.focus();
          }}
        >
          <span class="btn-icon" aria-hidden="true">
            {() =>
              busy() && p.onStop ? (
                <svg viewBox="0 0 16 16">
                  <rect class="full" x="4" y="4" width="8" height="8" rx="1.5" />
                </svg>
              ) : (
                <svg viewBox="0 0 16 16">
                  <path d="M8 13V3M3.5 7.5 8 3l4.5 4.5" />
                </svg>
              )
            }
          </span>
        </button>
      </div>
      <div role="alert">{() => wrong.value.map((w) => <small class="ui-error">{w}</small>)}</div>
    </form>
  );
}
