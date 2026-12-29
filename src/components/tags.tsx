/**
 * Several short words in one field: labels, addresses, names that no list holds.
 *
 *   <TagsField label="Labels" value={labels} suggest={["urgent", "gift"]} />        labels = signal<string[]>([])
 *
 * Enter, a comma, or leaving the field takes what is typed; a list that is pasted becomes several; the rubber takes the last one. To choose from a fixed list:
 * <MultiSelect>. Looks: shapes/tags.css over field.css, chips.css.
 */
/** @jsxRuntime automatic */
/** @jsxImportSource dicranum */
import type { Child } from "../jsx-runtime";
import { signal, type Signal } from "../reactive";
import { FILTER_WORDS, type FilterWords } from "../words";

let made = 0;
export function TagsField({
  label,
  hideLabel,
  value,
  name,
  hint,
  suggest,
  max = Infinity,
  check,
  placeholder,
  disabled,
  id = `tags-${++made}`,
  words: said,
}: {
  label: string;
  hideLabel?: boolean;
  value: Signal<string[]>;
  /** Its name in the values of a form: a list, as from several boxes of one name. */
  name?: string;
  hint?: Child;
  /** Words the browser offers while one is typed. */
  suggest?: readonly string[];
  /** The most it takes. */
  max?: number;
  /** What is wrong with one, in words: it is not taken then. */
  check?: (tag: string) => string | undefined | false;
  placeholder?: string;
  disabled?: boolean;
  id?: string;
  words?: Partial<FilterWords>;
}) {
  const words = { ...FILTER_WORDS, ...said },
    wrong = signal("");
  let input!: HTMLInputElement;
  /** Takes what it can of the text; the rest stays in the field, with a word about it. */
  const take = (text: string) => {
    const next = [...value.peek()];
    let rest = "",
      bad = "";
    for (const t of text.split(/[,;\n\t]/)) {
      const tag = t.trim();
      if (!tag || next.includes(tag)) continue;
      const no = check?.(tag);
      if (no || next.length >= max) {
        rest ||= tag;
        bad ||= no || "";
      } else next.push(tag);
    }
    input.value = rest;
    wrong.value = bad;
    if (next.length !== value.peek().length) value.value = next;
  };
  const drop = (tag: string) => {
    value.value = value.peek().filter((x) => x !== tag);
    input.focus();
  };
  return (
    <div class="fld tags">
      <label for={id} class={{ "ui-sr": hideLabel }}>
        {label}
      </label>
      <div
        class="tags-box chips"
        data-off={disabled}
        onPointerDown={(e) => {
          if (e.target !== e.currentTarget) return;
          e.preventDefault();
          input.focus();
        }}
      >
        {() =>
          value.value.map((t) => (
            <span class="chip">
              <span>{t}</span>
              <button
                type="button"
                aria-label={words.remove(t)}
                disabled={disabled}
                onClick={() => drop(t)}
              >
                ×
              </button>
              {name && <input type="hidden" name={name} value={t} />}
            </span>
          ))
        }
        <input
          id={id}
          type="text"
          autocomplete="off"
          enterkeyhint="enter"
          list={suggest && `${id}-list`}
          placeholder={placeholder}
          disabled={disabled}
          aria-describedby={`${id}-wrong${hint ? ` ${id}-hint` : ""}`}
          aria-invalid={() => (wrong.value ? "true" : undefined)}
          ref={(el) => {
            input = el;
          }}
          onInput={(e) => {
            wrong.value = "";
            if (/[,;\n\t]/.test(e.currentTarget.value)) take(e.currentTarget.value);
          }}
          onPaste={(e) => {
            // a field of one line would drop the ends of the lines
            const text = e.clipboardData?.getData("text") ?? "";
            if (!/[,;\n\t]/.test(text)) return;
            e.preventDefault();
            take(input.value + text);
          }}
          onChange={() => take(input.value)}
          onKeyDown={(e) => {
            // an input method may be at work: Enter chooses its word then
            if (e.isComposing) return;
            if (e.key === "Enter" && input.value.trim()) {
              e.preventDefault();
              take(input.value);
            } else if (e.key === "Backspace" && !input.value && value.peek().length) {
              e.preventDefault();
              value.value = value.peek().slice(0, -1);
            }
          }}
        />
      </div>
      {suggest && (
        <datalist id={`${id}-list`}>
          {() => suggest.filter((s) => !value.value.includes(s)).map((s) => <option value={s} />)}
        </datalist>
      )}
      <small class="ui-error" id={`${id}-wrong`} role="status">
        {wrong}
      </small>
      {hint && (
        <span class="form-hint" id={`${id}-hint`}>
          {hint}
        </span>
      )}
    </div>
  );
}
