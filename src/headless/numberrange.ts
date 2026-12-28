/**
 * A smallest and a largest number in two text fields, with no looks: <NumberRange> (components/filters.tsx) is it ready made.
 * Either may stay empty. Commas are allowed, the arrow keys go up and down by a step that suits the size, and what is no number
 * is marked with aria-invalid and left out.
 */
import type { Filter } from "../data/view";
import type { JSX } from "../jsx-runtime";
import { effect, signal, type Signal } from "../reactive";
import { FILTER_WORDS, type FilterWords } from "../words";

/** How far an arrow key moves a number: 1 below 100, then one unit of the second digit (1,234 moves by 100). */
export const stepFor = (v: number) =>
  Math.abs(v) < 100 ? 1 : 10 ** (Math.floor(Math.log10(Math.abs(v))) - 1);
/** undefined for nothing, null for what is no number. */
export function typedNumber(s: string): number | undefined | null {
  const t = s.replace(/[,\s]/g, "");
  if (!t) return undefined;
  return /^[-+]?(\d+\.?\d*|\.\d+)$/.test(t) ? Number(t) : null;
}

export function createNumberRange(o: {
  value: Signal<Filter>;
  label: string;
  words?: Partial<FilterWords>;
  /** Wrong for another reason than that it is no number. */
  invalid?: () => boolean;
}) {
  const words = { ...FILTER_WORDS, ...o.words };
  return {
    input(end: "min" | "max"): Omit<JSX.IntrinsicElements["input"], "children"> {
      const bad = signal(false);
      const set = (el: HTMLInputElement) => {
        const n = typedNumber(el.value),
          { min, max }: Filter = { ...o.value.peek(), [end]: n ?? undefined };
        bad.value = n === null;
        o.value.value = { ...(min !== undefined && { min }), ...(max !== undefined && { max }) };
      };
      return {
        type: "text",
        inputmode: "decimal",
        autocomplete: "off",
        placeholder: words[end],
        "aria-label": `${o.label}, ${words[end]}`,
        "aria-invalid": () => bad.value || !!o.invalid?.(),
        // changed elsewhere (cleared, a link): the field follows. "1." and "1,000" are left as they were typed
        ref: (el) => {
          effect(() => {
            const v = o.value.value[end];
            if (
              (typedNumber(el.value) ?? undefined) !== v ||
              (v === undefined && typedNumber(el.value) !== null)
            ) {
              el.value = String(v ?? "");
              bad.value = false;
            }
          });
        },
        onInput: (e) => set(e.currentTarget),
        onKeyDown: (e) => {
          const k = e.key === "ArrowUp" ? 1 : e.key === "ArrowDown" ? -1 : 0,
            el = e.currentTarget,
            n = typedNumber(el.value) ?? 0;
          if (!k) return;
          e.preventDefault();
          el.value = String(Number((n + k * stepFor(n)).toFixed(6)));
          set(el);
        },
      };
    },
  };
}
