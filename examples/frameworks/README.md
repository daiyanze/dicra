# dicra's parts in React, Preact, Vue and Svelte: a trial

A table, three filters and a chart in a page of each framework, over one shared core. Not in the package, and nothing in `src/` knows of it.

```sh
bun examples/frameworks/build.ts     # http://localhost:3000/react, /preact, /vue, /svelte
bun examples/frameworks/size.ts      # what the parts add to a page
```

| File | |
| --- | --- |
| `core.ts` | what all four share: `mountPart()` draws a dicra component into an element and gives it new props; `<Slot>` is a place in it that the framework fills |
| `parts.tsx` | five components with props that any framework can give |
| `react.ts`, `preact.ts`, `vue.ts`, `svelte/Dicra.svelte` | the layers, 25 to 60 lines each |
| `*/app.*` | the same page four times; `test/chrome/frameworks.tsx` walks through each |

## How it looks

```tsx
// React, Preact
<Text label="Customer" value={name} onChange={setName} />
<Table label="Orders" rows={rows} columns={columns} rowKey={(r) => r.id} select onSelect={setPicked} cells={{ status: (r) => <Status order={r} /> }} />
```
```vue
<!-- Vue -->
<Text label="Customer" v-model="name" />
<Table label="Orders" :rows="rows" :columns="columns" :row-key="(r) => r.id" select @select="picked = $event">
  <template #cell-status="row"><Status :order="row" /></template>
</Table>
```
```svelte
<!-- Svelte 5 -->
<Dicra of={Text} label="Customer" bind:value={name} />
{#snippet status(row)}<Status order={row} />{/snippet}
<Dicra of={Table} label="Orders" {rows} {columns} rowKey={(r) => r.id} select onSelect={(r) => { picked = r; }} cells={{ status }} />
```

## What they add

gzip, minified, for production, in bytes:

| Framework | alone | + the table | + all five |
| --- | ---: | ---: | ---: |
| React 19.3.1 | 65,865 | +19,604 | +25,158 |
| Preact 11.3.0 | 5,646 | +20,745 | +26,349 |
| Vue 3.5.48 | 25,873 | +20,961 | +26,639 |
| Svelte 5.63.0 | 23,783 | +24,634 | +30,172 |
| none, dicra by itself | | 18,285 | 23,707 |

The style sheets come on top: `shapes/all.css` and one theme, about 10 KB.

## What to know

- **Cells are the framework's own**: they have its context, and errors of a dicra part go to its error boundary.
- **A cell starts again when its row changes**: dicra draws the cells of a changed row anew, so state kept inside one is lost.
- **`columns`, `sort`, `size` and which columns have `cells` are read once.** Rows, data, values and handlers are followed.
- **Rows changed in place** (`rows[0].name = "x"`) are followed in Vue and Svelte, one level deep. Handlers there get a copy of the row: find yours by its id.
- **A value the page refuses** (an `onChange` that sets nothing) stays in the field.
- **On a server each part writes an empty place**, and all four frameworks take such a page over without a complaint. dicra can write a chart as HTML, but not yet a
  table's rows: they are read in an effect, and effects do not run there.
- **The package as it is now, TypeScript with JSX, does not do for everyone**: Svelte's type check fails on it. Compiled to JavaScript with `.d.ts` files, as a
  try-out, it passed the type checks and builds of all four Vite templates unchanged.

Not tried: older versions (React 18, Vue 2, Svelte 4), Next, Nuxt and SvelteKit, hot reloading, speed against the frameworks' own tables, Safari and Firefox.
