/**
 * Fields a hand moves, fills or drops something on: a slider, stars, a code from a message, files.
 *
 *   <Slider label="Volume" value={volume} text={(v) => `${v}%`} />                      volume = signal(40)
 *   <Slider label="Price" value={price} max={500} />                                   price = signal<[number, number]>([50, 200]): two ends
 *   <Rating label="How was it?" name="stars" />        <Rating label="Rated" value={4.3} />        a number: only shown
 *   <CodeField name="code" label="The code we sent you" length={6} onFull={(code) => check.run(code)} />
 *   <FileField label="Photos" value={files} accept="image/*" multiple maxSize={5e6} />      files = signal<File[]>([])
 *
 * They are the browser's own inputs with another look. In a <Form> give name, elsewhere value, or both; files are in no form's values: send the signal's.
 * Looks: shapes/entry.css.
 */
/** @jsxRuntime automatic */
/** @jsxImportSource dicranum */
import type { Child } from "../jsx-runtime";
import { effect, onMount, signal, type Signal } from "../reactive";
import { ENTRY_WORDS, type EntryWords } from "../words";

let made = 0;
interface Named {
  label: string;
  /** The label is only for screen readers. */
  hideLabel?: boolean;
  /** Its name in the values of a form. */
  name?: string;
  hint?: Child;
  required?: boolean;
  disabled?: boolean;
  /** One of a kind on the page. Give it when the page is drawn on a server first. */
  id?: string;
}
const Must = ({ on }: { on?: boolean }) =>
  on ? (
    <span class="form-must" aria-hidden="true">
      {" *"}
    </span>
  ) : null;
const Below = ({ p, id }: { p: Named; id: string }) => (
  <>
    <small class="ui-error" data-error-for={p.name} />
    {p.hint && (
      <span class="form-hint" id={`${id}-hint`}>
        {p.hint}
      </span>
    )}
  </>
);

export interface SliderProps extends Named {
  /** One number, or the two ends of a span. In a form two ends are "price-min" and "price-max" of name="price". */
  value?: Signal<number> | Signal<[number, number]>;
  min?: number;
  max?: number;
  step?: number;
  /** What stands beside the label, and what a screen reader says. */
  text?: (value: number) => string;
}
export function Slider({ value, min = 0, max = 100, step = 1, text = String, ...p }: SliderProps) {
  const id = p.id ?? `slide-${++made}`,
    first = value?.peek() ?? min,
    two = Array.isArray(first),
    now = signal<readonly number[]>(two ? first : [first as number]),
    inputs: HTMLInputElement[] = [];
  const read = () => {
    now.value = inputs.map((x) => x.valueAsNumber);
  };
  onMount(() => {
    read();
    if (value)
      effect(() => {
        const v = value.value,
          all = Array.isArray(v) ? v : [v];
        all.forEach((n, i) => {
          if (inputs[i].valueAsNumber !== n) inputs[i].value = String(n);
        });
        read();
      });
  });
  const part = (n: number) => (max > min ? (n - min) / (max - min) : 0);
  const end = (i: number) => (
    <input
      type="range"
      id={i ? `${id}-to` : id}
      name={p.name && (two ? `${p.name}-${i ? "max" : "min"}` : p.name)}
      min={min}
      max={max}
      step={step}
      value={String(two ? (first as number[])[i] : first)}
      disabled={p.disabled}
      aria-label={two ? `${p.label}, ${i ? text(max) : text(min)}` : undefined}
      aria-valuetext={() => text(now.value[i])}
      aria-describedby={p.hint ? `${id}-hint` : undefined}
      ref={(el) => {
        inputs[i] = el;
        el.addEventListener("filled", read);
      }}
      onInput={(e) => {
        // the ends meet and do not pass one another
        if (two) {
          const other = inputs[1 - i].valueAsNumber,
            v = e.currentTarget.valueAsNumber;
          if (i ? v < other : v > other) e.currentTarget.value = String(other);
        }
        read();
        if (value) (value as Signal<unknown>).value = two ? [...now.peek()] : now.peek()[0];
      }}
    />
  );
  return (
    <div class="fld slide">
      <label for={id} class={{ "ui-sr": p.hideLabel }}>
        {p.label}
      </label>
      <output class="slide-now" for={two ? `${id} ${id}-to` : id}>
        {() => now.value.map(text).join(" – ")}
      </output>
      <div
        class="slide-line"
        data-two={two}
        style={() =>
          `--slide-from:${two ? part(now.value[0]) : 0};--slide-to:${part(now.value.at(-1)!)}`
        }
      >
        {end(0)}
        {two && end(1)}
      </div>
      <Below p={p} id={id} />
    </div>
  );
}

const STAR = "M8 1.6l1.97 4 4.42.64-3.2 3.12.76 4.4L8 11.69l-3.95 2.07.76-4.4-3.2-3.12 4.42-.64z";
const Star = () => (
  <svg viewBox="0 0 16 16" aria-hidden="true">
    <path d={STAR} />
  </svg>
);
/** Stars to give, or, with a number for its value, stars that were given: 4.3 fills a part of the fifth. */
export function Rating({
  value,
  max = 5,
  words: said,
  ...p
}: Named & { value?: Signal<number> | number; max?: number; words?: Partial<EntryWords> }) {
  const words = { ...ENTRY_WORDS, ...said },
    id = p.id ?? `stars-${++made}`,
    all = Array.from({ length: max }, (_, i) => i + 1);
  if (typeof value === "number")
    return (
      <span
        class="stars"
        role="img"
        aria-label={`${p.label}: ${words.stars(value, max)}`}
        style={`--stars:${value / max}`}
        data-shown
      >
        <span>{all.map(Star)}</span>
        <span>{all.map(Star)}</span>
      </span>
    );
  return (
    <fieldset
      class="stars"
      aria-describedby={p.hint ? `${id}-hint` : undefined}
      ref={(box) => {
        if (!value) return;
        box.addEventListener("change", (e) => {
          value.value = Number((e.target as HTMLInputElement).value);
        });
        onMount(() =>
          effect(() => {
            for (const r of box.querySelectorAll("input"))
              r.checked = Number(r.value) === value.value;
          }),
        );
      }}
    >
      <legend class={{ "ui-sr": p.hideLabel }}>
        {p.label}
        <Must on={p.required} />
      </legend>
      <div class="stars-list">
        {all.map((n) => (
          <label>
            <input
              type="radio"
              name={p.name ?? id}
              value={String(n)}
              checked={value?.peek() === n}
              required={p.required}
              disabled={p.disabled}
              aria-label={words.stars(n, max)}
            />
            <Star />
          </label>
        ))}
      </div>
      <Below p={p} id={id} />
    </fieldset>
  );
}

/** A short code from a message or an app: one field that looks like a box for each sign. A phone offers the code by itself. */
export function CodeField({
  value,
  length = 6,
  letters,
  onFull,
  ...p
}: Named & {
  value?: Signal<string>;
  length?: number;
  /** Letters as well as digits. */
  letters?: boolean;
  /** Runs when the last sign is in. */
  onFull?: (code: string) => void;
}) {
  const id = p.id ?? `code-${++made}`,
    clean = (s: string) =>
      s
        .toUpperCase()
        .replace(letters ? /[^0-9A-Z]/g : /\D/g, "")
        .slice(0, length);
  return (
    <div class="fld">
      <label for={id} class={{ "ui-sr": p.hideLabel }}>
        {p.label}
        <Must on={p.required} />
      </label>
      <div class="code" style={`--code-n:${length}`}>
        {Array.from({ length }, () => (
          <i aria-hidden="true" />
        ))}
        <input
          id={id}
          name={p.name}
          type="text"
          inputmode={letters ? "text" : "numeric"}
          autocomplete="one-time-code"
          autocapitalize="characters"
          spellcheck="false"
          pattern={`[0-9A-Z]{${length}}`}
          required={p.required}
          disabled={p.disabled}
          aria-describedby={p.hint ? `${id}-hint` : undefined}
          ref={(el) => {
            if (value)
              effect(() => {
                if (el.value !== value.value) el.value = clean(value.value);
              });
          }}
          onInput={(e) => {
            const el = e.currentTarget,
              was = el.value,
              at = el.selectionStart ?? was.length,
              code = clean(was);
            // "123 456" pasted from the message; the caret stays behind the sign it was behind
            if (code !== was) {
              el.value = code;
              const to = clean(was.slice(0, at)).length;
              el.setSelectionRange(to, to);
            }
            if (value) value.value = code;
            if (code.length === length) onFull?.(code);
          }}
        />
      </div>
      <Below p={p} id={id} />
    </div>
  );
}

/** 5.2 MB */
export const fileSize = (n: number) => {
  const at = n < 1000 ? 0 : Math.min(3, Math.floor(Math.log10(n) / 3)),
    v = n / 1000 ** at;
  return `${v < 10 && at ? v.toFixed(1) : Math.round(v)} ${["B", "KB", "MB", "GB"][at]}`;
};
/** What accept="image/*,.pdf" lets in. A browser does not check what is dropped. */
export const accepts = (accept: string | undefined, f: { name: string; type: string }) =>
  !accept ||
  accept.split(",").some((a) => {
    const k = a.trim().toLowerCase();
    return k.startsWith(".")
      ? f.name.toLowerCase().endsWith(k)
      : k.endsWith("/*")
        ? f.type.startsWith(k.slice(0, -1))
        : f.type === k;
  });

/** Files chosen, or dropped on it. They are not sent: read the signal in your action, `const body = new FormData()`. */
export function FileField({
  value,
  accept,
  multiple,
  maxSize,
  words: said,
  ...p
}: Named & {
  value: Signal<File[]>;
  /** As on an <input>: "image/*,.pdf". */
  accept?: string;
  multiple?: boolean;
  /** The most bytes one may have. */
  maxSize?: number;
  words?: Partial<EntryWords>;
}) {
  const words = { ...ENTRY_WORDS, ...said },
    id = p.id ?? `file-${++made}`,
    over = signal(false),
    wrong = signal<string[]>([]);
  let input!: HTMLInputElement;
  const take = (list: Iterable<File>) => {
    const bad: string[] = [],
      good: File[] = [];
    for (const f of list)
      if (!accepts(accept, f)) bad.push(words.wrongType(f.name));
      else if (maxSize && f.size > maxSize) bad.push(words.tooBig(f.name, fileSize(maxSize)));
      else good.push(f);
    wrong.value = bad;
    if (good.length) value.value = multiple ? [...value.peek(), ...good] : [good[0]];
  };
  // the input holds the same files: required is met by them, and a form of the page's own sends them
  const keep = () =>
    effect(() => {
      const files = value.value;
      if (typeof DataTransfer !== "function") return;
      const t = new DataTransfer();
      for (const f of files) t.items.add(f);
      input.files = t.files;
    });
  return (
    <div class="fld file">
      <label for={id} class={{ "ui-sr": p.hideLabel }}>
        {p.label}
        <Must on={p.required} />
      </label>
      <label
        class="file-drop"
        data-over={() => over.value}
        data-off={p.disabled}
        onDragOver={(e) => {
          e.preventDefault();
          if (!p.disabled) over.value = true;
        }}
        onDragLeave={() => {
          over.value = false;
        }}
        onDrop={(e) => {
          e.preventDefault();
          over.value = false;
          if (!p.disabled) take(e.dataTransfer?.files ?? []);
        }}
      >
        <input
          id={id}
          type="file"
          name={p.name}
          accept={accept}
          multiple={multiple}
          required={p.required}
          disabled={p.disabled}
          aria-describedby={p.hint ? `${id}-hint` : undefined}
          ref={(el) => {
            input = el;
            onMount(keep);
          }}
          onChange={(e) => take(e.currentTarget.files ?? [])}
        />
        <span>
          <b>{multiple ? words.chooseFiles : words.chooseFile}</b> {words.orDrop}
        </span>
      </label>
      <ul class="file-list">
        {() =>
          value.value.map((f) => (
            <li>
              <span>{f.name}</span>
              <small>{fileSize(f.size)}</small>
              <button
                type="button"
                aria-label={words.takeOut(f.name)}
                onClick={() => {
                  value.value = value.peek().filter((x) => x !== f);
                  input.focus();
                }}
              >
                <span aria-hidden="true">×</span>
              </button>
            </li>
          ))
        }
      </ul>
      <div role="alert">{() => wrong.value.map((w) => <small class="ui-error">{w}</small>)}</div>
      <Below p={p} id={id} />
    </div>
  );
}
