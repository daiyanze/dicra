# A list with a table: createTable, <DataTable>, <EditCell>, <PickedBar>

Every prop with its type and a comment: `components/table`, `components/extras`, `components/edit`, `headless/table`, `data/view`. Nothing else of dicranum needs reading to use what is on this page.

A list page is `createTable()` and `<DataTable>`. Do not write paging, sorting, filters or a loading state by hand, and no `<table>` for rows that
are sorted or filtered.

```tsx
import "dicranum/filters";                                              // once in the app, when a column has a filter
import { createTable, DataTable, localSource, type Column } from "dicranum";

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
- A column with `filter`, or `chips`, needs `import "dicranum/filters";` once, in the entry file (and in the server's, when it writes the table as HTML). A table without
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
- **Rows under rows** (folders, an account with its accounts): `createTable({ ..., tree: { children: (r) => r.items } })`. The first column gets the buttons and the steps in. `key` is one of a kind among all of
  them; pages and `matched` count the first level. `localSource` sorts each row's own among themselves, and a filter keeps and opens the way to what it finds. Asked for when a row is opened:
  `tree: { load: (r, view, signal) => ..., has: (r) => r.count > 0 }`. `value` is a signal of the open keys, as with `expand`; `table.openBranch(key, true)` opens one. Things without columns are a `<Tree>`.
- **Names over several columns**: `group: "2026"` on those that stand side by side, or `group: ["2026", "Spring"]` for two rows of names. `label` stays short, "Orders": lists of columns say all of it.
- **Cells that are changed where they stand**: `live: (row) => <EditCell label="Note" value={() => row.value.note} save={(note) => update(row.value.id, { note })} />`. `save` writes the rows of a `localSource`, or returns
  the promise of a request: the new value shows at once, and when it fails the field is back with what was typed and the error's message. `type="number"` gives and takes a number or null, `type="date"` a day,
  `options` one of a list; `check={(v) => !v && "It needs a name."}` turns a value away, `show` writes it. It is no `<Field>`, and several fields at once are a `<Dialog>` with a `<Form>`.
- A row over the others that is none of them (a sponsor, sums): `<DataTable banner={...}>`. Text that must not break: `nowrap: true` on the column; days and numbers have it.
- `chooser` adds the Columns menu, `hidden: true` starts a column left out. `narrow="cards"` turns rows into cards in a narrow place. `sizes: [25, 50, 100]` lets the reader choose.
- Thousands of rows on one page: `size: Infinity` with `rows={virtualRows({ rowHeight: 36 })}`. Pages are the better default.
- Words in another language: `words: { next: "下一页", ... }` in `createTable`; its filters take them from there.
- Filters stand under the column names by themselves. To put them elsewhere: `<DataTable filters="none">` and
  `<div class="row"><TableFilter table={table} column="status" />...</div>`; each brings its label.
  `chips` on `<DataTable>` (or `<FilterChips table={table} />`) shows the filters that are on.
- **Columns to draw wider**: `<DataTable extras={[columnWidths({ keep: "orders" })]} />`. A grip at the end of each name, also by the arrow keys; Enter or a double click fits the column to its text.
  `keep` names the widths for the next visit. Until the first drag the table is laid out as before.
- **A CSV file**: `extras={[csvButton({ name: "orders" })]}` puts a button over the table. It saves all rows that pass the filters, on every page, with the columns on screen; a server is asked for a page after
  another. A column gives its value, not its `cell`; `csv: (r) => ...` on the column gives something else, `csv: false` leaves it out. From a button of yours: `saveCsv(table, { name: "orders", picked: true })`.
  Tens of thousands of rows on a server: let the server write the file.
- **Groups with sums**: `createTable({ ..., groupBy: groupRows("status", { sums: { total: { of: "sum", show: money }, price: "mean" }, whole: true }) })`; `<DataTable>` stays as it is. `by` can be a function,
  `(r) => r.day.slice(0, 7)` for months. Kinds: `"sum"`, `"mean"`, `"min"`, `"max"` or `(rows) => ...`. Groups stand in the order of the rows; `order: (a, b) => b.count - a.count` says another. `closed: true` starts
  with the groups closed. Rows at hand stand on one page unless `size` is given; sums are of all pages. A server answers with `answerGroups(rows, columns, url.searchParams, "status", { sums })`, or
  `{ rows, matched, page, groups, whole }` with the rows in the order of their groups. Not with `tree` or `virtualRows`.
- **What to do with picked rows**: after the table, `<PickedBar table={table} all><Button onClick={archive}>Archive</Button></PickedBar>`. It comes up at the foot of the screen while rows are picked, with how many and
  a button that lets go of them; `all` adds one that picks every row that passes the filters. Buttons that are always there go in `tools`.
- Own markup: spread `table.head(c)`, `table.sortButton(c)`, `table.pick(row)`, `table.turn("next")` on your elements. From code: `table.sortBy`,
  `setFilter("status", { in: ["paid"] })`, `goTo`, `clearFilters`.
- `createTable` goes in the component's or the page's body, not in a handler: it ends with them.
