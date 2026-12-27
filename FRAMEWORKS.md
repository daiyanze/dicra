# dicra in React and Preact

dicra is a framework by itself. Its table, filter fields and charts also come as components of other frameworks, in the same package: a page stays as it is, and takes
only these parts from dicra.

```sh
npm install dicra
```

| Entry | Works with |
| --- | --- |
| `dicra/react` | React 18 and 19, also in Next.js (App Router): the file says `"use client"` |
| `dicra/preact` | Preact 10 and 11 |

```tsx
import "dicra/shapes/all.css";
import "dicra/themes/soft.css";
import { useState } from "react";
import { DataTable, type TableColumn } from "dicra/react";   // or "dicra/preact"

const columns: TableColumn<Order>[] = [
  { key: "customer", label: "Customer", filter: "text" },
  { key: "total", label: "Total", align: "end", filter: "number", cell: (r) => `$${r.total.toFixed(2)}` },
  { key: "status", label: "Status", filter: "choice" },
];

function Orders({ orders }: { orders: Order[] | undefined }) {
  const [picked, setPicked] = useState<Order[]>([]);
  return <DataTable label="Orders" rows={orders} columns={columns} rowKey={(r) => r.id}
    select selected={picked} onSelect={setPicked}
    cells={{ status: (r) => <Status order={r} /> }}
    tools={picked.length > 0 && <Ship orders={picked} />} />;
}
```

How the style sheets work is in [THEMES.md](THEMES.md); `class="ui-page"` on the page's body gives it the theme's colours and text too.

## The components

| | Props beside the obvious |
| --- | --- |
| `DataTable` | `rows` (`undefined` while they are on their way) or `source` (`remoteSource()` of `"dicra"`) with `version`; `columns`, `rowKey`, `cells`; `sort`, `size`, `sizes`, `url`; `select`, `selected`, `onSelect`; `tools`, `banner`, `empty`; `chooser`, `chips`, `filters`, `narrow`, `pinFirst`, `virtual`, `at`, `words` |
| `TextFilter`, `NumberRange`, `DateRange`, `MultiSelect` | `value` and `onChange` with a `Filter`: `{ text }`, `{ min, max }`, `{ from, to }`, `{ in: [...] }`, `{}` for none |
| `Autocomplete` | `value` and `onChange` with a string |
| `Chips` | `items`, `onRemove`, `onClear` |
| `LineChart`, `AreaChart`, `BarChart`, `Sparkline` | those of dicra's own; `data` is a list, `busy` a boolean |

`MultiSelect` and `Autocomplete` take `items`, or `search: async (text, signal) => items` for options on a server, and draw one with `option`.

## Rules

- **What the page draws goes in `cells`, `tools`, `banner`, `empty` and `option`**, not in a column's `cell`: that one gives text. Those parts stay in the page's own
  tree, with its context and its error boundary.
- **`columns` and the settings are better constants.** Written in the component they work too: the table compares their words and numbers. When one of them changes
  (another label, another `size`), the table is drawn anew and begins at its first page, without its filters; picked rows stay only when the page holds them in `selected`.
- **A function in `columns` that reads the page's state** is asked again only when its row changes. Use `cells` for what follows the page.
- **Handlers need no `useCallback`.** A new list with the same rows in it counts as the same list.
- **Without `value` a field keeps its own**, and `onChange` still tells.
- **`url: true` writes the address by itself**; the page's router does not hear of it.

A dicra component of your own: `toReact(component)` (`toPreact`). It runs once, `() => props.rows` in it follows the page, and
`<Slot of={props.cell} args={row} />` is a place the page fills.

```tsx
/** @jsxRuntime automatic */
/** @jsxImportSource dicra */
import { Badge } from "dicra";
import { toReact } from "dicra/react";

export const Stock = toReact((props: { left: number }) => <Badge>{() => `${props.left} left`}</Badge>);
```

## Not yet

- On a server each part writes an empty place, and is drawn in the browser.
- When a row changes, what the page drew in its cells begins again: state kept inside such a cell is lost.
- Not tried: Remix and other server frameworks, hot reloading, the styles of a component library beside dicra's, Safari and Firefox.
