# Writing code with dicranum: the rules

Read this before writing or changing code that uses it. dicranum is a framework of its own, so no model
has seen it: what looks right from React, Preact or Solid is often wrong here. README.md explains the parts;
this page is the short list of what to write, what not, and why.

Used wrongly, it says so: errors and console messages start with `dicranum:`, name the mistake and say the
fix. Do what they say.

## Which page to read

This page is for every task. Of the others, read those for what you build.

| You need | Read |
| --- | --- |
| A list with rows: `createTable`, `<DataTable>`, `<EditCell>`, `<TableFilter>`, `<FilterChips>` | [agents/table.md](agents/table.md) |
| Filters for a chart or cards: `<TextFilter>`, `<NumberRange>`, `<DateRange>`, `<MultiSelect>`, `<Autocomplete>`, `<Chips>`; `liveData` | [agents/filters.md](agents/filters.md) |
| `<LineChart>`, `<AreaChart>`, `<BarChart>`, `<PieChart>`, `<ScatterChart>`, `<Heatmap>`, `<Gauge>`, `<Sparkline>` | [agents/charts.md](agents/charts.md) |
| `<Button>`, `<Dialog>`, `ask`, `<Tip>`, `<Menu>`, `<Popup>`, `<ContextMenu>`, `<HoverCard>`, `<Menubar>`, `<Toolbar>`, `<CopyButton>`, `toast`, `popover`, `dropdown` | [agents/actions.md](agents/actions.md) |
| `<PageHead>`, `<Facts>`, `<Badge>`, `<Card>`, `<StatCard>`, `<Skeleton>`, `<Tabs>`, `<LinkTabs>`; `<Alert>`, `<Progress>`, `<Spinner>`, `<Empty>`; `<List>`, `<Item>`, `<Avatar>`, `<Divider>`, `<Kbd>`; `<Accordion>`, `<Breadcrumbs>`, `<Pagination>`, `<Steps>`; `<Prose>`, `<ScrollArea>`, `<Ratio>`; `<Tree>`, `<SortList>`, `<Split>`, `<Timeline>`, `<QrCode>` | [agents/show.md](agents/show.md) |
| `<Form>`, `<Field>`, `<Check>`, `createSelect`; saving with `action` and `send` | [agents/form.md](agents/form.md) |
| `<RadioGroup>`, `<Segmented>`, `<NumberField>`, `<PasswordField>`, `<SearchField>`, `<DateField>`, `<TimeField>`, `<Slider>`, `<Rating>`, `<CodeField>`, `<FileField>`, `<TagsField>`, `<ColorField>`, `<TreeSelect>`, `<Cascader>`, `<Transfer>` | [agents/inputs.md](agents/inputs.md) |
| For a phone: `<Screen>`, `<NavBar>`, `<TabBar>`, `<Fab>`, `<Sheet>`, `choose`, `<Wheel>`, `<Wheels>`, `<Keypad>`, `<PullRefresh>`, `<LoadMore>`, `<SwipeActions>`, `<Carousel>`, `viewImages` | [agents/touch.md](agents/touch.md) |
| AI chat: `<Chat>`, `<Message>`, `<Composer>`, `<Markdown>`, `<Suggestions>`, `<Thinking>`, `<ToolCall>`, `<Approval>`, `<Sources>` | [agents/chat.md](agents/chat.md) |
| `<Shell>`, the frame round the pages | [agents/frame.md](agents/frame.md) |
| Pages written on a server: `renderToString`, `hydrate` | [agents/server.md](agents/server.md) |
| A page inside a native app (a WebView): `startWebview`, `tellApp`, `onApp`, `buzz` | [agents/webview.md](agents/webview.md) |
| To change dicranum itself | [agents/dicranum.md](agents/dicranum.md) |

`components/table` there is `src/components/table.tsx` in the repository, `lib/components/table.d.ts` in the package.

## JSX

A browser cannot run JSX: the app's bundler compiles `<p class="a">hi</p>` to `jsx("p", { class: "a", children: "hi" })`, imported from
`dicranum/jsx-runtime` (tsconfig.json: `"jsx": "react-jsx"`, `"jsxImportSource": "dicranum"`). That call makes real DOM nodes, once. Nothing is diffed and a component never runs again.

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
- A part redraws too often or not at all: `uiTrace()` in the browser's console, while developing, lists for each write the parts that ran for it.

## Pages, data and links

- One file per address under the pages folder; `export default` the page function. `[name].ts` takes a part of
  the address (`params.name`), `_name.ts` is not a page. The dev server writes the routes file; a build calls
  `writeRoutes()` (src/fsroutes.ts) first.
- A page may export `reads()` (files to fetch early when a link to it is pointed at), `loading()` and `error()`.
- Read data with the app's `load()` or `request()`: they carry the page's abort signal, so a page left half way
  stops reading. Code that is not a page (sidebar, palette) passes `{ signal: null }`.
- Links are plain `<a href="/x">`: the router takes every link to the app. Move in code with `go(href)`, from "dicranum". A change
  of view on the same page (a filter, a tab) is written with `setQuery({ view: v })` or
  `setParam("m", null)` (url.ts), not `go` and not `history.replaceState` by hand: they keep the hash and the
  history entry's state.
- `createLoader({ maxAge })` reads a file again once its answer is older than that; the site's `load()` uses ten minutes.
- A page that finds its address names nothing calls `notFound()`: it throws, so `const x = list.find(...) ?? notFound()` is enough, async or not. The router's
  `notFound` page is drawn.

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
import "dicranum/shapes/all.css";           // the shapes, then the theme
import "dicranum/themes/soft.css";
import "dicranum/filters";                  // the filters under the names of the table's columns
import { Card, createLoader, createTable, DataTable, Facts, HttpError, notFound, pageSignal, PageHead, remoteSource, render, Shell, signal, startRouter, type Child, type Column, type PageCtx } from "dicranum";

interface Book { id: number; title: string; genre: string; pages: number; day: string }

const { load } = createLoader({ signal: pageSignal });                             // to send as well: agents/form.md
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

- An app of one page needs no router and no `<Shell>`: `render(document.body, () => <main>...</main>)`; `createLoader({})` then, without `pageSignal`.
- Routes are plain functions here. With many pages, one file each: `["/books", pageRoute(() => import("./pages/books"))]`, or a pages folder (above).
- A page draws with `show(() => ...)`: what it makes inside ends when the next page is drawn. Loading comes before it, with `await`.
- TypeScript wants `declare module "*.css";` in one `.d.ts` file of the app for the two imports.
- Every component in every state, with its code: `examples/gallery/parts.tsx`; `bun run dev examples/gallery` shows it and changes the theme while you look.
- Whole pages to copy, a file each, from "dicranum" only: `examples/blocks` (dashboard, chat, list, detail, form in steps, settings, team, plan, sign in, sign up, app frame, phone).
- A whole app to copy from: `examples/shop` (overview, list, detail, form).

## In a React, Preact, Vue or Svelte app

`dicranum/react`, `dicranum/preact`, `dicranum/vue` and `dicranum/svelte` have `DataTable`, the filter fields, `Chips`, the charts and AI chat as components of that framework: write them as any other there, not with signals. Props
and rules: FRAMEWORKS.md. Beside Ant Design, shadcn/ui or Element Plus, or in a form library: KITS.md. The layers are thin: what a component can take stands once, in `src/frameworks/parts.tsx`; a new prop of `<DataTable>` or a field goes there too,
and by name in `src/vue.ts`. The samples on the documentation's pages are `test/install/<framework>/src/uses`: `bun run test:package` checks and draws them.

## Where the app runs

The browser's own `location`, `history`, `localStorage`, `fetch` and `window.open` belong to platform.ts. In an app and in dicranum itself:

- The address: `appUrl()` gives the one on screen (`.pathname`, `.searchParams`, `.hash`), always written from the app's root. Not `location`.
- Moving: links and `go("/orders/5")`, imported from "dicranum" like everything on this page; a change of view: `setQuery`, `setParam`. Never `history.pushState`.
- Small values kept between visits: `store.get(k)`, `store.set(k, v)`; it never throws.
- The network: the app's `load()` and `send()`; `net.fetch` for what is not JSON.
- Another site from code: `openExternal(url)`. In a page, a plain link, with `watchExternal()` called once at the start.
- In a native app's WebView: `startWebview()` first (agents/webview.md). With no server behind the page and no app round it: `setPlatform({ address: hashAddress() })`.
- `setPlatform({ net })`, or any other of its parts, goes before `startRouter()`, and only where there is no web server behind the page. A web app does not call it.
- No inline scripts, no `eval`: an extension's page refuses them. The theme's first script is also a file, ui/theme-boot.js.

## CSS

- Colours, sizes, gaps and corners are variables: `var(--ui-fg)`, `var(--ui-space-3)`, `var(--ui-r-md)`. The whole list is in [THEMES.md](THEMES.md). Write no
  colour of your own in a page or a shape: it would be wrong in the other themes and in dark.
- One component looks different in one place: set its variable there, `style="--sel-w:100%"`. Everything looks different: a theme, one rule of `--ui-*` values with
  `light-dark(light, dark)` colours. No `[data-theme=dark]` rules.
- `themes/soft.css` is the default and every page loads it: another theme takes from it what it leaves out. `quiet.css` and `ticket.css` are loaded beside it and
  named with `data-ui`. Movement is a variable too (`--ui-spring`, `--ui-open`), and each shape turns its own off under `prefers-reduced-motion`.
- Beside Tailwind CSS, or another reset: [THEMES.md](THEMES.md#beside-tailwind-css). No setting is needed; keep its utilities for your own elements.
- `data-ui` names the theme, `data-theme` light or dark, `data-density` compact, normal or roomy; on `<html>`, or on a part of the page with `class="ui-page"`.
