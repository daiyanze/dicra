# Filter fields without a table: <TextFilter>, <NumberRange>, <DateRange>, <MultiSelect>, <Autocomplete>, <Chips>

Every prop with its type and a comment: `components/filters`. Nothing else of dicranum needs reading to use what is on this page.

For a chart, a map, a list of cards. Each takes a `label` (always, `hideLabel` keeps it for screen readers) and a `value`, a signal it reads and writes:

```tsx
import { Autocomplete, DateRange, MultiSelect, NumberRange, signal, TextFilter, type Filter } from "dicranum";

const day = signal<Filter>({ from: "2026-12-01" }), kind = signal<Filter>({}), price = signal<Filter>({}), city = signal("");

<TextFilter label="Name" value={name} />                        // { text: "ada" }
<NumberRange label="Price" value={price} />                     // { min: 10, max: 99 }
<DateRange label="Day" value={day} max="2026-12-31" />          // { from: "2026-12-01", to: "2026-12-24" }; typed it can be "2026-12"
<MultiSelect label="Kind" value={kind} items={[{ value: "a", label: "First" }]} />     // { in: ["a"] }
<Autocomplete label="City" value={city} search={(text, signal) => load(`/api/cities?q=${encodeURIComponent(text)}`, { signal })} />   // a string
```

- `{}` is no filter, and `value.value = {}` clears a field. An end or a choice that is not set is left out, so read `price.value.min`, not a zero.
- Options: `items` (an array, or a function that reads a signal) or `search` (a promise of `{ value, label }[]`), never both.
- `free` on `<Autocomplete>`: any text will do and the options only suggest. Without it, text that is no option goes back to the last choice.
- Test a value of your own data with `passes("number", price.value)(row.price)`.
- In a form of your own checks: `disabled`, `aria-invalid`, `aria-describedby`, `aria-required`, each a value or a function, and `onBlur`, which is quiet while the field's own list is open.
- `id` when the page is drawn on a server first; otherwise leave it out.
- One of few options, always one chosen: a plain `<select>` or `createSelect`, not these.
- A picked row or date that changes what a page shows: `const sales = liveData<Sales>(load, () => `/api/sales?from=${day.value.from ?? ""}`, first)`, then
  `data={() => sales.data.value!.days}` and `busy={() => sales.busy.value}` on the charts and cards. Do not write an effect with a fetch in it.
