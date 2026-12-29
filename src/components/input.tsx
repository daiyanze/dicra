/**
 * Fields that do more than hold text: text with something before or after it, a number with − and +, a password that can be shown, a search with its cross, a day with a calendar.
 *
 *   <TextField name="site" label="Website" before="https://" />
 *   <NumberField name="tax" label="Tax" min={0} max={30} step={0.5} unit="%" />       in a <Form>
 *   <PasswordField name="password" label="Password" autocomplete="current-password" required />
 *   <DateField name="from" label="From" min="2026-01-01" />
 *   const q = signal("");
 *   <SearchField label="Search orders" value={q} />                                   outside one
 *
 * Each is the browser's own <input>: it checks required, min and max, and a phone brings its own keys and its own calendar. In a <Form> give name,
 * elsewhere value, a signal it reads and writes, or both. Looks: shapes/input.css over field.css, date.css.
 */
/** @jsxRuntime automatic */
/** @jsxImportSource dicranum */
import type { Filter } from "../data/view";
import { createDateRange } from "../headless/daterange";
import type { Child, JSX } from "../jsx-runtime";
import { computed, effect, onCleanup, onMount, signal, untrack, type Signal } from "../reactive";
import { onEscape } from "../ui/dom";
import { FILTER_WORDS, INPUT_WORDS, type FilterWords, type InputWords } from "../words";
import { saidBy, Side, takeOff, type Sides } from "./form";
import { Month } from "./month";

let made = 0;
/** Every attribute of an <input> goes on it: required, placeholder, autocomplete, disabled. */
export interface InputProps
  extends Omit<
    JSX.IntrinsicElements["input"],
    "class" | "children" | "type" | "value" | "id" | "name" | "ref"
  > {
  label: string;
  /** The label is only for screen readers. */
  hideLabel?: boolean;
  /** Its name in the values of a form. */
  name?: string;
  /** A line under it that helps to fill it in. */
  hint?: Child;
  /** One of a kind on the page. Give it when the page is drawn on a server first. */
  id?: string;
  words?: Partial<InputWords>;
}

/** The label, the box with the input and what stands beside it, the message, the hint. */
export function Box({
  p,
  type,
  sides = {},
  kind,
  set,
  before,
  after,
  below,
}: {
  p: InputProps;
  type: string;
  sides?: Sides;
  kind: string;
  set?: Record<string, unknown>;
  before?: Child;
  after?: Child;
  below?: Child;
}) {
  const { label, hideLabel, hint, words: _, id, ...rest } = p;
  return (
    <div class="fld">
      <label for={id} class={{ "ui-sr": hideLabel }}>
        {label}
        {p.required && (
          <span class="form-must" aria-hidden="true">
            {" *"}
          </span>
        )}
      </label>
      <div class="inp" data-kind={kind} ref={takeOff(sides.before)}>
        {before}
        <Side id={id!} at="before" of={sides.before} />
        <input {...rest} {...set} type={type} id={id} aria-describedby={saidBy(id!, sides, hint)} />
        <Side id={id!} at="after" of={sides.after} />
        {after}
      </div>
      <small class="ui-error" data-error-for={p.name} />
      {hint && (
        <span class="form-hint" id={`${id}-hint`}>
          {hint}
        </span>
      )}
      {below}
    </div>
  );
}
/** Sets a field as a reader would: a <Form> and a signal hear of it. */
export const put = (el: HTMLInputElement, text: string) => {
  el.value = text;
  for (const type of ["input", "change"]) el.dispatchEvent(new Event(type, { bubbles: true }));
};
/** A signal and the field that shows it. */
export const tie = <T,>(
  value: Signal<T> | undefined,
  read: (el: HTMLInputElement) => T,
  write: (v: T) => string,
  then?: (el: HTMLInputElement) => void,
) => ({
  ref: (el: HTMLInputElement) => {
    then?.(el);
    if (!value) return;
    el.addEventListener("input", () => {
      value.value = read(el);
    });
    effect(() => {
      const v = value.value;
      // "1." while it is typed is 1 already: what stands there is left alone
      if (!Object.is(read(el), v)) el.value = write(v);
    });
  },
});

export interface NumberFieldProps extends InputProps {
  /** null: nothing is in it, or no number. */
  value?: Signal<number | null>;
  /** After the number: "%", "kg". */
  unit?: string;
}
/** A number. − and + go by step, and go on while they are held; so do the arrow keys. In the values of a form it is text, as every field. */
export function NumberField({ value, unit, ...p }: NumberFieldProps) {
  const words = { ...INPUT_WORDS, ...p.words };
  let input!: HTMLInputElement,
    timer = 0;
  const step = (up: boolean) => {
    const was = input.value;
    if (up) input.stepUp();
    else input.stepDown();
    if (input.value !== was) put(input, input.value);
  };
  const stop = () => clearTimeout(timer);
  onCleanup(stop);
  const side = (up: boolean) => (
    <button
      type="button"
      // the arrow keys do the same from the field
      tabindex="-1"
      aria-label={`${up ? words.increase : words.decrease}, ${p.label}`}
      disabled={p.disabled}
      onPointerDown={(e) => {
        if (e.button) return;
        let wait = 400;
        const again = () => {
          timer = window.setTimeout(() => {
            step(up);
            wait = 60;
            again();
          }, wait);
        };
        stop();
        again();
      }}
      onPointerUp={stop}
      onPointerLeave={stop}
      onPointerCancel={stop}
      onContextMenu={(e) => e.preventDefault()}
      onClick={() => step(up)}
    >
      <span aria-hidden="true">{up ? "+" : "−"}</span>
    </button>
  );
  return (
    <Box
      p={{ inputmode: "decimal", ...p, id: p.id ?? `num-${++made}` }}
      type="number"
      kind="number"
      set={tie<number | null>(
        value,
        (el) => (el.value === "" ? null : el.valueAsNumber),
        (v) => String(v ?? ""),
        (el) => {
          input = el;
        },
      )}
      before={side(false)}
      after={
        <>
          {unit && <span class="inp-unit">{unit}</span>}
          {side(true)}
        </>
      }
    />
  );
}

/** A time of day, "14:30". A phone brings its own wheel. step: in seconds, 900 for quarters of an hour. */
export const TimeField = ({ value, ...p }: TextFieldProps) => (
  <Box p={{ ...p, id: p.id ?? `time-${++made}` }} type="time" kind="time" set={text(value)} />
);

export interface TextFieldProps extends InputProps {
  value?: Signal<string>;
}
const text = (value: Signal<string> | undefined, then?: (el: HTMLInputElement) => void) =>
  tie(
    value,
    (el) => el.value,
    (v) => v,
    then,
  );

export interface TextLineProps extends TextFieldProps, Sides {
  /** text (default), email, url, tel. The browser checks that kind: with before="https://" leave it text. */
  type?: "text" | "email" | "url" | "tel";
}
/** One line of text, with what always stands before or after it in its box. In a <Form>, <Field before after> does the same. */
export const TextField = ({ value, type = "text", before, after, ...p }: TextLineProps) => (
  <Box
    p={{ ...p, id: p.id ?? `text-${++made}` }}
    type={type}
    kind="text"
    set={text(value)}
    sides={{ before, after }}
  />
);

/** "#1a9", "1A9A4E": as the browser's own field for a colour writes it. null: it is none. */
export const hexColor = (s: string) => {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(s.trim())?.[1].toLowerCase();
  return m ? `#${m.length === 3 ? [...m].map((c) => c + c).join("") : m}` : null;
};
/** A colour as "#1a9a4e": typed, picked with the system's own picker, or one of a few of yours. */
export function ColorField({
  value = signal(""),
  swatches,
  ...p
}: TextFieldProps & {
  /** Colours to press, under it. */
  swatches?: readonly string[];
}) {
  const words = { ...INPUT_WORDS, ...p.words };
  let input!: HTMLInputElement;
  return (
    <Box
      p={{
        spellcheck: "false",
        autocomplete: "off",
        placeholder: "#000000",
        pattern: "#?([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})",
        ...p,
        id: p.id ?? `color-${++made}`,
        onChange: (e) => {
          const c = hexColor(e.currentTarget.value);
          if (c && c !== e.currentTarget.value) put(e.currentTarget, c);
          p.onChange?.(e);
        },
      }}
      type="text"
      kind="color"
      set={text(value, (el) => {
        input = el;
        // filled by the form: the picker shows it too
        el.addEventListener("filled", () => {
          value.value = el.value;
        });
      })}
      before={
        <input
          type="color"
          aria-label={`${words.pick}, ${p.label}`}
          disabled={p.disabled}
          value={() => hexColor(value.value) ?? "#000000"}
          onInput={(e) => put(input, e.currentTarget.value)}
        />
      }
      below={
        swatches && (
          <div class="swatches" role="group" aria-label={p.label}>
            {swatches.map((c) => (
              <button
                type="button"
                style={`--swatch:${c}`}
                aria-label={c}
                aria-pressed={() => (hexColor(value.value) === hexColor(c) ? "true" : "false")}
                onClick={() => put(input, c)}
              />
            ))}
          </div>
        )
      }
    />
  );
}

/** A password, with a button that shows it. Give autocomplete: "current-password", or "new-password" where one is made. */
export function PasswordField({ value, ...p }: TextFieldProps) {
  const words = { ...INPUT_WORDS, ...p.words },
    seen = signal(false);
  let input!: HTMLInputElement;
  return (
    <Box
      p={{
        spellcheck: "false",
        ...p,
        id: p.id ?? `pass-${++made}`,
      }}
      type="password"
      kind="password"
      set={{
        autocapitalize: "none",
        ...text(value, (el) => {
          input = el;
          onMount(() =>
            effect(() => {
              el.type = seen.value ? "text" : "password";
            }),
          );
        }),
      }}
      after={
        <button
          type="button"
          aria-label={() => `${seen.value ? words.hide : words.show}, ${p.label}`}
          onClick={() => {
            seen.value = !seen.value;
            input.focus();
          }}
        >
          {() => (seen.value ? words.hide : words.show)}
        </button>
      }
    />
  );
}

export interface SearchFieldProps extends TextFieldProps {
  /** Enter was pressed, or the field was emptied by its cross: for a search that asks a server. */
  onSearch?: (text: string) => void;
}
/** Words to look for. Its cross and Escape empty it. */
export function SearchField({ value, onSearch, ...p }: SearchFieldProps) {
  const words = { ...INPUT_WORDS, ...p.words };
  let input!: HTMLInputElement,
    off = () => {};
  const empty = () => {
    put(input, "");
    input.focus();
    onSearch?.("");
  };
  return (
    <Box
      p={{
        enterkeyhint: "search",
        autocomplete: "off",
        // the cross shows by :placeholder-shown, which needs one
        placeholder: " ",
        ...p,
        id: p.id ?? `find-${++made}`,
      }}
      type="search"
      kind="search"
      set={{
        ...text(value, (el) => {
          input = el;
          // not the dialog it stands in, while there is something to empty
          el.addEventListener("focus", () => {
            off();
            off = onEscape(empty, (t) => t === el && !!el.value);
          });
          el.addEventListener("blur", () => off());
          onCleanup(() => off());
        }),
        onKeyDown: (e: KeyboardEvent) => {
          if (e.isComposing) return;
          if (e.key === "Enter" && onSearch) {
            e.preventDefault();
            onSearch(input.value);
          }
        },
      }}
      before={
        <svg class="inp-icon" viewBox="0 0 16 16" aria-hidden="true">
          <circle cx="7" cy="7" r="4.5" />
          <path d="m10.5 10.5 3.5 3.5" />
        </svg>
      }
      after={
        <button
          type="button"
          class="inp-clear"
          aria-label={`${words.clear}, ${p.label}`}
          onClick={empty}
        >
          <span aria-hidden="true">×</span>
        </button>
      }
    />
  );
}

export interface DateFieldProps extends Omit<TextFieldProps, "words" | "min" | "max"> {
  /** The first and the last day that can be picked, "2026-12-05". */
  min?: string;
  max?: string;
  words?: Partial<InputWords & FilterWords>;
}
/** One day, "2026-12-05", typed in the reader's own order or picked from the calendar. A finger gets the phone's calendar. Two days: <DateRange>. */
export function DateField({ value, ...p }: DateFieldProps) {
  const words = { ...FILTER_WORDS, ...INPUT_WORDS, ...p.words },
    id = p.id ?? `day-${++made}`,
    day = signal<Filter>({}),
    d = createDateRange({ id: `${id}-pick`, value: day, min: p.min, max: p.max, one: true, words });
  let input!: HTMLInputElement,
    seen = false;
  const drawn = computed(() => (seen ||= d.open.value));
  // what the field holds may have been set by a form, which tells nobody: read when the calendar is about to open
  const look = () => {
    day.value = input.value ? { from: input.value, to: input.value } : {};
  };
  onMount(() =>
    effect(() => {
      const { from } = day.value;
      if (from && from !== input.value) put(input, from);
    }),
  );
  const key = d.trigger.onKeyDown as (e: KeyboardEvent) => void;
  return (
    <Box
      p={{ ...p, id } as InputProps}
      type="date"
      kind="date"
      set={text(value, (el) => {
        input = el;
      })}
      after={
        <button
          {...d.trigger}
          aria-label={`${words.calendar}, ${p.label}`}
          disabled={p.disabled}
          onClick={look}
          onKeyDown={(e) => {
            look();
            key(e);
          }}
        >
          <svg class="inp-icon" viewBox="0 0 16 16" aria-hidden="true">
            <path d="M2.5 4h11v9.5h-11zM2.5 7h11M5.5 2v3M10.5 2v3" />
          </svg>
        </button>
      }
      below={
        <div {...d.panel} class="date" aria-labelledby={undefined} aria-label={p.label}>
          {() => drawn.value && untrack(() => <div>{<Month d={d} />}</div>)}
        </div>
      }
    />
  );
}
