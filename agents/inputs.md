# Fields that do more: <RadioGroup>, <Segmented>, <NumberField>, <PasswordField>, <SearchField>, <DateField>

Every prop with its type and a comment: `components/choice`, `components/input`. Nothing else of dicra needs reading to use what is on this page.

```tsx
import { DateField, NumberField, PasswordField, RadioGroup, SearchField, Segmented, signal } from "dicra";

// in a <Form>: a name, as with <Field>
<RadioGroup name="plan" label="Plan" required options={[{ value: "a", label: "Small", hint: "Up to 100 orders" }, { value: "b", label: "Large" }]} />
<NumberField name="tax" label="Tax" min={0} max={30} step={0.5} unit="%" />
<PasswordField name="password" label="Password" autocomplete="current-password" required />
<DateField name="from" label="From" min="2026-01-01" />

// outside one: value, a signal it reads and writes
const view = signal("list"), q = signal(""), seats = signal<number | null>(2), day = signal("2026-12-24");
<Segmented label="View" hideLabel value={view} options={[{ value: "list", label: "List" }, { value: "grid", label: "Grid" }]} />
<SearchField label="Search orders" value={q} onSearch={(text) => ask(text)} />
<NumberField label="Seats" value={seats} min={1} />
```

- `name` in a `<Form>`, `value` elsewhere; both when the page has to follow what is typed in a form. The values of a form are text: `Number(v.tax)`.
- `<Segmented>` for two to five short ones that take effect at once; `<RadioGroup>` in a form; more than about six: `<Field options>`.
- `value` of `<NumberField>` is `null` while it is empty. `value` of `<DateField>` is `"2026-12-05"`, or `""`. Two days: `<DateRange>` (agents/filters.md).
- `<SearchField>` changes `value` with every letter; `onSearch` runs on Enter and when it is emptied, for a server. The search over a table is `<TableFilter>`.
- Attributes of an `<input>` go on it: `required`, `placeholder`, `disabled`, `autocomplete`. Messages of `rules` show under it.
