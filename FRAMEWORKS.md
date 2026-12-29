# dicranum in React, Preact, Vue and Svelte

dicranum is a framework by itself. Its table, filter fields, charts and the parts of a talk with a model also come as components of other frameworks, in the same package: a page stays as it is, and takes
only these parts from dicranum.

```sh
npm install dicranum
```

| Entry | Works with |
| --- | --- |
| `dicranum/react` | React 18 and 19, also in Next.js (App Router): the file says `"use client"` |
| `dicranum/preact` | Preact 10 and 11 |
| `dicranum/vue` | Vue 3.3 and later, also in Nuxt 4 |
| `dicranum/svelte` | Svelte 5.29 and later, also in SvelteKit 3 |

```tsx
import "dicranum/shapes/data.css";
import "dicranum/themes/soft.css";
import "dicranum/filters";                                       // once in the app, when a column has a filter
import { useState } from "react";
import { DataTable, type TableColumn } from "dicranum/react";   // or "dicranum/preact"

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

`shapes/data.css` has the shapes of these parts only, and `shapes/ai.css` those of a talk with a model. A page that also uses dicranum's buttons, dialogs and the rest takes `shapes/all.css` instead.

```vue
<script setup lang="ts">
import { ref } from "vue";
import { DataTable, TextFilter, type Filter, type TableColumn } from "dicranum/vue";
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
  import { DataTable, TextFilter, type Filter } from "dicranum/svelte";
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
| `DataTable` | `rows` (`undefined` while they are on their way) or `source` (`remoteSource()` of `"dicranum"`) with `version`; `columns`, `rowKey`, `cells`, `detail`; `sort`, `size`, `sizes`, `url`; `select`, `selected`, `onSelect`; `expand`, `expanded`, `onExpand`; `tree`, `branches`, `onBranch`; `groupBy`, `extras`; `tools`, `banner`, `empty`; `chooser`, `chips`, `filters`, `narrow`, `pinFirst`, `virtual`, `at`, `words` |
| `PickedBar` | `count`, `onClear` and the buttons in it. It goes after the table |
| each field below | `label`, `hideLabel`, `id`, `disabled`, `onBlur`, `aria-invalid`, `aria-describedby`, `aria-required`: what a form library hands to a field |
| `TextFilter`, `NumberRange`, `DateRange`, `MultiSelect` | `value` and `onChange` with a `Filter`: `{ text }`, `{ min, max }`, `{ from, to }`, `{ in: [...] }`, `{}` for none |
| `Autocomplete` | `value` and `onChange` with a string |
| `Chips` | `items`, `onRemove`, `onClear` |
| `LineChart`, `AreaChart`, `BarChart`, `Sparkline` | those of dicranum's own; `data` is a list, `busy` a boolean |

| `Chat`, `Message`, `Suggestions`, `Markdown`, `Sources`, `Composer`, `Thinking`, `ToolCall`, `Approval` | those of dicranum's own ([agents/chat.md](agents/chat.md)), with plain values in place of functions: `text={t.text}`, `live={t.live}`. `Composer`: `value` and `onChange` with a string |
| `CodeBlock` | `code`, `lang`, `name`, `numbers`, `marks`, `wrap`, `actions`: a piece of code outside an answer; `Markdown` draws those in it the same way. Its style is in `ai.css` |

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
| `onRemove`, `onClear` of `Chips`, `PickedBar` | `@remove`, `@clear` | `onRemove`, `onClear` |
| children of `PickedBar`, `Chat`, `Message`, `ToolCall`, `Approval` | the default slot | what stands inside |
| `foot`, `avatar`, `actions` (also of `CodeBlock`), `tools` | slots of those names | snippets of those names |
| `onSend`, `onStop`, `onPick`, `onRetry`, `onAnswer` | `@send`, `@stop`, `@pick`, `@retry`, `@answer` | the same as in React |
| `draw={{ chart: (code) => ... }}` | `<template #draw-chart="code">` | `draw={{ chart }}`, a snippet |

## Groups with sums, columns to draw wider, a CSV file

```tsx
import "dicranum/shapes/extras.css";                             // beside data.css; shapes/all.css has it
import { columnWidths, csvButton, groupRows } from "dicranum";

const byState = groupRows<Order>("status", { sums: { total: "sum" }, whole: true });
const extras = [columnWidths({ keep: "orders" }), csvButton({ name: "orders" })];

<DataTable label="Orders" rows={orders} columns={columns} rowKey="id" groupBy={byState} extras={extras} select selected={picked} onSelect={setPicked} />
<PickedBar count={picked.length} onClear={() => setPicked([])}><button onClick={ship}>Ship</button></PickedBar>
```

They are the same in every framework, and only in the bundle of a page that names them. What each can do: [agents/table.md](agents/table.md). `show` and `name` of `groupRows` give text here. The picked rows as a file:
`saveFile("orders.csv", "\uFEFF" + csvOf(picked, columns), "text/csv")`, all from `"dicranum"`.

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

## A talk with a model

```tsx
import "dicranum/shapes/ai.css";                                 // beside data.css, when an answer holds a table or a chart
import { Chat, Composer, Markdown, Message } from "dicranum/react";

<Chat label="Ask about orders" foot={<Composer label="Question" onSend={ask} busy={busy} onStop={stop} />}>
  {turns.map((t) => <Message key={t.id} from={t.from} live={t.live} copy={t.text}>
    {t.from === "user" ? t.text : <Markdown text={t.text} live={t.live} />}
  </Message>)}
</Chat>
```

- **`text` is all that has come so far**, and `<Chat>` stands in a place with a height. The page talks to its server; whole samples for the four frameworks are in `examples/frameworks` (`chat`) and on the documentation's page.
- **React and Preact, hundreds of messages**: make a message a component of yours in `memo()`, which gets its turn as one prop. Without it each word that comes draws all of them again: with 1,000 messages 11 ms a word against 3 (bench/README.md).
- **`draw`**: which languages there are is read once. What is drawn has the page's context.
- **What an event returns**: in Vue nothing hears it, so `@send` cannot keep the text and `@answer` cannot keep the button busy. Hold the answer in `answer` (null while nobody answered), and set `disabled` where sending is not possible.
- A table of an answer goes between two `<Markdown>`, as in any page.

## Filters in the table

A column with `filter`, or `chips`, needs `import "dicranum/filters";` once in the app, in every framework: where the style sheets are imported, or in the file with the table (in Next.js,
Nuxt and SvelteKit there, so that the server has it too). Without filters leave it out: the table is then 5 KB smaller. Fields of your own beside the table (`TextFilter` ...) do not need it.

## On a server

Rows, fields and charts are in the HTML that Next.js, Nuxt, SvelteKit or a `renderToString` of your own writes, and the browser takes it over without drawing it again. Except:

- What the page draws in `cells` comes in the browser; until then the column's value stands there as text. `detail`, `tools`, `banner` and `empty` are left out, and so are the children of `Chat`, `Message`, `ToolCall` and `Approval`: a talk that a server writes is drawn in the browser.
- A `source` is asked in the browser: the table is written waiting. Rows that the server has go in `rows`.
- The part of dicranum that takes the HTML over is a file of its own, loaded when there is such HTML: the table can be read at once, and used when that has come.
- With `url`, an address that asks for another view than the first is only known in the browser: the table is drawn again there.

In React's StrictMode, which is for development, parts are drawn twice, so the server's elements do not stay there.

## Components of your own

A dicranum component of your own: `toReact(component)`, `toPreact(component)`, or `toVue(component, { props: { left: Number } })`, which has to name the props. In Svelte: `<Dicranum of={component} left={3} />`. It runs once, `() => props.rows` in it follows the page, and
`<Slot of={props.cell} args={row} />` is a place the page fills. With `args={() => row.value}` it follows a signal, and with `who={() => row.value.id}` what the page keeps there begins anew for another id.

```tsx
/** @jsxRuntime automatic */
/** @jsxImportSource dicranum */
import { Badge } from "dicranum";
import { toReact } from "dicranum/react";

export const Stock = toReact((props: { left: number }) => <Badge>{() => `${props.left} left`}</Badge>);
```

## Not yet

- Not tried: other server frameworks than Next.js, Nuxt and SvelteKit, hot reloading, Safari and Firefox.
