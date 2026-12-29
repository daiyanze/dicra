# Fields that do more: <RadioGroup>, <Segmented>, <TextField>, <NumberField>, <PasswordField>, <SearchField>, <DateField>, <TimeField>, <DateTimeField>, <PeriodField>, <Slider>, <Rating>, <CodeField>, <FileField>, <TagsField>, <ColorField>, <TreeSelect>, <Cascader>, <Transfer>

Every prop with its type and a comment: `components/choice`, `components/input`, `components/when`, `components/entry`, `components/tags`. Nothing else of dicranum needs reading to use what is on this page.

```tsx
import { DateField, NumberField, PasswordField, RadioGroup, SearchField, Segmented, signal } from "dicranum";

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
- Something that always stands in the box: `<TextField label="Website" before="https://" value={site} />`, `after="kg"`; in a form `<Field name="site" label="Website" before="https://" />`. It is **not part of the value**: put it
  on yourself where the whole is needed, and give the field a value without it. Pasted, it is taken off. Leave `type` text then: `type="url"` asks for the "https://". `before` may be a `<select aria-label="Country">`.
- Attributes of an `<input>` go on it: `required`, `placeholder`, `disabled`, `autocomplete`. Messages of `rules` show under it.

```tsx
<DateTimeField name="at" label="Pick up at" min="2026-12-05T09:00" step={900} />         // "2026-12-24T14:30"
<PeriodField by="month" label="Month" value={month} max="2026-12" />                    // "2026-12"; by="quarter": "2026-Q4"; by="year": "2026"
const span = periodDays(month.value);                                                  // { from: "2026-12-01", to: "2026-12-31" }, null while it is empty: the filter for a table or a server
<TimeField name="at" label="Pick up at" step={900} />                                  // "14:30"; step in seconds
<Slider label="Volume" value={volume} text={(v) => `${v}%`} />                         // volume = signal(40)
<Slider label="Price" value={price} max={500} />                                       // price = signal<[number, number]>([80, 320]): two ends
<Rating name="stars" label="How was it?" />      <Rating label="Rated" value={4.3} />  // a number: only shown
<CodeField label="The code we sent you" onFull={(code) => check.run(code)} />          // length={6}; letters: letters too

<TagsField name="labels" label="Labels" value={labels} suggest={["urgent", "gift"]} />    // labels = signal<string[]>([]); words of the reader's own
<ColorField name="color" label="Colour" swatches={["#3a7d44", "#c9a66b"]} />           // "#3a7d44"

<TreeSelect name="dep" label="Department" value={dep} items={[{ id: "sales", label: "Sales", items: [{ id: "north", label: "North" }] }]} />     // dep = signal(""); many: signal<readonly string[]>([])
<Cascader name="place" label="Place" value={way} items={[{ value: "it", label: "Italy", items: [{ value: "rome", label: "Rome" }] }]} />        // way = signal<readonly string[]>([]): ["it", "rome"]
<Transfer name="who" label="Members" value={members} items={people.map((p) => ({ value: p.id, label: p.name }))} />                       // members = signal<readonly string[]>([])

const photos = signal<File[]>([]);
<FileField label="Photos" value={photos} accept="image/*" multiple maxSize={5e6} />
const save = action((v: Values) => {
  const body = new FormData();
  for (const f of photos.peek()) body.append("photos", f);
  return fetch("/api/photos", { method: "POST", body });                               // send() writes JSON: files go by fetch
});
```

- `<DateTimeField>`: `min` and `max` have a time too, `time="09:00"` is what a day gets that is picked first. The value is the reader's own time, with no zone: `new Date(value).toISOString()` for a server.
- `<PeriodField>` takes typed text too ("2026/3", "2026q1"); its value is `""` until it is a whole one.
- `label` of a `<Rating>` with a number is only for screen readers: write what should be seen beside it.
- `<CodeField>`: `onFull` runs each time the last sign comes in; `code.value = ""` empties it for another try. What the server said about it: `<Alert tone="bad">`.
- Files are in no form's values: the action reads the signal. What is too large or of another kind is left out, and said under the field.
- A `<Slider>` with two ends in a form has two names: `name="price"` gives `price-min` and `price-max`. For an exact number `<NumberField>` is better.
- `<TreeSelect>` for one of things within things that may stand at any level, `<Cascader>` for a choice that goes level by level and always as deep. What `items` holds in a function is asked when it is opened; give
  `nameOf` then, for a value that is chosen before its part has been read. In a form a `<Cascader>` sends its last value, the others the ids.
- `<TreeSelect many>` holds the ids of the things with nothing in them, never those of the folders. The same boxes on a page, without a field: `<Tree checks={signal<readonly string[]>([])} />`.
- `<Transfer>` is wide, for many things of which many are chosen; a few of a list are a `<MultiSelect>`. Its value keeps the order in which they were moved.
- `<TagsField>` is for words no list holds; to choose from a list of yours: `<MultiSelect>`. `check={(t) => !t.includes("@") && "An address has an @"}` turns one away.
