# A form that saves: <Form>, <Field>, <Check>, action, send, createSelect

Every prop with its type and a comment: `components/form`, `forms`, `send`, `headless/select`. Nothing else of dicranum needs reading to use what is on this page.

```tsx
import { action, Check, Field, Form, toast, type Values } from "dicranum";

const save = action((v: Values) => send("/api/shop", v, { clears: ["/api/shop"] }), { done: () => toast("Saved") });
<Form values={shop} action={save} rules={{ name: (v) => v === "x" && "That name is taken." }}>
  <Field name="name" label="Name" required maxlength={60} hint="On every receipt" />
  <div class="form-row"><Field name="tax" label="Tax" type="number" min={0} /><Field name="plan" label="Plan" options={[{ value: "a", label: "Small" }]} /></div>
  <Field name="note" label="Note" type="textarea" />
  <Check name="open" label="Open for orders" toggle />
</Form>
```

- `<Form>` fills the fields from `values`, checks, sends, shows `action.error` and turns its button while it runs: write none of that yourself. Values come out as
  text, `true`/`false` for a `<Check>`: `Number(v.tax)`.
- The form brings its button, "Save" or `submit="Send"`, and with it the errors: add no button of your own.
- `before="https://"` and `after="kg"` stand in the box of a `<Field>` and are not in its value (agents/inputs.md).
- `<Field type>`: text, email, number, date, url, tel, password, textarea.
- In a dialog: `<Form id="rename" actions="none">` and the dialog's own `<Button type="submit" form="rename">`. `changed={signal}` is true while it is not saved.
- `values` may be left out, or hold some of the fields, with numbers and booleans as they are. A field with a `value` signal and no `name` (`<Slider>`, `<TagsField>`) stands in a form too: read the signal
  in the action. With names, a slider of two ends is `price-min` and `price-max`, and `<TagsField>` is text for one word and a list for more.
- `<Field>` is for a form that is sent; `<TextFilter>`, `<MultiSelect>` and the like are for a filter that works as you type.
- A select in your own markup: `createSelect({ id, items, value })` (headless/select.ts), then spread its sets, `<button {...s.trigger}>`, `<div {...s.option(x)}>`.
  Call it in the component's body. A set brings its own `ref`, `onKeyDown` and `onClick`: one of yours on the same element replaces it and
  breaks the select, so put yours on an element around it. Style by `data-state`, `data-active`, `data-side`; a new look is a new theme
  (THEMES.md), not a rule in shapes/select.css. On touch the system's own `<select>` is often the better one.

## Sending and saving

```tsx
const loader = createLoader({ signal: pageSignal });       // once for the app, in one file: what reads and what sends
export const { load, clear } = loader;
export const send = createSender({ loader });               // both are the app's own: dicranum exports no load and no send

const rename = action((name: string) => send("/api/account/name", { name }, { clears: ["/api/account"] }), { done: () => toast("Saved") });

<form ref={(f) => handleSubmit(f, (v) => rename.run(String(v.name)))}>
  <label for="name">Name</label><input id="name" name="name" required maxlength="60" />
  <button class="primary" disabled={() => rename.busy.value}>Save</button>
  {() => rename.error.value && <p class="ferr" role="alert">{rename.error.value}</p>}
</form>
```

- Every change on the server is an `action()` (send.ts) around the app's `send()`: no `fetch` with a method, no hand-kept `busy`
  or error variable, no try around `run`. It never throws: a failure is in `error`, and `run()` gives undefined.
- `send<Order>(url, body, { method: "DELETE", clears })`: the type of the answer; `method` is POST when left out, the body and the last part may be left out. A body is JSON.
- Without a `send`, to read again what `load()` has kept: `clear("/api/orders")`, one address with all its queries, then `load()` it.
- `run()` clears the last error; `rename.clear()` does so by itself, when a dialog opens again. A second `run()` while one runs is not done.
- A submit button outside its form, in a dialog, does not turn by itself: `busy={() => rename.busy.value}`.
- `clears` names the addresses whose kept answers the change made old, each with all its queries: `/api/orders` takes `/api/orders?page=2` along, not
  `/api/orders/5`. Then `load()` them again, call `table.reload()`, or set the signal the page draws from. `done` is given the server's answer.
- A failed answer is an `HttpError` with `status` and `body`, from `load()` too: `e instanceof HttpError && e.status === 404`.
- The server says what went wrong as `{ "error": "words a person can read" }`; that text is what `error` holds.
- A form's own checks (required, type=email, rules) are handleSubmit's; what the server says goes in `error`.
