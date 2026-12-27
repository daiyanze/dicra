# Writing code with dicra: the rules

Read this before writing or changing code that uses dicra. dicra is a small framework of its own, so no
model has seen it before: what looks right from React, Preact or Solid is often wrong here. README.md explains
the parts; this page is the short list of what to write, what not to write, and why.

When dicra is used wrongly it says so: errors and console messages start with `dicra:`, name the mistake and say
the fix. Do what the message says.

## JSX

A browser cannot run JSX: the app's bundler compiles `<p class="a">hi</p>` to `jsx("p", { class: "a", children: "hi" })`, imported from
`dicra/jsx-runtime` (tsconfig.json: `"jsx": "react-jsx"`, `"jsxImportSource": "dicra"`). That call makes real DOM nodes, once. Nothing is diffed and a component never runs again.

```tsx
// a component: a function of props, run once, returning JSX
const Row = ({ x }: { x: Item }) => (
  <tr class={{ gone: x.gone }}>
    <td><a href={`/item?id=${x.id}`}>{x.name}</a></td>
    <td class="n">{fmt(x.users)}</td>
  </tr>
);

// what changes is a function (or a signal), and only that part redraws
const rows = signal<Item[]>([]);
<table>
  <thead><tr><th>name</th><th class="n">users</th></tr></thead>
  <tbody>{() => rows.value.map((x) => <Row x={x} />)}</tbody>
</table>
<button disabled={() => busy.value} onClick={save}>Save</button>
```

- **HTML names**: `class` (a string, `{ a: true }` or a list), `for`, `tabindex`, `colspan`, `aria-*`, `data-*`.
  Never `className` or `htmlFor`.
- **`aria-*` with true or false** is written out ("true", "false"), not left out: style `[aria-invalid=true]`, not
  `[aria-invalid]`. Other attributes: true is an empty one, false leaves it out.
- **Listeners**: `onClick`, `onKeyDown`, `onInput`, `onPointerMove`. A lower-case `onclick` sets an attribute and
  nothing listens.
- **Tables**: write `<tbody>` yourself. JSX does not add it as HTML does, and row keys, styles and tests look for
  `tbody tr`.
- **Something that changes**: give a function, `{() => n.value}` or `hidden={() => !open.value}`. A plain
  `{n.value}` is read once, when the component runs, and never again.
- **Components cannot await.** Load data in the page (`await load(...)` before `show(...)`), then pass it in as a
  prop. For data that arrives later, keep it in a signal and give a function.
- **Children** are text, numbers, nodes or lists of them; `null`, `false` and `undefined` draw nothing. A plain
  object is not a child: show one of its fields, or a component.
- **Trusted HTML strings** (a chart drawn as an SVG string, a cell made by older string code): `<Html html={s} />`
  or `raw(s)`. Never for text a user or a store page wrote: text children are escaped for you, HTML strings are not.
- **`<select value={v}>`** works (the value is set once the options are in). An `<option value>` is an attribute.
- **Text next to text** becomes one text node (`{n} users` reads as "3 users"), so the Chinese word table can
  find whole phrases. Keep a sentence in one element; do not split it across components.
- **SVG** tags work as they are, with their SVG attribute names (`viewBox`, `stroke-width`). The names HTML has too
  take a prefix inside a drawing: `<svg:a>`, `<svg:title>`, `<svg:style>`. A chart drawn as a string goes through `<Html>`.
- **Code still built from strings** can take a JSX part through `toHtml(<Chip ... />)`; listeners and live parts
  do not come along.

## Lists whose rows stay

`{() => rows.value.map(...)}` makes the whole list again at every change. That is fine for a list that only shows
something. Use `<For>` when a row holds a field, focus, a menu or a player, or when the list is long and changes often:

```tsx
<tbody>
  <For each={rows} key={(r) => r.id}>
    {(r, i) => <tr><td>{() => i.value + 1}</td><td>{() => r.value.name}</td></tr>}
  </For>
</tbody>
```

- `r` and `i` are **signals**, because the item and its place can change while the row stays: read them in a function,
  `{() => r.value.name}`. `{r.value.name}` is read once and goes stale. The id (the key) never changes, so once is right.
- `each` is a signal of a list or a function, `each={() => rows.value.filter(...)}`, not a plain array that changes.
- `reuse` on `<For>`: when none of its rows is in the next list (another page), the rows there take the new items instead of being made again. Only when every part of a row
  reads `r.value` in a function, the id too, and no row holds a field or a menu.
- `key` belongs on `<For>` and is a function. A `key` on a tag does nothing.
- Change the list by writing a new one (`rows.value = rows.value.map(...)`): `rows.value.push(x)` tells nobody.
- One of many (the open row, the picked row): `const isOpen = selector(openId)` outside the list, `class={() => ({ on: isOpen(id) })}`
  in the row. Then two rows redraw, not all.

## Errors in one part

`<Catch fallback={(e, retry) => <p>No chart <button onClick={retry}>Try again</button></p>}>{() => <Chart />}</Catch>`: the child is a
**function**. It catches errors while the part is drawn and later in its effects and live parts, not in event handlers
or after an await.

## Shared values, dialogs, things not here yet

```tsx
const Theme = context(signal("light"));                       // one for the whole app: a signal in a module is simpler
<Theme value={theme}>{() => <Page />}</Theme>                  // the child is a function
const Card = () => { const theme = Theme.use(); return <p class={() => theme.value}>...</p>; };

{() => open.value && <Portal>{() => <Dialog />}</Portal>}      // drawn in the body, gone when open is false
<Wait for={load("/data/x.json")} fallback={<p>Loading...</p>}>{(x) => <Chart data={x} />}</Wait>
```

- `use()` goes in the component's body. In a handler or a computed it finds nothing and gives the default.
- Focus something in a `<Portal>` or a new part with `onMount`: in the body of the component it is not in the document yet.
- A page still loads its main data before `show(...)`. `<Wait>` is for a part that may come later.

## HTML from the server

`renderToString(() => <Page data={d} />)` (server.ts, in a Worker or the build) writes HTML; `hydrate(el, () => <Page data={d} />)`
in the browser takes it over. For components used both ways:

- Do not touch `document`, `window` or an element in the body of the component. Take elements with `ref` and use them in
  `effect`, `onMount` or a handler: those run once the elements are there, and not on the server.
- JSX is not an element there: no `(<p />) as HTMLElement` followed by calls on it.
- Both sides need the same data: `dataTag(id, data)` on the server, `readData(id)` in the browser. Nothing from the clock,
  the language or `Math.random()` in the first drawing.

- A table with `localSource` is written with its rows. One with `remoteSource` is written waiting, and asks in the browser.
- `renderToStream(() => <Page />, { before, after })` sends all up to a `<Wait>` at once and the rest when its promise is there. In the
  browser give `<Wait for>` the value itself (from `readData`), not a promise.

## Signals and effects

```ts
const n = signal(0), double = computed(() => n.value * 2);
effect(() => { label.textContent = String(double.value); }); // runs now, and after every change of n
batch(() => { a.value = 1; b.value = 2; });                    // effects run once, after both
n.peek();                                                       // read without depending on it
```

- Effects run **at once**, before the write that changed what they read returns (outside `batch`), each once however
  many of the things it read changed. A computed is worked out when read, so keep side effects out of it.
- An effect that writes a signal it also reads runs again until nothing changes; one that never settles is stopped with
  an error. Read that signal with `.peek()`.
- What an effect makes (an inner effect, `onCleanup`) ends when the effect runs again.
- `onMount(fn)` runs once the part is in the document: measure, focus, scroll there, not in the component's body.
- Effects, live parts and `onCleanup(fn)` made while a page draws stop when the page is left. Work that
  outlives the page (a timer, a listener on `document` or `window`) goes through `onCleanup` or `listen()`.
- `bindValue(input, sig)` keeps a form control and a signal in step both ways; everything else is one way.

## Pages, data and links

- One file per address under the pages folder; `export default` the page function. `[name].ts` takes a part of
  the address (`params.name`), `_name.ts` is not a page. The dev server writes the routes file; a build calls
  `writeRoutes()` (src/fsroutes.ts) first.
- A page may export `reads()` (files to fetch early when a link to it is pointed at), `loading()` and `error()`.
- Read data with the app's `load()` or `request()`: they carry the page's abort signal, so a page left half way
  stops reading. Code that is not a page (sidebar, palette) passes `{ signal: null }`.
- Links are plain `<a href="/x">`: the router takes every link to the app. Move in code with `go(href)`. A change
  of view on the same page (a filter, a tab) is written with `setQuery({ view: v })` or
  `setParam("m", null)` (url.ts), not `go` and not `history.replaceState` by hand: they keep the hash and the
  history entry's state.
- A menu, picker or small box that a button opens: `popover({ button, panel })`, or `dropdown(...)` for a menu of
  buttons (ui/popover.ts). Do not write the outside-press, Escape and focus code again.
- A select in your own markup: `createSelect({ id, items, value })` (headless/select.ts), then spread its sets, `<button {...s.trigger}>`, `<div {...s.option(x)}>`.
  Call it in the component's body. A set brings its own `ref`, `onKeyDown` and `onClick`: one of yours on the same element replaces it and
  breaks the select, so put yours on an element around it. Style by `data-state`, `data-active`, `data-side`; a new look is a new theme
  (below), not a rule in shapes/select.css. On touch the system's own `<select>` is often the better one.
- `createLoader({ maxAge })` reads a file again once its answer is older than that; the site's `load()` uses ten minutes.
- A page that finds its address names nothing calls `notFound()`: it throws, so `const x = list.find(...) ?? notFound()` is enough, async or not. The router's
  `notFound` page is drawn.

## A list: tables

A list page is `createTable()` and `<DataTable>`. Do not write paging, sorting, filters or a loading state by hand, and no `<table>` for rows that
are sorted or filtered.

```tsx
import "dicra/filters";                                              // once in the app, when a column has a filter
import { createTable, DataTable, localSource, type Column } from "dicra";

interface Order { id: number; customer: string; status: string; total: number; day: string }

const columns: Column<Order>[] = [
  { key: "customer", label: "Customer", filter: "text", cell: (r) => <a href={`/orders/${r.id}`}>{r.customer}</a> },
  { key: "status", label: "Status", filter: "choice" },
  { key: "total", label: "Total", filter: "number", align: "end", cell: (r) => `$${r.total.toFixed(2)}` },
  { key: "day", label: "Day", filter: "date" },                       // days are "2026-12-05"
  { key: "actions", label: "", sort: false, cell: (r) => <button onClick={() => archive(r)}>Archive</button> },
];

function Orders({ orders }: { orders: Order[] }) {
  const table = createTable({ columns, key: (r) => r.id, source: localSource(orders, columns), sort: { key: "day", dir: "desc" }, url: true });
  return <DataTable table={table} label="Orders" />;
}
```

- Without `cell` the value is shown as it is, a day as "2026-12-05".
- A column sorts and filters on the row's field named by `key`, or on `value: (r) => ...` when it is worked out. `cell` is only what it shows: a column with
  `cell` and no such field needs `value`, or `sort: false`.
- A cell that keeps something of its own (a field, an open menu): `live: (row) => <Note text={() => row.value.note} />` instead of `cell`. It is drawn once and stays when its row
  changes; `row` is a signal.
- A column with `filter`, or `chips`, needs `import "dicra/filters";` once, in the entry file (and in the server's, when it writes the table as HTML). A table without
  filters does without it and is 5 KB smaller. `<TableFilter>`, `<TextFilter>` and the like, put on the page by hand with `filters="none"`, do not need it.
- `columns` stands outside the component, one constant for the table, the source and the server.
- Rows on a server: `source: remoteSource<Order>("/api/orders", load)` with the app's `load`. The server answers `{ rows, matched, page, choices }`; when it holds the
  rows, `answerPage(rows, columns, url.searchParams)` is that answer. The rest of the page stays as it is. In SQL read the view with `viewFromUrl(params, columns)`.
- `load` keeps its answers: after a change on the server clear them (`clears` of `send`, or `clear()`) and call `table.reload()`.
- Rows that change in the page: `localSource(() => rows.value, columns)`, and write a new array.
- `url: true` keeps order, page and filters in the address. Two tables on one page: `url: "a"` and `url: "b"`.
- `select: true` gives checkboxes; `table.selected.value` is a Map of key to row, read only; `table.clearSelected()` empties it, `reload()` does not. Buttons for them
  go in `tools={<Button disabled={() => !table.selected.value.size}>...</Button>}`.
- At most so many: `select: { max: 5, label: (r) => `Compare ${r.name}` }`. Picks that outlive the table or are shared by several: `value`, a `signal<ReadonlyMap<string | number, Order>>(new Map())`
  in a module. Show them with `<Chips label="To compare" items={() => [...picked.value].map(([value, r]) => ({ value, label: r.name }))} remove={...} clear={...} />` in `tools`.
- More than rows from the server (a total before the filters, a date): `createTable<Order, Answer>({ source: remoteSource<Order, Answer>("/api/orders", load) })` with
  `type Answer = RowsPage<Order> & { total: number }`, then `() => table.answer.value?.total`. It is null until the first answer. `empty={() => ...}` can read it too.
- A server that answers in another shape: a source of your own, `async (view, signal) => ({ rows, matched, page, choices })`, pages from 1 (`examples/extensions/board.ts`).
- A choice column of a server that takes one value: `one: true` beside `filter: "choice"`.
- A link to one row of the list: `at: { key: id, index: rank - 1 }` opens the page it is on, marks it and brings it into view.
- More to show of a row than fits in it: `<DataTable table={table} label="Orders" detail={(row) => <Lines of={() => row.value.lines} />} />`. Each row gets a button; `row` is a signal, and what is
  drawn stays when the row changes. In `createTable`: `expand: { one: true, can: (r) => r.lines.length > 0, label: (r) => `Lines of order ${r.id}` }`; `value`, a `signal<ReadonlySet<string | number>>(new Set([5]))`, opens
  some at first. What is read from the server goes in `<Wait>` in there: it is asked when the row opens. Not with `virtualRows`. In your own markup: `table.expander(row)`.
- A row over the others that is none of them (a sponsor, sums): `<DataTable banner={...}>`. Text that must not break: `nowrap: true` on the column; days and numbers have it.
- `chooser` adds the Columns menu, `hidden: true` starts a column left out. `narrow="cards"` turns rows into cards in a narrow place. `sizes: [25, 50, 100]` lets the reader choose.
- Thousands of rows on one page: `size: Infinity` with `rows={virtualRows({ rowHeight: 36 })}`. Pages are the better default.
- Words in another language: `words: { next: "下一页", ... }` in `createTable`; its filters take them from there.
- Filters stand under the column names by themselves. To put them elsewhere: `<DataTable filters="none">` and
  `<div class="row"><TableFilter table={table} column="status" />...</div>`; each brings its label.
  `chips` on `<DataTable>` (or `<FilterChips table={table} />`) shows the filters that are on.
- Own markup: spread `table.head(c)`, `table.sortButton(c)`, `table.pick(row)`, `table.turn("next")` on your elements. From code: `table.sortBy`,
  `setFilter("status", { in: ["paid"] })`, `goTo`, `clearFilters`.
- `createTable` goes in the component's or the page's body, not in a handler: it ends with them.

## Filter fields without a table

For a chart, a map, a list of cards. Each takes a `label` (always, `hideLabel` keeps it for screen readers) and a `value`, a signal it reads and writes:

```tsx
import { Autocomplete, DateRange, MultiSelect, NumberRange, signal, TextFilter, type Filter } from "dicra";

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
- `id` when the page is drawn on a server first; otherwise leave it out.
- One of few options, always one chosen: a plain `<select>` or `createSelect`, not these.

## Charts

```tsx
import { AreaChart, BarChart, LineChart, Sparkline } from "dicra";

const days = [{ day: "2026-12-01", orders: 340, returns: 12 }, { day: "2026-12-02", orders: 310, returns: null }];

<LineChart label="Orders a day" data={days} x="day" xName="Day" series={[{ key: "orders", label: "Orders" }, { key: "returns", label: "Returns" }]} />
<AreaChart label="Sales by channel" data={() => rows.value} x="month" stacked series={[...]} />       // a function: drawn again when rows change
<BarChart label="Sales by country" data={countries} x="name" across series={[{ key: "sales", label: "Sales" }]} />
<Sparkline label="Users, last 30 days" values={[3, 5, 4, 8]} />                                       // in a table cell or beside a number
```

- One row for each place along the chart, one entry in `series` for each line. `key` is a field or a function of the row. `label` is always given.
- **Which one**: change over time is `LineChart`; parts of a whole over time `AreaChart stacked`; amounts side by side `BarChart`, with `across` for long names
  and rankings (sort the rows yourself). One number is no chart: write the number, with a `Sparkline` beside it.
- Numbers are numbers, not text. No number is `null`, never 0: a line has a gap there.
- `x` as `2026-12`, `2026-12-05`, `2026-12-05T10:00Z`, a Date or a number stands at its value, so days that are missing leave their room. The rows run from the
  oldest to the newest; an answer that is newest first goes in as `data={rows.toReversed()}`. Bars stand side by side whatever x is.
- One to six series. When a filter takes series away, give each its own `color` (1 to 6), so the rest keep theirs.
- `format={(n, short) => ...}` writes the numbers; `short` is true on the axis. `xLabel` writes the places; dates are written for you in `words.locale`.
- Two measures of different size are two charts, never two axes in one. The axis begins at 0; only `<LineChart fit>` lets it begin higher.
- The pointer, the arrow keys and a table under the chart come with it: add no tooltip of your own and no `data-v`.
- `busy={() => loading.value}` keeps the old drawing, paler, while newer rows are on their way. `height` is in px; the width is that of its place.
- Many thousand rows: add them up on the server first. A line of more points than the screen has px says no more.
- Another kind of chart: `plot()` gives the axes and places as numbers, `createChart()` the pointer and the keys.

## Buttons, dialogs, tabs, cards, the frame

```tsx
import { ask, Button, Card, Dialog, Shell, signal, Skeleton, StatCard, Tabs, Tip, toast } from "dicra";

<Button kind="main" busy={() => rename.busy.value} onClick={save}>Save</Button>      // kind: main, danger, quiet, or none
<Button label="Close" icon={<X />} />                                                // only an icon: label says what it does
<Button href="/orders/new">New order</Button>                                        // a link that looks like a button
<Tip text="Refreshed every hour"><Button label="Refresh" icon={<Turn />} /></Tip>

const open = signal(false);
<Dialog open={open} title="Rename" actions={<Button kind="main" type="submit" form="rename">Save</Button>}>{() => <form id="rename">...</form>}</Dialog>
<Dialog open={details} title="Order 1042" side="right">{() => <Order />}</Dialog>    // a panel along the edge

if (await ask({ title: "Delete 3 orders?", text: "They cannot be brought back.", yes: "Delete", danger: true })) await remove.run(ids);

const tab = signal("sales");
<Tabs label="Reports" value={tab} items={[{ value: "sales", label: "Sales", panel: () => <Sales /> }, { value: "users", label: "Users", panel: () => <Users /> }]} />

<div class="cards">
  <StatCard label="Revenue" value="$12.4K" change={0.12} note="than last month" trend={[3, 5, 4, 8]} />
  <StatCard label="Refunds" value={() => fmt(refunds.value)} change={0.04} good="down" loading={() => busy.value} />
</div>
<Card title="Orders" actions={<Button size="small">Export</Button>}><LineChart ... /></Card>
<Wait for={load("/api/day")} fallback={<Skeleton lines={3} label="Loading" />}>{(day) => <Day day={day} />}</Wait>
```

The frame, once for the whole app; the router draws the pages in it:

```tsx
const path = signal("/");
let outlet!: HTMLElement;
render(document.body, () => <Shell name="Shop admin" path={() => path.value} outlet={(el) => { outlet = el; }}
  links={[{ href: "/", label: "Overview" }, { title: "Sales", links: [{ href: "/orders", label: "Orders", badge: "12" }] }]} />);
startRouter({ outlet, before: (ctx) => { path.value = ctx.path; }, routes });
```

- `Button` is `type="button"`. In a form the one that sends is `type="submit"`; outside its form it names it, `form="rename"`.
- One `main` button in a view. `danger` takes something away, and asks first with `ask()`. Never `window.confirm` or `alert`.
- The child of `<Dialog>` and each `panel` of `<Tabs>` is a **function**. A dialog is made anew each time it opens; a tab's panel is made once and kept.
- Open and close a dialog by its signal. `mayClose={() => !changed.value}` keeps one with changes open. Do not write a `<Portal>` for a dialog.
- `change` is a part of 1: `0.12` is 12%. `good="down"` where less is better, `"none"` where neither is.
- A tab with an address of its own is a link: `<LinkTabs label="Lists" now={kind} items={[{ value: "all", label: "All", href: "/items" }, { value: "new", label: "New", href: "/items?b=new" }]} />`. The
  router draws the page again for each. `kind="group"` for a choice within a tab. An `href` that takes the table's filters along is a function:
  `() => `/items?${viewToUrl({ ...table.view.value, page: 1 }, new URLSearchParams({ b: "new" }), { sort, size })}``, with the table's own `sort` and `size`. To keep the tab of `<Tabs>` in the address, `effect(() => setParam("tab", tab.value))`.
- What a reader must know stands on the page, not in a `<Tip>`: a finger cannot point.
- `<Shell>` marks the link by `path`: give it `ctx.path`. `/orders/5` marks `/orders`; `/` marks only a link to `/`. Do not set `aria-current` yourself.
- `disabled` and `busy` of a `<Button>` take a function for what changes.

## A page: head, facts, form

```tsx
import { action, Badge, Button, Card, Check, Facts, Field, Form, liveData, PageHead, toast, type Values } from "dicra";

show(() => <div class="stack">                                                         // .stack: one under another; .row: small things side by side; .cards: cards in columns
  <PageHead title="Order 1042" back={{ href: "/orders", label: "Orders" }} actions={<Button>Refund</Button>} />
  <Card title="Details"><Facts items={[["Customer", order.customer], ["State", <Badge tone="good">Paid</Badge>], ["Note", order.note]]} /></Card>
</div>);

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
- `<PageHead>` names the browser's tab too, "Order 1042 · Shop", from the page's `<title>`. `tabTitle` gives another name, `false` leaves it alone. Do not set `document.title`.
- `<Badge>`: `tone` is "good", "warn", "bad", or left out. `<Field type>`: text, email, number, date, url, tel, password, textarea.
- A `back` link goes to the address you give it; the browser's Back brings the list as it was left.
- In a dialog: `<Form id="rename" actions="none">` and the dialog's own `<Button type="submit" form="rename">`. `changed={signal}` is true while it is not saved.
- `<Field>` is for a form that is sent; `<TextFilter>`, `<MultiSelect>` and the like are for a filter that works as you type.
- A picked row or date that changes what a page shows: `const sales = liveData<Sales>(load, () => `/api/sales?from=${day.value.from ?? ""}`, first)`, then
  `data={() => sales.data.value!.days}` and `busy={() => sales.busy.value}` on the charts and cards. Do not write an effect with a fetch in it.
- A component's body runs once and follows nothing. What changes is a function where it is drawn: `<Facts>` of a signal is `{() => <Facts items={[["State", now.value.state]]} />}`.
- Every component in every state, with its code: `examples/gallery/parts.tsx`; `bun run dev examples/gallery` shows it and changes the theme while you look.
- A whole app to copy from: `examples/shop` (overview, list, detail, form).

## A whole small app

A list and a page for one of its rows. `index.html`:

```html
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Books</title>
  <style>body { margin: 0 }</style>
</head>
<body class="ui-page"><script type="module" src="./app.tsx"></script></body>
</html>
```

`app.tsx` beside it:

```tsx
import "dicra/shapes/all.css";           // the shapes, then the theme
import "dicra/themes/soft.css";
import "dicra/filters";                  // the filters under the names of the table's columns
import { Card, createLoader, createTable, DataTable, Facts, HttpError, notFound, pageSignal, PageHead, remoteSource, render, Shell, signal, startRouter, type Child, type Column, type PageCtx } from "dicra";

interface Book { id: number; title: string; genre: string; pages: number; day: string }

const { load } = createLoader({ signal: pageSignal });                             // to send as well: see "Sending and saving"
const path = signal("/");
let outlet!: HTMLElement;
/** Draws a page in the frame, in place of the one before. */
const show = (page: () => Child) => { render(outlet, page); };

const columns: Column<Book>[] = [
  { key: "title", label: "Title", filter: "text", cell: (b) => <a href={`/books/${b.id}`}>{b.title}</a> },
  { key: "genre", label: "Genre", filter: "choice" },
  { key: "pages", label: "Pages", filter: "number", align: "end" },
  { key: "day", label: "Bought", filter: "date" },
];

function books() {
  show(() => {                                                                  // createTable goes in here, not outside show()
    const table = createTable({ columns, key: (b) => b.id, source: remoteSource<Book>("/api/books", load), sort: { key: "day", dir: "desc" }, url: true });
    return <><PageHead title="Books" /><DataTable table={table} label="Books" /></>;
  });
}

async function book({ params }: PageCtx) {
  const b = await load<Book>(`/api/books/${params.id}`).catch((e: unknown) => (e instanceof HttpError && e.status === 404 ? notFound() : Promise.reject(e)));
  show(() => <div class="stack">
    <PageHead title={b.title} back={{ href: "/books", label: "Books" }} />
    <Card title="Details"><Facts items={[["Genre", b.genre], ["Pages", b.pages], ["Bought", b.day]]} /></Card>
  </div>);
}

render(document.body, () => <Shell name="Library" path={() => path.value} outlet={(el) => { outlet = el; }} links={[{ href: "/books", label: "Books" }]} />);
startRouter({
  outlet,
  before: (ctx) => { path.value = ctx.path; },
  routes: [["/", books], ["/books", books], ["/books/:id", book]],
  notFound: () => show(() => <PageHead title="Not found" back={{ href: "/books", label: "Books" }}>Nothing has this address.</PageHead>),
});
```

- Routes are plain functions here. With many pages, one file each: `["/books", pageRoute(() => import("./pages/books"))]`, or a pages folder (above).
- A page draws with `show(() => ...)`: what it makes inside ends when the next page is drawn. Loading comes before it, with `await`.
- TypeScript wants `declare module "*.css";` in one `.d.ts` file of the app for the two imports.

## In a React, Preact, Vue or Svelte app

`dicra/react`, `dicra/preact`, `dicra/vue` and `dicra/svelte` have `DataTable`, the filter fields, `Chips` and the charts as components of that framework: write them as any other there, not with signals. Props
and rules: FRAMEWORKS.md. The layers are thin: what a component can take stands once, in `src/frameworks/parts.tsx`; a new prop of `<DataTable>` or a field goes there too,
and by name in `src/vue.ts`. The samples on the documentation's pages are `test/install/<framework>/src/uses`: `bun run test:package` checks and draws them.

## Where the app runs

The browser's own `location`, `history`, `localStorage`, `fetch` and `window.open` belong to platform.ts. In an app and in dicra itself:

- The address: `appUrl()` gives the one on screen (`.pathname`, `.searchParams`, `.hash`), always written from the app's root. Not `location`.
- Moving: links and `go()`; a change of view: `setQuery`, `setParam`. Never `history.pushState`.
- Small values kept between visits: `store.get(k)`, `store.set(k, v)`; it never throws.
- The network: the app's `load()` and `send()`; `net.fetch` for what is not JSON.
- Another site from code: `openExternal(url)`. In a page, a plain link, with `watchExternal()` called once at the start.
- `setPlatform({ net })`, or any other of its parts, goes before `startRouter()`, and only where there is no web server behind the page. A web app does not call it.
- No inline scripts, no `eval`: an extension's page refuses them. The theme's first script is also a file, ui/theme-boot.js.

## Sending and saving

```tsx
const loader = createLoader({ signal: pageSignal });       // once for the app, in one file: what reads and what sends
export const { load, clear } = loader;
export const send = createSender({ loader });               // both are the app's own: dicra exports no load and no send

const rename = action((name: string) => send("/api/account/name", { name }, { clears: ["/api/account"] }), { done: () => toast("Saved") });

<form ref={(f) => handleSubmit(f, (v) => rename.run(String(v.name)))}>
  <label for="name">Name</label><input id="name" name="name" required maxlength="60" />
  <button class="primary" disabled={() => rename.busy.value}>Save</button>
  {() => rename.error.value && <p class="ferr" role="alert">{rename.error.value}</p>}
</form>
```

- Every change on the server is an `action()` (send.ts) around the app's `send()`: no `fetch` with a method, no hand-kept `busy`
  or error variable, no try around `run`. It never throws: a failure is in `error`, and `run()` gives undefined.
- `clears` names the addresses whose kept answers the change made old, each with all its queries: `/api/orders` takes `/api/orders?page=2` along, not
  `/api/orders/5`. Then `load()` them again, call `table.reload()`, or set the signal the page draws from. `done` is given the server's answer.
- A failed answer is an `HttpError` with `status` and `body`, from `load()` too: `e instanceof HttpError && e.status === 404`.
- The server says what went wrong as `{ "error": "words a person can read" }`; that text is what `error` holds.
- A form's own checks (required, type=email, rules) are handleSubmit's; what the server says goes in `error`.

## While developing

`bun run dev <folder>` serves an app with your changes shown as you save (scripts/dev.ts). When something redraws too often or not at
all, run `uiTrace()` in the console there: each write lists the parts that ran for it, with file and line of code.

## Tests

- `bun test`. DOM tests run in happy-dom: `GlobalRegistrator.register(...)` first, then `await import(...)` the
  code under test (see test/*.test.ts). happy-dom has no layout (`offsetParent`, sizes) and no `SVGAElement`.
- `bun run test:chrome` runs test/dom again in a real Chrome, plus test/chrome/: focus, carets, input
  methods. Run it after changing jsx-runtime, list, render or server.
- Keep logic that needs testing in plain `.ts` files that touch no DOM: they are tested without a browser and run in a Worker too.
- A change of a component, a function or a type gets a line in CHANGES.md under "未发布", with its name as the code has it. `bun run site` lists the names left out.
  What someone has to look at after updating is a point that begins "要核对：": the site makes a box to tick of it. A version written there is shown as that version before its tag is there, and says so.
- A new `.tsx` in src/ has `/** @jsxRuntime automatic */` and, on the next line, `/** @jsxImportSource dicra */` under its first comment (`bun test` checks): in an installed package a bundler reads no tsconfig.json, and TypeScript reads one name in a comment.
- The package is not `src/` but what `bun run package` compiles from it into dist/npm. After a change to imports between files, to exports or to package.json, run `bun run test:package`.
- `bun run format` lays the code out (Biome, biome.json) and CI fails when it was not run. A comment on a member stands on a line of its own above it: at the end of the line before, the formatter gives it to
  that one.
- After a new or changed message in `oops()`, `bun scripts/short.ts --write` and commit ERRORS.md: production builds show its number (`error 12`), and `warn()` is left out there. A check that only leads to a warning starts with `DEV &&` (src/dev.ts), and is left out too.
- After a change in src/, `bun run size --write` and commit size.json: CI fails when it is out of date.

## CSS

- Colours, sizes, gaps and corners are variables: `var(--ui-fg)`, `var(--ui-space-3)`, `var(--ui-r-md)`. The whole list is in [THEMES.md](THEMES.md). Write no
  colour of your own in a page or a shape: it would be wrong in the other themes and in dark.
- One component looks different in one place: set its variable there, `style="--sel-w:100%"`. Everything looks different: a theme, one rule of `--ui-*` values with
  `light-dark(light, dark)` colours. No `[data-theme=dark]` rules.
- `themes/soft.css` is the default and every page loads it: another theme takes from it what it leaves out. `quiet.css` and `ticket.css` are loaded beside it and
  named with `data-ui`. Movement is a variable too (`--ui-spring`, `--ui-open`), and each shape turns its own off under `prefers-reduced-motion`.
- `data-ui` names the theme, `data-theme` light or dark, `data-density` compact, normal or roomy; on `<html>`, or on a part of the page with `class="ui-page"`.
- A new component has three files: headless/x.ts, shapes/x.css (each own variable falls back to a global one where it is used, and is reset in
  `:where([data-ui])`), and a line in THEMES.md. `bun test` checks the last two.

- Designing or restyling a page (site/, examples/, a theme): follow `.claude/skills/design-pages/SKILL.md`, from references to the review. The look of the documentation is in `site/DESIGN.md`.
- Before adding a class name, search the whole repository for it. Short names collide: `.st` (rating stars)
  once shrank the status pills, `.scroll` once pushed tables under the footer.
