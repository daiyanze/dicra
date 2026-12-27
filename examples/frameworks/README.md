# dicra's parts in React, Preact, Vue and Svelte: a trial

A table, three filters and a chart in a page of each framework, over one shared core. React, Preact and Vue have become `dicra/react`,
`dicra/preact` and `dicra/vue` ([FRAMEWORKS.md](../../FRAMEWORKS.md)); the layer for Svelte is still here.

```sh
bun examples/frameworks/build.ts     # http://localhost:3000/react, /preact, /vue, /svelte
bun examples/frameworks/size.ts      # what the parts add to a page
```

| File | |
| --- | --- |
| `../../src/frameworks/core.ts` | what all four share: `mountPart()` draws a dicra component into an element and gives it new props; `<Slot>` is a place in it that the framework fills |
| `../../src/frameworks/parts.tsx` | dicra's data parts with props that any framework can give |
| `../../src/react.ts`, `preact.ts`, `vue.ts` | three of the layers |
| `svelte/Dicra.svelte` | the fourth |
| `*/app.*` | the same page four times; `test/chrome/frameworks.tsx` walks through each |

## How it looks

```tsx
// React, Preact
<TextFilter label="Customer" value={name} onChange={setName} />
<DataTable label="Orders" rows={rows} columns={columns} rowKey={(r) => r.id} select onSelect={setPicked} cells={{ status: (r) => <Status order={r} /> }} />
```
```vue
<!-- Vue -->
<TextFilter label="Customer" v-model="name" />
<DataTable label="Orders" :rows="rows" :columns="columns" :row-key="(r) => r.id" select @select="picked = $event">
  <template #cell-status="row"><Status :order="row" /></template>
</DataTable>
```
```svelte
<!-- Svelte 5 -->
<Dicra of={TextFilter} label="Customer" bind:value={name} />
{#snippet status(row)}<Status order={row} />{/snippet}
<Dicra of={DataTable} label="Orders" {rows} {columns} rowKey={(r) => r.id} select onSelect={(r) => { picked = r; }} cells={{ status }} />
```

## What they add

gzip, minified, for production, in bytes:

| Framework | alone | + the table | + all five |
| --- | ---: | ---: | ---: |
| React 19.3.1 | 65,865 | +20,340 | +26,003 |
| Preact 11.3.0 | 5,646 | +21,380 | +26,992 |
| Vue 3.5.48 | 25,873 | +21,829 | +27,615 |
| Svelte 5.63.0 | 23,783 | +25,344 | +31,066 |
| none, dicra by itself | | 18,299 | 23,721 |

The style sheets come on top: `shapes/all.css` and one theme, about 10 KB.

## What to know

- **Cells are the framework's own**: they have its context, and errors of a dicra part go to its error boundary.
- **A cell starts again when its row changes**: dicra draws the cells of a changed row anew, so state kept inside one is lost.
- **Another word or number in `columns`, `sort`, `size` and the like draws the table anew.** Rows, data, values and handlers are followed.
- **Rows changed in place** (`rows[0].name = "x"`) are followed in Vue and Svelte, one level deep. Handlers there get a copy of the row: find yours by its id.
- **A value the page refuses** (an `onChange` that sets nothing) stays in the field.
- **On a server each part writes an empty place**, and all four frameworks take such a page over without a complaint. dicra can write a chart as HTML, but not yet a
  table's rows: they are read in an effect, and effects do not run there.

Not tried: Vue 2, Svelte 4 and SvelteKit, hot reloading, speed against the frameworks' own tables, Safari and Firefox.
