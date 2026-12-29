/**
 * A form that saves something: fields with their labels, the browser's own checks, messages under the fields.
 *
 *   const save = action((v: Values) => send("/api/shop", v), { done: () => toast("Saved") });
 *   <Form values={shop} action={save} rules={{ name: (v) => v === "x" && "Taken" }}>
 *     <Field name="name" label="Name" required maxlength={60} />
 *     <Field name="plan" label="Plan" options={[{ value: "a", label: "Small" }]} />
 *     <Check name="open" label="Open for orders" />
 *   </Form>
 *
 * Fields are plain ones the browser keeps, read when the form is sent (forms.ts); a field that filters as you type is <TextFilter> and its
 * like. Looks: shapes/form.css and field.css.
 */
/** @jsxRuntime automatic */
/** @jsxImportSource dicranum */
import { oops } from "../dev";
import { fillForm, handleSubmit, readForm, type Rules, type Values } from "../forms";
import type { Child, JSX } from "../jsx-runtime";
import { onMount, type Signal } from "../reactive";
import type { Action } from "../send";
import { FORM_WORDS, type FormWords } from "../words";
import { Button } from "./button";

let made = 0;
export interface FormProps {
  /** What the fields hold at first, by name. */
  values?: object;
  /** Runs with the values once every check has passed. Its busy and its error show in the form. */
  action: Action<[Values], unknown>;
  /** A check of your own for a field: the words to show, or nothing. */
  rules?: Rules;
  /** Set to true while the form differs from what was last saved: for mayClose of a dialog, say. */
  changed?: Signal<boolean>;
  /** The button that sends: "Save". */
  submit?: string;
  /** Beside that button. "none" leaves the foot out, for a dialog whose own button names this form by id. */
  actions?: Child | "none";
  id?: string;
  words?: Partial<FormWords>;
  children: Child;
}
export function Form({
  values,
  action,
  rules,
  changed,
  submit,
  actions,
  id,
  words,
  children,
}: FormProps) {
  const send = submit ?? { ...FORM_WORDS, ...words }.save;
  return (
    <form
      id={id}
      class="form"
      ref={(form) =>
        onMount(() => {
          if (values) fillForm(form, values as Values);
          let saved = JSON.stringify(readForm(form));
          const look = () => {
            if (changed) changed.value = JSON.stringify(readForm(form)) !== saved;
          };
          form.addEventListener("input", look);
          handleSubmit(
            form,
            async (v) => {
              const sent = JSON.stringify(v);
              await action.run(v);
              if (action.error.peek() === null) {
                saved = sent;
                look();
              }
            },
            rules,
          );
        })
      }
    >
      {children}
      {() =>
        action.error.value && (
          <div class="form-error" role="alert">
            {action.error.value}
          </div>
        )
      }
      {actions !== "none" && (
        <div class="form-foot">
          <Button kind="main" type="submit" busy={() => action.busy.value}>
            {send}
          </Button>
          {actions}
        </div>
      )}
    </form>
  );
}

interface Named {
  name: string;
  label: string;
  /** A line under it that helps to fill it in. */
  hint?: Child;
  /** One of a kind on the page. Give it when the page is drawn on a server first. */
  id?: string;
}
export type FieldProps = Named &
  Omit<JSX.IntrinsicElements["input"], "class" | "children" | "type" | "name" | "id" | "value"> & {
    /** text (default), email, number, date, url, tel, password ... or "textarea". */
    type?: string;
    /** One of these: a <select>. */
    options?: readonly { value: string; label: string }[];
    /** Lines of a textarea. */
    rows?: number;
  };
/** One field with its label. Every attribute of an <input> goes on it: required, min, max, pattern, placeholder, autocomplete. */
export function Field({
  name,
  label,
  hint,
  id = `${name}-${++made}`,
  type = "text",
  options,
  rows = 4,
  ...rest
}: FieldProps) {
  if (!name)
    throw oops(
      `<Field label="${label}"> needs a name: the value is read by it when the form is sent.`,
    );
  if (type === "checkbox" || type === "radio")
    throw oops(
      `<Field name="${name}" type="${type}">: a checkbox is <Check name="${name}" label="${label}" />, one of several is options={[{ value, label }]}.`,
    );
  const set = { ...rest, id, name, "aria-describedby": hint ? `${id}-hint` : undefined } as Record<
    string,
    unknown
  >;
  return (
    <div class="fld">
      <label for={id}>
        {label}
        {rest.required && (
          <span class="form-must" aria-hidden="true">
            {" *"}
          </span>
        )}
      </label>
      {options ? (
        <select {...set}>
          {options.map((o) => (
            <option value={o.value}>{o.label}</option>
          ))}
        </select>
      ) : type === "textarea" ? (
        <textarea {...set} rows={rows} />
      ) : (
        <input {...set} type={type} />
      )}
      <small class="ui-error" data-error-for={name} />
      {hint && (
        <span class="form-hint" id={`${id}-hint`}>
          {hint}
        </span>
      )}
    </div>
  );
}

export type CheckProps = Named &
  Omit<JSX.IntrinsicElements["input"], "class" | "children" | "type" | "name" | "id"> & {
    /** Looks like a switch: for what is on or off by itself. */
    toggle?: boolean;
  };
/** Yes or no: true or false in the values. */
export const Check = ({
  name,
  label,
  hint,
  id = `${name}-${++made}`,
  toggle,
  ...rest
}: CheckProps) => (
  <div class="check">
    <input
      {...rest}
      type="checkbox"
      role={toggle ? "switch" : undefined}
      id={id}
      name={name}
      aria-describedby={hint ? `${id}-hint` : undefined}
    />
    <label for={id}>{label}</label>
    <small class="ui-error" data-error-for={name} />
    {hint && (
      <span class="form-hint" id={`${id}-hint`}>
        {hint}
      </span>
    )}
  </div>
);
