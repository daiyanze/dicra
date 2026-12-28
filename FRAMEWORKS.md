# dicra in React, Preact, Vue and Svelte

dicra is a framework by itself. Its table, filter fields and charts also come as components of other frameworks, in the same package: a page stays as it is, and takes
only these parts from dicra.

```sh
npm install dicra
```

| Entry | Works with |
| --- | --- |
| `dicra/react` | React 18 and 19, also in Next.js (App Router): the file says `"use client"` |
| `dicra/preact` | Preact 10 and 11 |
| `dicra/vue` | Vue 3.3 and later, also in Nuxt 4 |
| `dicra/svelte` | Svelte 5.29 and later, also in SvelteKit 3 |

```tsx
import "dicra/shapes/data.css";
import "dicra/themes/soft.css";
import "dicra/filters";                                       // once in the app, when a column has a filter
import { useState } from "react";
import { DataTable, type TableColumn } from "dicra/react";   // or "dicra/preact"

const columns: TableColumn<Order>[] = [
  { key: "customer", label: "Customer", filter: "text" },
  { key: "total", label: "Total", align: "end", filter: "number", cell: (r) => `$${r.total.toFixed(2)}` },
  { key: "status", label: "Status", filter: "choice" },
];

function Orders({ orders }: { orders: Order[] | undefined }) {
  const [picked, setPicked] = useState<Order[]>([]);
  return <DataTable label="Orders" rows={orders} columns={columns} rowKey="id"
    select selected={picked} onSelect={setPicked}
    cells={{ status: (r) => <Status order={r} /> }}
    tools={picked.length > 0 && <Ship orders={picked} />} />;
}
```

`shapes/data.css` has the shapes of these parts only. A page that also uses dicra's buttons, dialogs and the rest takes `shapes/all.css` instead.

```vue
<script setup lang="ts">
import { ref } from "vue";
import { DataTable, TextFilter, type Filter, type TableColumn } from "dicra/vue";
const name = ref<Filter>({}), picked = ref<Order[]>([]);
</script>

<template>
  <TextFilter label="Customer" v-model="name" />
  <DataTable label="Orders" :rows="orders" :columns="columns" row-key="id" select v-model:selected="picked">
    <template #cell-status="row"><Status :order="row" /></template>
    <template #tools><Ship v-if="picked.length" :orders="picked" /></template>
  </DataTable>
</template>
```

```svelte
<script lang="ts">
  import { DataTable, TextFilter, type Filter } from "dicra/svelte";
  let name = $state<Filter>({}), picked = $state.raw<Order[]>([]);
</script>

{#snippet status(row: Order)}<Status order={row} />{/snippet}

<TextFilter label="Customer" bind:value={name} />
<DataTable label="Orders" rows={orders} {columns} rowKey="id" select bind:selected={picked} cells={{ status }}>
  {#snippet tools()}{#if picked.length}<Ship orders={picked} />{/if}{/snippet}
</DataTable>
```

Beside Ant Design, shadcn/ui or Element Plus, and in a form library: [KITS.md](KITS.md). How the style sheets work is in [THEMES.md](THEMES.md); `class="ui-page"` on the page's body gives it the theme's colours and text too.

## The components

| | Props beside the obvious |
| --- | --- |
| `DataTable` | `rows` (`undefined` while they are on their way) or `source` (`remoteSource()` of `"dicra"`) with `version`; `columns`, `rowKey`, `cells`, `detail`; `sort`, `size`, `sizes`, `url`; `select`, `selected`, `onSelect`; `expand`, `expanded`, `onExpand`; `tree`, `branches`, `onBranch`; `tools`, `banner`, `empty`; `chooser`, `chips`, `filters`, `narrow`, `pinFirst`, `virtual`, `at`, `words` |
| each field below | `label`, `hideLabel`, `id`, `disabled`, `onBlur`, `aria-invalid`, `aria-describedby`, `aria-required`: what a form library hands to a field |
| `TextFilter`, `NumberRange`, `DateRange`, `MultiSelect` | `value` and `onChange` with a `Filter`: `{ text }`, `{ min, max }`, `{ from, to }`, `{ in: [...] }`, `{}` for none |
| `Autocomplete` | `value` and `onChange` with a string |
| `Chips` | `items`, `onRemove`, `onClear` |
| `LineChart`, `AreaChart`, `BarChart`, `Sparkline` | those of dicra's own; `data` is a list, `busy` a boolean |

`MultiSelect` and `Autocomplete` take `items`, or `search: async (text, signal) => items` for options on a server, and draw one with `option`.

In Vue and Svelte the names are the same, and written as those have them:

| React, Preact | Vue | Svelte |
| --- | --- | --- |
| `value`, `onChange` | `v-model` | `bind:value` |
| `selected`, `onSelect` | `v-model:selected`, `@select` | `bind:selected`, `onSelect` |
| `expanded`, `onExpand` | `v-model:expanded`, `@expand` | `bind:expanded`, `onExpand` |
| `branches`, `onBranch` | `v-model:branches`, `@branch` | `bind:branches`, `onBranch` |
| `cells={{ status: (r) => ... }}` | `<template #cell-status="row">` | `cells={{ status }}`, a snippet |
| `detail={(r) => ...}` | `<template #detail="row">` | `{#snippet detail(row)}` in the table |
| `tools`, `banner`, `empty`, `option` | slots of those names; `#option="item"` | snippets of those names |
| `onRemove`, `onClear` of `Chips` | `@remove`, `@clear` | `onRemove`, `onClear` |

## Rules

- **What the page draws goes in `cells`, `detail`, `tools`, `banner`, `empty` and `option`**, not in a column's `cell`: that one gives text. Those parts stay in the page's own
  tree, with its context and its error boundary.
- **`tree={{ children: "items" }}`** puts the rows in that field under each row, or `{ load: (r, view, signal) => ..., has: (r) => r.count > 0 }` asks for them when a row opens. `branches` holds the
  keys of the open ones. `rowKey` must be one of a kind among all of them. `group: "2026"` on columns side by side writes that name over them.
- **`detail` gives each row a button** that opens what it draws under the row. It is drawn when the row opens. `expand={{ one: true, can: (r) => r.lines.length > 0, label: (r) => `Lines of order ${r.id}` }}`
  says how, and `expanded` holds the keys of the open rows. Not together with `virtual`.
- **`rowKey` names the field with a row's id**, `rowKey="id"`. When the id is made of several, give a function: `` rowKey={(r) => `${r.shop}-${r.no}`} ``.
- **What a component in a cell keeps belongs to its row.** It stays when the row's data change, and begins anew when another page puts another row there. The table row itself is used
  again: do not remember anything by its element.
- **`columns` and the settings are better constants.** Written in the component they work too: the table compares their words and numbers. When one of them changes
  (another label, another `size`), the table is drawn anew and begins at its first page, without its filters; picked rows stay only when the page holds them in `selected`.
- **A function in `columns` that reads the page's state** is asked again only when its row changes. Use `cells` for what follows the page.
- **Handlers need no `useCallback`.** A new list with the same rows in it counts as the same list.
- **Rows changed in place** (`rows.value[0].name = "x"`) are followed in Vue and Svelte, one level deep. Handlers and slots there get a copy of the row: find yours by its id.
- **Without `value` a field keeps its own**, and `onChange` still tells. Once it had one, `undefined` empties it: a form that is reset gives that.
- **`url: true` writes the address by itself**; the page's router does not hear of it.

## Filters in the table

A column with `filter`, or `chips`, needs `import "dicra/filters";` once in the app, in every framework: where the style sheets are imported, or in the file with the table (in Next.js,
Nuxt and SvelteKit there, so that the server has it too). Without filters leave it out: the table is then 5 KB smaller. Fields of your own beside the table (`TextFilter` ...) do not need it.

## On a server

Rows, fields and charts are in the HTML that Next.js, Nuxt, SvelteKit or a `renderToString` of your own writes, and the browser takes it over without drawing it again. Except:

- What the page draws in `cells` comes in the browser; until then the column's value stands there as text. `detail`, `tools`, `banner` and `empty` are left out.
- A `source` is asked in the browser: the table is written waiting. Rows that the server has go in `rows`.
- The part of dicra that takes the HTML over is a file of its own, loaded when there is such HTML: the table can be read at once, and used when that has come.
- With `url`, an address that asks for another view than the first is only known in the browser: the table is drawn again there.

In React's StrictMode, which is for development, parts are drawn twice, so the server's elements do not stay there.

## Components of your own

A dicra component of your own: `toReact(component)`, `toPreact(component)`, or `toVue(component, { props: { left: Number } })`, which has to name the props. In Svelte: `<Dicra of={component} left={3} />`. It runs once, `() => props.rows` in it follows the page, and
`<Slot of={props.cell} args={row} />` is a place the page fills. With `args={() => row.value}` it follows a signal, and with `who={() => row.value.id}` what the page keeps there begins anew for another id.

```tsx
/** @jsxRuntime automatic */
/** @jsxImportSource dicra */
import { Badge } from "dicra";
import { toReact } from "dicra/react";

export const Stock = toReact((props: { left: number }) => <Badge>{() => `${props.left} left`}</Badge>);
```

## Not yet

- Not tried: other server frameworks than Next.js, Nuxt and SvelteKit, hot reloading, Safari and Firefox.
