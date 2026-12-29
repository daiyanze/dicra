/**
 * One of a few, all of them in sight: <RadioGroup> under one another, <Segmented> side by side in one box.
 *
 *   <RadioGroup name="plan" label="Plan" options={[{ value: "a", label: "Small", hint: "Up to 100 orders" }, { value: "b", label: "Large" }]} />      in a <Form>
 *   const view = signal("list");
 *   <Segmented label="View" value={view} options={[{ value: "list", label: "List" }, { value: "grid", label: "Grid" }]} />
 *
 * Both are the browser's own radios: one stop of the Tab key, the arrows choose. In a <Form> give name, elsewhere value, or both. More than about
 * six choices: <Field options> or createSelect. Looks: shapes/choice.css.
 */
/** @jsxRuntime automatic */
/** @jsxImportSource dicranum */
import { oops } from "../dev";
import type { Child } from "../jsx-runtime";
import { effect, onMount, type Signal } from "../reactive";

let made = 0;
export interface Choice {
  value: string;
  label: Child;
  /** A line under it. */
  hint?: Child;
  disabled?: boolean;
}
export interface ChoiceProps {
  label: string;
  /** The label is only for screen readers. */
  hideLabel?: boolean;
  /** Its name in the values of a form. */
  name?: string;
  /** What is chosen, read and written. */
  value?: Signal<string>;
  options: readonly Choice[];
  required?: boolean;
  /** A line under all of them. */
  hint?: Child;
  /** One of a kind on the page. Give it when the page is drawn on a server first. */
  id?: string;
}

const Radios = ({ kind, p }: { kind: "radios" | "segm"; p: ChoiceProps & { row?: boolean } }) => {
  const id = p.id ?? `${kind}-${++made}`,
    name = p.name ?? id,
    { value } = p;
  const twice = p.options.find((o, i) => p.options.findIndex((x) => x.value === o.value) !== i);
  if (twice)
    throw oops(`"${p.label}" has two options with the value "${twice.value}". Each needs its own.`);
  return (
    <fieldset
      class={kind}
      data-row={p.row}
      aria-describedby={p.hint ? `${id}-hint` : undefined}
      ref={(box) => {
        if (!value) return;
        const all = () => box.querySelectorAll<HTMLInputElement>("input");
        box.addEventListener("change", (e) => {
          value.value = (e.target as HTMLInputElement).value;
        });
        onMount(() =>
          effect(() => {
            for (const r of all()) r.checked = r.value === value.value;
          }),
        );
      }}
    >
      <legend class={{ "ui-sr": p.hideLabel }}>
        {p.label}
        {p.required && (
          <span class="form-must" aria-hidden="true">
            {" *"}
          </span>
        )}
      </legend>
      <div class={`${kind}-list`}>
        {p.options.map((o, i) => (
          <label>
            <input
              type="radio"
              name={name}
              value={o.value}
              checked={value?.peek() === o.value}
              required={p.required}
              disabled={o.disabled}
              aria-describedby={o.hint ? `${id}-${i}-hint` : undefined}
            />
            <span>{o.label}</span>
            {o.hint && (
              <small class="form-hint" id={`${id}-${i}-hint`}>
                {o.hint}
              </small>
            )}
          </label>
        ))}
      </div>
      <small class="ui-error" data-error-for={name} />
      {p.hint && (
        <small class="form-hint" id={`${id}-hint`}>
          {p.hint}
        </small>
      )}
    </fieldset>
  );
};

/** One of a few, under one another; row: beside one another. */
export const RadioGroup = (p: ChoiceProps & { row?: boolean }) => <Radios kind="radios" p={p} />;
/** One of two to five short ones, in one box: a view, a span of time. It takes effect at once. */
export const Segmented = (p: ChoiceProps) => <Radios kind="segm" p={p} />;
