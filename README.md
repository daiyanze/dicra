<img src="site/logo/moss.svg" alt="" width="120" height="120">

# dicranum

A user interface framework for the web with no dependencies: signals, JSX, a router and a loader, and a full set of
components over them. Its data table is the strongest of them; forms, dialogs, menus, navigation, charts and what a finger
does on a phone are there too. The same page runs in a browser and inside a native app's WebView.

Pages change without reloading, data is fetched once and early, Back lands where you were, and the keyboard works. There is no
compiler of its own (any bundler that reads TypeScript and JSX, such as Vite or Bun, turns them into the JavaScript a browser
runs) and no virtual DOM.

It began as the `lean/` folder of Nichedawn ([ORIGIN.md](ORIGIN.md)).

Writing code with it (a person or an agent): read [AGENTS.md](AGENTS.md) first, and of [agents/](agents) the pages it names for what you build: the short list of what to write and the
mistakes that look right from React. A mistake in use comes back as a message starting with `dicranum:` that names the fix
([src/dev.ts](src/dev.ts)). A production build has a number instead: [ERRORS.md](ERRORS.md).

For a talk with a model there are the messages, the field, text that is drawn while it comes, tools, sources and a question to a person before anything is done, with dicranum's tables and charts in
the answers. dicranum does not call a model: your server does. A page to begin from: `examples/blocks/ask-data.tsx`.

The table, the filter fields, the charts and the parts of such a talk also come as React, Preact, Vue and Svelte components, `dicranum/react`, `dicranum/preact`, `dicranum/vue` and `dicranum/svelte`: [FRAMEWORKS.md](FRAMEWORKS.md). Beside Ant Design, shadcn/ui or Element Plus, and in form libraries: [KITS.md](KITS.md).

## When to use it

Good fit: dashboards, data browsers, internal tools, shops and settings with their forms, docs, and the pages of a phone app that
are web pages: in a WebView of React Native, or of iOS and Android themselves ([agents/webview.md](agents/webview.md)).

Poor fit: real-time collaboration, large editors, apps where most of the screen is shared state. Use React,
Svelte or similar there. It draws web pages, not the native controls of a phone. The general components are for pages written with dicranum;
in React, Preact, Vue and Svelte there are the table, the filters, the charts and the talk with an AI. dicranum has small signals (`reactive.ts`) and form helpers (`forms.ts`) for the parts of
a page that change in place, but a page is still a function that writes HTML.

Size (minified and gzipped): signals, JSX, `<For>` and `<Catch>` 5.3 KB; router and loader 3.6 KB. A bundler only keeps the parts a
project imports; [size.json](size.json) has each part, and `bun run size` says what a change adds. All of it together is 76 KB and 24 KB of CSS;
a page in React with one table takes 17 KB.

## Parts

The files are in `src/`.

| File | What it does |
| --- | --- |
| `router.ts` | `startRouter()`: takes in-site link clicks, `pushState`, Back/Forward, keeps the old page until the new one is drawn, a busy line after 150 ms, scroll memory per address, focus to the outlet, prefetch on hover; a page left before it has drawn is cancelled (`ctx.signal`, `pageSignal`) and never lands on the next one; `#part` links land on the part; `whole` leaves a click to the browser when a new version is up, `startAt` is where the first page is scrolled to |
| `routes.ts` | `matchRoute()`: patterns like `/day/:day` or `/day/:day(\\d{4}-\\d\\d-\\d\\d)`; pure, tested |
| `links.ts` | `isAppLink()` (which clicks the router takes; pure, tested), `markExternal()` / `watchExternal()` (outside links get a new tab and `rel`) |
| `data.ts` | `createLoader()`: `load(url)` fetches JSON once and shares it; failures are not cached; `prefetch(urls)`; `createLoader({ signal: pageSignal })` ties each read to the page that asked, `{ signal: null }` for code that is not a page; `maxAge` (ms) reads an answer again once it is older, so a tab left open sees new data |
| `reactive.ts` | `signal()`, `computed()`, `effect()`, `batch()`; `mount(el, render)` redraws a block when what it read changes; `bindValue()` ties a control to a signal; `selector()` for one picked out of many; `onMount()`, and `onCleanup()` when the page or part is left. A change runs each effect once, never on half of it. Effects made by a page stop on their own when it is left |
| `send.ts` | `createSender()` (JSON out, JSON or an `HttpError` back, and forgets the kept answers the change made old), `action()` (one run at a time, with `busy` and `error` as signals) |
| `forms.ts` | `readForm()` / `fillForm()`, `checkForm()` (the browser's own checks plus your rules, messages under each field), `handleSubmit()` (checks, runs, disables the button meanwhile), `syncQuery()` (fields live in the address bar) |
| `markdown.ts`, `docs.ts` | `markdown(text)` gives `{ meta, title, html, toc }`: front matter, headings with ids, lists, tables, code, quotes and GitHub alerts (`> [!TIP]`), everything else escaped. `docs.ts` (build time) turns a folder like `docs/guide/<lang>/01-start.md` into served `.md` files and an `index.json` of pages, with `{{name}}` filled in from the code (an unknown name fails the build); `docHref()` turns `./02-x.md` links into page addresses |
| `jsx-runtime.ts` | JSX into real DOM nodes, no diffing: `class` as a string, object or list, `onClick`-style listeners, `ref`, typed attributes (a typo is a type error); a function or signal as an attribute or child redraws only that part; SVG and MathML; `<Catch>` keeps an error to its part; `<Html html>` / `raw()` for trusted HTML strings |
| `list.ts` | `<For each key>`: only rows that are new, gone or out of order are touched, the rest keep elements, focus and text being typed |
| `server.ts`, `hydrate.ts`, `render.ts` | `renderToString()` writes the same components as HTML in a Worker or a build; `hydrate()` takes that HTML over in the browser, with what was typed meanwhile; `render()` draws from scratch; `dataTag()` / `readData()` carry the data |
| `parts.ts` | `context()` (a value for every component below), `<Portal>` (drawn in the body: dialogs, menus), `<Wait for={promise}>` (a fallback until it is there); `renderToStream()` in `server.ts` sends the page up to a `<Wait>` and goes on when its data is in |
| `hot.ts`, `debug.ts` | while developing only, dropped from the built site: a saved page is drawn again without a reload (address, scroll, data and typed text stay; the page's signals start over), and `uiTrace()` in the console says which write made which parts run |
| `pages.ts`, `fsroutes.ts` | pages by file: `pages/day/[day].tsx` is `/day/:day`; `fsroutes.ts` writes the routes module from the folder at build time, `pageRoute()` loads each file when first opened, a page file can export `reads`, `loading`, `error`; `notFound()` from a page draws the app's notFound page |
| `feature.ts` | `lazy(() => import("./page"), "pageFn")` (a page's code is downloaded when first opened or pointed at), `defineFeature({ name, routes, prefetch, palette, go })` and `combine()` (each block of the app registers itself; a route or key claimed twice fails at start-up), per-route `{ page, loading, error }`, `ChunkError` |
| `html.ts` | `esc()`, and `html\`...\`` which escapes every value unless it is `raw()` or another `html` result |
| `ui/palette.ts` | `createPalette()`: Cmd/Ctrl+K box; you give `items(query)`; `rank()` / `filterRanked()` order matches |
| `ui/keys.ts` | `startKeys()`: Cmd/Ctrl+key, single keys (ignored while typing), `g` then a letter; `rowWalker()` for j/k over table rows |
| `platform.ts` | `setPlatform({ address, store, net, external })`: where the app's address lives, where small values are kept, how it reads the network, how another site opens. The web is the default; `hashAddress()` keeps the address after the `#`, for a page with no server; an extension's page hands in its own. Every other file goes through it |
| `webview.ts` | `startWebview()`, for a page inside a native app: the phone's Back button closes what is open and then goes back, the frame and dialogs keep clear of the notch and the keyboard, `tellApp()` and `onApp()` pass words to the app and back |
| `url.ts` | `setQuery(params, path?)`, `setParam(name, value)`, `rewrite(href)`: a change of view on the same page written into the address, with no new history entry and the entry's scroll kept |
| `ui/popover.ts` | `popover({ button, panel })`: opens and closes by the button, closes on a press outside and on Escape, `flip` or `fixed` placing, listens to the document only while open; `dropdown()` adds a menu's keys (arrows, Home/End, letters, Tab) |
| `ui/select.ts` | `startSelectMenus()`: every `<select>` under a root becomes the app's own menu; the select stays the source of truth |
| `headless/select.ts` | `createSelect()`: a select's keys, focus and ARIA with no looks. The elements are yours; styles hang on `data-state`, `data-active` and the like. Its shape is `shapes/select.css`; `bun run dev examples/themes` shows it in every theme. 3.6 KB with the signals and `popover.ts` it uses, minified and gzipped |
| `data/view.ts` | the rules of a data table, with no DOM, for the page and a Worker: `localSource()` (rows at hand, sorted orders remembered), `remoteSource()` (a server that pages), `answerPage()` (that server's answer), the view in an address |
| `headless/table.ts` | `createTable()`: order, pages, filters, chosen columns, picked rows, loading and errors, with no looks |
| `components/table.tsx`, `filters.ts`, `headless/virtual.tsx` | `<DataTable>`: the table drawn (`import "dicranum/filters"` when its columns have filters), with its header and first column in view; `virtualRows()` draws only the rows on screen. `bun run dev examples/table` shows it over 100,000 rows |
| `components/extras.tsx`, `data/group.ts`, `data/csv.ts` | what a table can have beside the rest, each only in the page that names it: `columnWidths()` (columns to draw wider), `csvButton()` and `saveCsv()`, `groupRows()` (groups with their sums), `<PickedBar>` (what to do with the picked rows) |
| `components/filters.tsx` | the fields a list is filtered with: `<TextFilter>`, `<NumberRange>`, `<DateRange>`, `<MultiSelect>`, `<Autocomplete>`; `<TableFilter>` is the one that suits a table's column, `<FilterChips>` shows those that are on, `<Chips>` anything else that was chosen. `bun run dev examples/filters` shows them |
| `headless/combobox.ts`, `headless/daterange.ts`, `headless/numberrange.ts` | the same with no looks: `createMultiSelect()`, `createAutocomplete()` (options at hand or searched on a server), `createDateRange()`, `createNumberRange()` |
| `components/charts.tsx` | `<LineChart>`, `<AreaChart>`, `<BarChart>` and `<Sparkline>`: SVG in the theme's colours, read with the pointer, the arrow keys or as a table. `bun run dev examples/charts` shows them |
| `components/button.tsx`, `tabs.tsx`, `dialog.tsx`, `tip.tsx`, `card.tsx`, `shell.tsx` | `<Button>`, `<Tabs>` and `<LinkTabs>`, `<Dialog>` and `ask()`, `<Tip>`, `<Card>`, `<StatCard>`, `<Skeleton>`, and `<Shell>`, the frame of an app with its links at the side. `bun run dev examples/parts` shows them |
| `components/input.tsx`, `when.tsx`, `choice.tsx`, `entry.tsx`, `tags.tsx` | the fields: text with something before it, numbers, passwords, days, times, months and quarters, colours, choices, sliders, stars, codes, files, tags |
| `components/menu.tsx`, `over.tsx`, `bars.tsx`, `notice.tsx`, `ui/toast.ts` | `<Menu>`, `<Popup>`, `<ContextMenu>`, `<HoverCard>`, `<Menubar>`, `<Toolbar>`; `<Alert>`, `<Progress>`, `<Spinner>`, `<Empty>`, `toast()` |
| `components/item.tsx`, `fold.tsx`, `ways.tsx`, `text.tsx`, `tree.tsx`, `sort.tsx`, `time.tsx`, `pie.tsx` | lists, faces, folds, the way here, pages, steps, writing, trees, an order to drag, two parts with a line, time, QR codes, a pie |
| `components/appbar.tsx`, `sheet.tsx`, `wheel.tsx`, `touch.tsx`, `slides.tsx` | for a phone: bars, sheets, wheels, pull to refresh, load more, swiped rows, a keypad, a carousel, pictures. `bun run dev examples/gallery` shows every component in every theme |
| `components/code.tsx`, `syntax.ts` | `<CodeBlock>`: code in colour, with a copy button; `codeLines()` finds the words, with no DOM |
| `components/chat.tsx`, `composer.tsx`, `answer.tsx`, `work.tsx` | a talk with a model: `<Chat>`, `<Message>`, `<Suggestions>`, `<Composer>`, `<Markdown>`, `<Sources>`, `<Thinking>`, `<ToolCall>`, `<Approval>` |
| `components/form.tsx`, `components/page.tsx` | `<Form>`, `<Field>`, `<Check>`; `<PageHead>`, `<Facts>`, `<Badge>` |
| `live.ts` | `liveData()`: data read again when the filter it depends on changes; the old stays meanwhile, a late answer is dropped |
| `react.ts`, `preact.ts`, `vue.ts`, `svelte.ts`, `svelte/*`, `frameworks/*` | the table, the fields, the charts and the parts of a talk with a model as components of React, Preact, Vue and Svelte, over one shared core: [FRAMEWORKS.md](FRAMEWORKS.md) |
| `examples/extensions` | a list page that is in use elsewhere (nichedawn's `/items`), made again with dicranum: tabs with addresses, a server of another shape, rows picked across lists. `bun run dev examples/extensions` |
| `examples/gallery` | every component in every state; the look, light and dark, density and a few variables change while you look, and can be copied as a theme. `bun run dev examples/gallery` |
| `examples/sets/game` | the menus of a game, eight whole pages to copy, for a keyboard, a gamepad and a finger, in five languages |
| `examples/blocks` | whole pages to copy, one file each: a dashboard, a list, a detail, a form in steps, settings, a team, a plan, signing in and up, the frame of an app, a page for a phone. `bun run dev examples/blocks` |
| `examples/react-native` | a page and the React Native app round it, with `DicranumView.tsx` to copy |
| `examples/react` | a trial, not in the package: a dicranum table in a React page and a React calendar in a dicranum page, with the bridge between them. `bun run dev examples/react/in-react`, `bun run dev examples/react/in-dicranum` |
| `examples/frameworks` | the same page in React, Preact, Vue and Svelte, with `dicranum/react` and the other three. `bun examples/frameworks/build.ts` |
| `charts/*.ts`, `headless/chart.ts` | the same with no looks: `plot()` works out axes, lines and bars from numbers with no DOM, `createChart()` is the pointer and the keys |
| `words.ts` | the words these parts say, in one object to translate |
| `ui/tips.ts` | `bindTips()`: tooltips for any element with `data-v` and `data-l`, on hover and on focus |
| `ui/toast.ts` | `toast("Copied")` |
| `ui/theme.ts` | `themeButton()`: light/dark, saved, else follows the system; `THEME_BOOT` for `<head>` so the first paint is right, or `ui/theme-boot.js`, the same as a file, where inline scripts are not allowed |
| `shapes/*.css`, `themes/*.css` | how all of the above look: one shape per component, all of it variables, and the themes that give them values ([THEMES.md](THEMES.md)). They are kept in [rotalacss](https://github.com/daiyanze/rotalacss) and come inside the package |

## A page

```ts
import { createLoader, html, startRouter } from "dicranum";

const app = document.getElementById("app")!;
const data = createLoader();

const router = startRouter({
  outlet: app,                                   // where pages are drawn; also the element that scrolls
  // scroller: box,                              // the element that scrolls, when the outlet sits in it with a footer
  routes: [
    ["/", async () => { app.innerHTML = String(html`<h1>Home</h1>`); }],
    ["/item/:id", async ({ params, query }) => {
      const it = await data.load<Item>(`/data/items/${params.id}.json`);
      app.innerHTML = String(html`<h1>${it.name}</h1><p>${query.get("tab") ?? "overview"}</p>`);
    }],
  ],
  notFound: () => { app.textContent = "Not found"; },
  serverPaths: /^\/(api|data)(\/|$)/,           // the server answers these; files (.ext) always go to the server
  base: "/app",                                 // optional: the app lives under this folder; pages still write "/terms"
  prefetch: (url) => url.pathname.startsWith("/item/") ? [`/data/items/${url.pathname.slice(6)}.json`] : [],
  load: data.load,
});
// router.go("/item/42") from code; plain <a href="/item/42"> links just work.
```

## Parts of a page that change in place

```ts
["/items", async () => {
  const items = await data.load<Item[]>("/data/items.json");
  const q = signal("");
  const shown = computed(() => items.filter((it) => it.name.includes(q.value)));
  app.innerHTML = `<form><input type="search" name="q"></form><p id="n"></p><table><tbody id="rows"></tbody></table>`;
  syncQuery(app.querySelector("form")!, (v) => (q.value = String(v.q ?? "")));   // the filter lives in ?q=
  mount(app.querySelector("#n")!, () => html`${shown.value.length} of ${items.length}`);
  mount(app.querySelector("#rows")!, () => shown.value.map((it) => html`<tr><td>${it.name}</td></tr>`));
}],
```

A form with checks:

```ts
handleSubmit(form, async (values) => { await save(values); router.go("/items"); },
  { name: (v) => (taken.has(String(v)) ? "That name is taken" : null) });   // plus required, min, pattern... in the HTML
```

Third-party components (Web Components, drag and drop, rich text): see [COMPONENTS.md](COMPONENTS.md).

## Components in JSX

Write a part of a page as JSX instead of a string: the editor colours and formats it, the type check knows every
attribute, and events go on the element itself.

```tsx
const Head = ({ col }: { col: Col }) => (
  <th class={{ sort: true, n: col.num }} aria-sort={() => (order.value === col.key ? "descending" : "none")}
      onClick={() => resort(col)}>
    {col.label}
  </th>
);
host.replaceChildren(
  <table>
    <thead><tr>{cols.map((c) => <Head col={c} />)}</tr></thead>
    <tbody>{() => rows.value.map((r) => <Row row={r} />)}</tbody>
  </table>,
);
```

A browser cannot run JSX. The bundler or TypeScript compiles each tag to a call, and the call makes the element:

```js
// <button class="add" onClick={add}>{() => n.value} added</button>  becomes
import { jsxs } from "dicranum/jsx-runtime";
jsxs("button", { class: "add", onClick: add, children: [() => n.value, " added"] });   // a real <button>
```

React's JSX compiles to the same shape, but its `jsx()` returns an object that describes the element, for react-dom to
compare and draw. Each tag is made once. A component is a plain function called once. Where something changes, give a function
or a signal (`{() => rows.value...}`, `hidden={() => n.value > 0}`): only that attribute or that child is drawn
again when the signal changes, so a field being typed in keeps its focus. Set up once in tsconfig.json:
`"jsx": "react-jsx"` and `"jsxImportSource": "dicranum"`; Vite and Bun read the same settings. `` html`` `` stays for small strings and SVG charts;
both mix (`<Html html={cell} />`, `toHtml(<Chip />)` for a string).

Two things differ from React. Text next to text is one text node (`{n} users on {day}` is the single text
"3 users on 2026-12-21", as it would be in HTML), so code that reads a page by its text nodes, such as a phrase
table for another language, sees whole phrases. And a `<table>` built in JSX gets no `<tbody>` it was not given:
write it, as the HTML parser would have added it. A `<select value>` is set after its options are in, so it
picks among them.

## Next to React, Preact and Vue

The same two pages written with each and by hand, 2026-12-27: React 19.3.1, Preact 11.3.0, Vue 3.5.48, headless Chrome 159, a 4-core cloud machine.
Times are over those of the page by hand, until styles and layout are done, and in brackets the scripts alone. Memory is what 10,000 rows hold.

| | by hand | dicranum | React | Preact | Vue |
| --- | ---: | ---: | ---: | ---: | ---: |
| a keyed table: make, change, pick, swap, remove rows | 1.00 (1.00) | 1.24 (2.10) | 2.49 (8.04) | 1.58 (4.47) | 1.59 (3.92) |
| a page of orders: search, sort, pages, ticks, prices | 1.00 (1.00) | 1.08 (1.42) | 1.39 (2.66) | 1.22 (1.98) | 1.13 (1.52) |
| memory | 1.9 MB | 9.1 MB | 19.9 MB | 17.7 MB | 18.5 MB |
| bundle of the table, gzipped | 1.0 KB | 5.6 KB | 70.0 KB | 6.4 KB | 23.7 KB |

dicranum is not ahead at every step: Vue makes 10,000 rows, turns pages and sorts a few percent faster. Every step, how it is measured and what is not:
[bench/README.md](bench/README.md#next-to-react-preact-and-vue).

**Agents writing it.** Eight tasks (undo, a list whose rows keep focus, a search box, a table, a two-step form, timers, a comment
tree, a dialog with a shared theme), each written once without running anything, then tested in Chrome; two models, twice each. Right the first
time: dicranum 31 of 32 with [AGENTS.md](AGENTS.md) to read, Preact 32 of 32 without. The one miss was a forgotten test id. So the tasks were too easy to
say who is better; they do say that not knowing dicranum from training costs an agent little. dicranum's files were about 11% shorter.

Not here, and in Preact or its companions: a hot reload that keeps a component's state, streaming that shows a fallback and fills it later (ours
sends in order), a browser extension for debugging, and years of use by many people.

## Pages by file

The simplest way to lay out an app: one file per address under `pages/`, and no route written by hand.

```
pages/index.ts          /
pages/terms.ts          /terms
pages/day/[day].ts      /day/:day         (params.day)
pages/docs/index.ts     /docs
pages/[...rest].ts      everything else, slashes included
pages/_parts.ts         not a page (a name starting with _): code the pages there share
```

```ts
// pages/day/[day].ts
import { notFound, type PageCtx, type ReadsCtx } from "dicranum";
export const reads = ({ params }: ReadsCtx) => [`/data/runs/${params.day}.json`]; // fetched on hover
export const loading = () => <div class="skel"></div>;                           // when it is slow (JSX or a string)
export default async function dayPage({ params }: PageCtx) {
  if (!/^\d{4}-\d\d-\d\d$/.test(params.day)) notFound();
  ...
}
```

`bun node_modules/dicranum/src/fsroutes.ts pages routes.gen.ts` writes the routes (call `writeRoutes()` in the build so it is never
stale), and the app starts with `startRouter({ outlet, routes, notFound, load })`. Fixed names win over `[param]`,
and `[param]` over `[...rest]`, whatever the files sort to. A good layout around it: `pages/` (addresses),
`components/` (parts drawn on pages), `lib/` (no drawing), `shell/` (around the pages).

## A larger app

Split it into features, one file each, and load each page's code only when it is used:

```ts
// features/settings.ts
export const settings = defineFeature({
  name: "Settings",
  routes: [
    ["/settings", lazy(() => import("./settings-page"), "settingsPage")],
    // a page that waits on the server shows its shape meanwhile, and fails on its own
    ["/settings/billing", { page: lazy(() => import("./billing"), "billingPage"), loading: () => skeleton, error: (e) => showError(e) }],
  ],
  prefetch: (u) => (u.pathname === "/settings" ? ["/data/settings.json"] : undefined),
  palette: (q) => (q ? [] : [{ group: "Settings", label: "Open settings", run: () => router.go("/settings") }]),
  go: { s: () => router.go("/settings") },
});

// app.ts
const app = combine([home, settings, reports]);
const router = startRouter({ outlet, routes: app.routes, prefetch: app.prefetch, load: data.load });
```

Build with code splitting on (Bun: `splitting: true`), so each lazy page becomes its own file. A page whose
file can no longer be downloaded (a deploy happened while the tab was open) fails with `ChunkError`, inside
that page only; its message says to reload.

## Rules that keep it fast

1. **Write the data before the page needs it.** A build step turns the database into small JSON files per page;
   the host caches them. The browser never waits on a query.
2. **One function per page.** It awaits its files, then writes the outlet once. Nothing is cleared first, so the
   old page stays on screen and there is no flash.
3. **State goes in the address.** Filters and tabs live in `?query`; update them with `setQuery()` (url.ts)
   so a reload or a shared link shows the same thing.
4. **The host answers every unknown path with `index.html`.** On Cloudflare:
   `"assets": { "not_found_handling": "single-page-application" }` (see `examples/starter/wrangler.example.jsonc`).

## Starting a new project

```sh
bun add dicranum                          # or: npm install dicranum
```

In tsconfig.json, `"jsx": "react-jsx"` and `"jsxImportSource": "dicranum"`. In the app's script:

```tsx
import "dicranum/shapes/all.css";
import "dicranum/themes/soft.css";
import { Button, signal } from "dicranum";

const n = signal(0);
document.getElementById("app")!.replaceChildren(<Button onClick={() => n.value++}>{() => `Pressed ${n.value} times`}</Button>);
```

and `data-ui="soft"` on `<html>`. Outside Vite, TypeScript also wants `declare module "*.css";` in one `.d.ts` file of the app.

The package is JavaScript with its types beside it, compiled from `src/`: no app has to compile or type check dicranum's own code, whatever its settings, and Node
imports it as it is, `dicranum/server` too.

Or from a copy of this repository:

```sh
bun run dev                            # the starter, from this repository: http://localhost:3000
cp -r examples/starter ../new-app      # then: bun add dicranum, and import from "dicranum"
```

`examples/starter/` is a whole small app: a filter kept in the address bar and drawn from signals, a form with checks,
JSON data, nav highlighting, palette, `g` keys, j/k rows, select menus, toast, tooltips and the theme switch,
in about 100 lines.

## Documentation and releases

`bun run site --serve` builds the documentation and shows it at http://localhost:4000: every component live with its code, props and variables, and for
each version what changed since the one before. `bun run site` only writes it to `dist/site`, plain files for any web host. Props, types, variables and sizes are read from the source,
so a page cannot fall behind it; the texts of the pages are in `site/parts.ts`, the examples with settings in `site/play.tsx`, the design in `site/DESIGN.md`.

The page of a version (`#/changes/next` for what is not released) sets both versions of each component side by side and marks the exports that code already written may need checked for, and
those CHANGES.md does not name. To count from another commit: `bun run site --since <commit>`.

The workflow `publish` puts the package on npm. A push to `develop` publishes a preview, `bun add dicranum@preview`. A push to `main` publishes the version in package.json, when npm does not have it yet, and gives it a tag and a GitHub release with its part of CHANGES.md:
the tag last, as a tag can be moved and a version on npm cannot be used twice. For a release, put the version and the day in place of "未发布" in CHANGES.md, set the version in package.json, and merge `develop` into `main`.
`bun run package` writes the package to `dist/npm`, to look at it.

The workflow `pages` puts the site of `main` on [dicranum.com](https://dicranum.com) and on GitHub Pages, when main moves and when a version is tagged, and the site of `develop` on [staging.dicranum.com](https://staging.dicranum.com). Cloudflare takes it as `wrangler.jsonc` says, with the secrets `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN` of the repository;
GitHub Pages once it is on (Settings, Pages, Source: GitHub Actions). Such a site is open to everyone, even that of a private repository.

## Tests

`bun run check` runs all of what CI runs. `bun test` runs the pure parts (routes, link rules, loader, html escaping, palette ranking, signals, query values) and, in happy-dom, the router (pages left early, listeners and effects going with their page, `#part` links), JSX, the select menus, the keyboard shortcuts and the `dicranum:` messages.

`bun run test:chrome` runs the tests of `test/dom` again in a real Chrome (`CHROME=path` to name one), with those only a browser can pass: typing, input methods, focus and carets while rows move. Among them are random lists, random graphs of signals and random trees written by the server and taken over, each compared with a fresh drawing.
`bun run test:package` tries the package as an app gets it: written, packed and installed into an app each for React, Preact, Vue and Svelte with the settings of Vite's templates
(`test/install`), type checked, built and opened in Chrome.
`bun run test:package --latest` does it with the newest versions on npm of the frameworks, Vite and their plugins. The workflow `latest` runs that every Monday, and when it fails
it opens an issue with what is newer and what broke; when it passes again it closes the issue.
`bun run test:firefox` and `bun run test:safari` (on a Mac) run the same ones there, all but the two that need an input method; the workflow `browsers` does both, and a release waits for it.

`bench/agents` measures AGENTS.md: `tasks.ts` writes six tasks (a list with filters and a page for one row, each with something more), a coding agent does them
having read AGENTS.md and the pages of agents/ it needs, and tried nothing, and `judge.ts` type checks, builds and uses the results in Chrome. After a change to AGENTS.md or to the way a component is
used, do it again. On 2026-12-25, two agents (Claude Opus 5.6) a task: 8 of 12 right, then, with what they had to guess written down, 12 of 12. On 2026-12-27, with AGENTS.md split into pages and five
more tasks for other parts (`parts.ts`: a form with all kinds of fields, a sign-in in steps, an app for a phone, a tree of files, a thing in a shop), two agents each and one each for invoices and products: 9 of 12 right. Then, with what they had to guess written down, the two tasks with misses again by new agents: 4 of 4. Of the three misses two had imported a `go` that did not exist
and does now, and one had drawn a tree anew.

A listener a page puts on `document` or `window` goes through `listen(target, type, fn)` (ui/dom.ts): it is taken off when the page is left.
`bun run typecheck` checks the framework, its tests and the examples.
