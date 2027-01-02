# Themes

Three layers, each in its own files:

- **Behaviour** (`src/headless/`): keys, focus, ARIA. No looks.
- **Shape** (`shapes/`): one CSS file per component. Every colour and size in it is a variable.
- **Theme** (`themes/`): values for the variables, nothing else.

Shapes and themes are those of [rotalacss](https://github.com/daiyanze/rotalacss), a design system in plain CSS that also works without dicranum. They come inside this package: there is
nothing more to install.

```html
<link rel="stylesheet" href="dicranum/shapes/all.css">     <!-- or data.css: the table, the filters and the charts; ai.css: a talk with a model; or base.css and the ones the page uses. game.css, the menus of a game, is in none of these: load it beside them -->
<link rel="stylesheet" href="dicranum/themes/soft.css">    <!-- the look when no theme is named; every page loads it -->
<link rel="stylesheet" href="dicranum/themes/quiet.css">   <!-- the others: only the ones the page uses -->
<html data-ui="quiet" data-theme="dark" data-density="compact">
```

All three attributes go on `<html>` or on any element, which then differs from the page around it (give it `class="ui-page"` too, for the
background and the text). Without `data-theme` the system's light or dark is followed. `bun run dev examples/themes` shows them side by side;
`bun run dev examples/gallery` shows every component, changes the variables while you look and copies them as a theme.

## A new theme

One rule that sets variables. Colours are `light-dark(light, dark)`, so there is no second block for dark:

```css
[data-ui=moss] {
  --ui-bg: light-dark(#f4f6ee, #12160d);
  --ui-fg: light-dark(#1d2612, #e9efdc);
  --ui-field: light-dark(#e3e9d3, #283020);
  --ui-r-md: 16px;
}
```

- What a theme leaves out of the first table comes from the theme around it: on `<html>`, that is soft. What it leaves out of the second table
  is not inherited: a theme that sets no `--btn-r` has buttons with `--ui-r-md`, though soft's are round. A theme that comes with dicranum sets every variable in the
  first table.
- `dicranum/themes/blank.css` has thin lines, text and nothing else: load it, write `data-ui="blank"`, and begin from there.
- To change one component only, set its own variable (second table) in the theme, on a part of the page, or on one element:
  `<div class="sel" style="--sel-w:100%">`.
- Write `0px`, not `0`: shapes add to these values, and `calc()` refuses a bare 0.
- Movement is `--ui-spring`, `--ui-open` and a component's own (`--btn-press`, `--tabs-pill`). Who asked the system for less motion sees none of it.
- No selectors in a theme but its name. If a look needs one, the shape is missing a variable: add it there, with the global one as its default.
- A component's variable gets its default where it is used, `var(--sel-r, var(--ui-r-md))`, never in `:root`: set there, it would hold the page's
  value and a theme on a part of the page could not change it.

light-dark() needs Chrome 123, Firefox 120 or Safari 17.5, all out by May 2024.

## Beside Tailwind CSS

Both can be on one page, and neither needs a setting. Load them in any order:

```css
@import "tailwindcss";
@import "dicranum/shapes/all.css";
@import "dicranum/themes/soft.css";
```

- Tailwind's reset (preflight) takes the margins, borders and list marks of every element. dicranum's parts say theirs themselves, so none of them moves; `test/chrome/reset.tsx` compares the whole gallery with and without it. Your own `<h1>`, `<p>` and
  `<ul>` outside `<Prose>` do lose theirs: that is Tailwind's way.
- Tailwind 4 writes its CSS in layers and dicranum does not, so where both say something about one element, dicranum's counts. Put utilities on your own elements, and change a part of dicranum by its variables.
- To let utilities win on dicranum's elements too, give dicranum a layer of its own, before them:

```css
@layer theme, base, dicranum, components, utilities;
@import "tailwindcss";
@import "dicranum/shapes/all.css" layer(dicranum);
@import "dicranum/themes/soft.css" layer(dicranum);
```

- dicranum follows the system's light or dark, and it says `color-scheme: light dark` for the page. If your own part of the page has no dark look, write `<html data-theme="light">`. If it has, let Tailwind's `dark:` follow the same attribute:
  `@custom-variant dark (&:where([data-theme="dark"], [data-theme="dark"] *));`, and always set `data-theme` then.
- The names do not meet: no variable and no class of dicranum is one of Tailwind's. Plugins and kits are another matter: daisyUI has `.btn`, `.card` and `.badge` as dicranum does, and Tailwind's typography plugin has `.prose`.
- Tailwind 3 has no layers in what it writes. The same holds there, in either order.

Beside shadcn/ui, Ant Design or Element Plus, with their colours: [KITS.md](KITS.md).

## For everything

| Variable | What it is |
| --- | --- |
| `--ui-bg` | the page |
| `--ui-surface` | a card, a side panel |
| `--ui-raised` | what lies over the page: menus, dialogs |
| `--ui-veil` | what dims the page behind a dialog |
| `--ui-field` `--ui-field-hover` | a control, and one under the pointer or open |
| `--ui-fg` `--ui-muted` | text, secondary text |
| `--ui-line` | the colour of thin lines |
| `--ui-edge` | the border round a control or a box, as a whole: `2px solid black` |
| `--ui-rule` | the line between rows, as a whole: `1px solid var(--ui-line)` |
| `--ui-stroke` | how thick arrows and ticks are drawn |
| `--ui-accent` `--ui-on-accent` | the main button, and the text on it |
| `--ui-focus` `--ui-ring` | the ring round what has the focus: its colour, how thick it is |
| `--ui-hover` `--ui-selected` | a row under the pointer or the keys, a row that is picked |
| `--ui-good` `--ui-good-bg` | text that says it went well, and what it stands on |
| `--ui-warn` `--ui-warn-bg` | the same for a warning |
| `--ui-bad` `--ui-bad-bg` | the same for an error |
| `--ui-chart-1` `--ui-chart-2` `--ui-chart-3` `--ui-chart-4` `--ui-chart-5` `--ui-chart-6` | the series of a chart, in this order; any two of the first four, and any two side by side, can be told apart by a colour-blind reader |
| `--ui-grid` | the lines behind a chart |
| `--ui-font` `--ui-mono` | typefaces |
| `--ui-text-sm` `--ui-text-md` `--ui-text-lg` `--ui-text-xl` | sizes; md is the page's text |
| `--ui-leading` `--ui-weight` `--ui-strong` | line height, weight of text, weight of what stands out |
| `--ui-space-1` `--ui-space-2` `--ui-space-3` `--ui-space-4` `--ui-space-5` `--ui-space-6` | gaps and padding, small to large |
| `--ui-r-sm` `--ui-r-md` `--ui-r-lg` | corners: a row, a control, a box |
| `--ui-shadow-field` `--ui-shadow-over` | the shadow of a control, of what lies over the page |
| `--ui-fast` `--ui-slow` `--ui-ease` | how long movement takes, and its curve |
| `--ui-spring` | the curve of what is pressed, slides or opens; `linear(…)` can pass its end and come back |
| `--ui-open` | how long a list or a calendar takes to open; `0s`: it is there at once |
| `--ui-control-h` `--ui-row-h` `--ui-cell-x` | height of a control, of a row, padding at the sides of a table cell |

`--ui-density` multiplies the heights. `data-density` sets it, a theme does not.

`--safe-top`, `--safe-right`, `--safe-bottom`, `--safe-left` and `--safe-keyboard` are no theme's either: what the phone's notch, corners, foot and keyboard take of the page. They are
0 on most screens. What a page fixes to an edge of its own adds them: `bottom: calc(var(--ui-space-4) + var(--safe-bottom))`.

## For one component

| Component | Variables | Class |
| --- | --- | --- |
| select (createSelect) | `--sel-arrow` `--sel-bg` `--sel-bg-on` `--sel-border` `--sel-h` `--sel-label-case` `--sel-label-gap` `--sel-label-track` `--sel-label-weight` `--sel-list-bg` `--sel-list-h` `--sel-list-pad` `--sel-list-r` `--sel-list-shadow` `--sel-open-from` `--sel-pad` `--sel-press` `--sel-r` `--sel-row-chosen` `--sel-row-chosen-weight` `--sel-row-h` `--sel-row-line` `--sel-row-on` `--sel-row-on-fg` `--sel-row-pad` `--sel-row-r` `--sel-shadow` `--sel-shadow-on` `--sel-tick-push` `--sel-tick-side` `--sel-w` | .sel |
| a `<select>` as a menu (startSelectMenus) | `--menu-bg` `--menu-bg-on` `--menu-h` `--menu-list-r` `--menu-pad` `--menu-r` | made by it |
| command palette | `--pal-bg` `--pal-blur` `--pal-r` | made by it |
| a menu from a button, a small box | `--mnu-pad` `--mnu-r` `--mnu-row-r` `--pop-bg` `--pop-pad` `--pop-r` `--pop-w` | .mnu, .pop (`<Menu>`, `<Popup>`) |
| tooltip | `--tip-bg` `--tip-fg` `--tip-r` | made by it |
| toast | `--toast-bg` `--toast-fg` `--toast-r` | made by it |
| the busy line | `--busy-color` | .busy, set by the router |
| data table | `--tbl-bg` `--tbl-border` `--tbl-btn-pad` `--tbl-btn-r` `--tbl-cell-x` `--tbl-field-bg` `--tbl-field-border` `--tbl-first-weight` `--tbl-head-bg` `--tbl-head-case` `--tbl-head-fg` `--tbl-head-on` `--tbl-head-weight` `--tbl-in` `--tbl-max-h` `--tbl-r` `--tbl-row-h` `--tbl-row-on` `--tbl-row-picked` `--tbl-rule` `--tbl-shadow` | .tbl (`<DataTable>`) |
| a field with its label | `--fld-bg` `--fld-bg-on` `--fld-border` `--fld-h` `--fld-pad` `--fld-r` `--fld-shadow` `--fld-text` `--fld-w` | .fld (components/filters.tsx) |
| the list of a multi-select, an autocomplete | `--cmb-bg` `--cmb-h` `--cmb-pad` `--cmb-r` `--cmb-row-on` `--cmb-w` | .cmb |
| the calendar of a date range | `--date-bg` `--date-day` `--date-r` | .date |
| the filters that are on | `--chip-bg` `--chip-border` `--chip-r` | .chips (`<Chips>`, `<FilterChips>`) |
| charts, sparkline | `--cht-axis` `--cht-band` `--cht-bar-r` `--cht-bg` `--cht-font` `--cht-line` `--cht-tip-bg` `--cht-wash` `--cht-wash-stacked` `--spark-h` `--spark-line` `--spark-w` | .cht (`<LineChart>` and the others), .spark |
| button | `--btn-bg` `--btn-bg-on` `--btn-border` `--btn-fg` `--btn-fg-on` `--btn-font` `--btn-h` `--btn-lift` `--btn-main-bg` `--btn-main-bg-on` `--btn-main-fg` `--btn-main-fg-on` `--btn-pad` `--btn-press` `--btn-r` `--btn-shadow` `--btn-small-border` `--btn-small-h` `--btn-small-pad` `--btn-small-text` `--btn-text` `--btn-weight` `--btn-wrap` | .btn (`<Button>`) |
| tabs | `--tabs-bg` `--tabs-bg-on` `--tabs-edge` `--tabs-edge-on` `--tabs-fg-on` `--tabs-font` `--tabs-gap` `--tabs-group-fg` `--tabs-group-gap` `--tabs-group-h` `--tabs-group-pad` `--tabs-group-text` `--tabs-h` `--tabs-hover` `--tabs-item-pad` `--tabs-line` `--tabs-line-w` `--tabs-pad` `--tabs-pill` `--tabs-pill-shadow` `--tabs-r` `--tabs-rule` `--tabs-slide` `--tabs-text` `--tabs-w` `--tabs-weight` `--tabs-weight-on` `--tabs-wrap` | .tabs (`<Tabs>`, `<LinkTabs>`) |
| dialog | `--dlg-bg` `--dlg-font` `--dlg-gap` `--dlg-grow` `--dlg-max-h` `--dlg-pad` `--dlg-r` `--dlg-rule` `--dlg-side-r` `--dlg-side-w` `--dlg-w` | .dlg (`<Dialog>`) |
| cards, a number, what waits | `--card-bg` `--card-border` `--card-font` `--card-min` `--card-pad` `--card-r` `--card-shadow` `--skel-bg` `--stat-line-h` `--stat-size` | .card, .stat, .skel (components/card.tsx) |
| the frame of an app | `--shell-bg` `--shell-border` `--shell-on` `--shell-on-fg` `--shell-pad` `--shell-r` `--shell-w` | .shell (`<Shell>`) |
| a form, a checkbox, a switch | `--check-bg` `--check-knob` `--check-r` `--form-gap` `--form-w` | .form, .check (`<Form>`, `<Check>`) |
| a few to choose from, side by side in one box | `--segm-bg` `--segm-h` `--segm-on` `--segm-on-fg` `--segm-pad` `--segm-r` `--segm-shadow` | .segm (`<Segmented>`) |
| a message, how far it is, nothing yet | `--alert-bg` `--alert-border` `--alert-r` `--empty-border` `--prog-bg` `--prog-fg` `--prog-h` `--prog-r` `--prog-ring` `--spin-size` | .alert, .prog, .spin, .empty (components/notice.tsx) |
| parts that open | `--fold-bg` `--fold-border` `--fold-pad` `--fold-r` | .fold (`<Accordion>`) |
| the numbers of pages | `--pages-on` `--pages-on-fg` `--pages-r` `--stages-size` | .pages, .stages (`<Pagination>`, `<Steps>`) |
| a slider, stars, a code, files | `--code-cell` `--file-border` `--file-r` `--slide-bg` `--slide-fg` `--slide-h` `--slide-knob` `--slide-size` `--star-off` `--star-on` `--star-size` | .slide, .stars, .code, .file (components/entry.tsx) |
| a row of menus, of tools | `--mbar-r` `--tools-bg` `--tools-border` `--tools-pad` `--tools-r` | .mbar, .tools (`<Menubar>`, `<Toolbar>`) |
| a sheet, a wheel | `--sheet-act-h` `--sheet-grab` `--wheel-band` `--wheel-h` `--wheel-r` | .sheet-grab, .sheet-acts (`<Sheet>`, `choose`), .wheel (`<Wheel>`) |
| the bars of a phone | `--fab-r` `--fab-size` `--navbar-bg` `--navbar-border` `--screen-h` `--tabbar-bg` `--tabbar-border` `--tabbar-on` `--tabbar-on-bg` `--tabbar-r` | .screen, .navbar, .tabbar, .fab (components/appbar.tsx) |
| for a finger | `--pad-bg` `--pad-border` `--pad-h` `--pad-r` `--press` `--swipe-w` | .pull, .more, .swipe, .pad, [data-press] (components/touch.tsx) |
| a row to push through | `--slides-dot` `--slides-dot-on` `--slides-gap` | .slides, .viewer (components/slides.tsx) |
| a tree | `--tree-h` `--tree-in` `--tree-on` `--tree-r` | .tree (`<Tree>`) |
| an order, two parts with a line | `--sort-gap` `--sort-lift` `--sort-r` `--split-line` | .sort (`<SortList>`), .split (`<Split>`) |
| one after another, a code | `--qr-r` `--time-dot` `--time-line` | .time (`<Timeline>`), .qr (`<QrCode>`) |
| a pie | `--pie-gap` | .pie (`<PieChart>`) |
| dots, squares by strength, a gauge | `--gauge-bg` `--gauge-fg` `--heat-r` `--sct-dot` `--sct-wash` | .sct-dots (`<ScatterChart>`), .heat-cell (`<Heatmap>`), .gauge (`<Gauge>`) |
| a tree in a field, a list for each level | `--branch-col` `--branch-h` `--branch-on` | .branch (`<TreeSelect>`, `<Cascader>`) |
| a talk with a model | `--chat-pad` `--chat-w` `--msg-bg` `--msg-r` `--send-bg` `--send-border` `--send-r` `--step-bg` `--step-r` | .chat, .msg, .hints, .send, .chat-text, .step, .approve (components/chat.tsx, composer.tsx, answer.tsx, work.tsx) |
| two lists side by side | `--transfer-bg` `--transfer-h` `--transfer-on` `--transfer-r` | .transfer (`<Transfer>`) |
| columns to draw wider, rows in groups, the bar of the picked rows | `--picked-bg` `--picked-border` `--picked-r` `--picked-shadow` `--tbl-grip` `--tbl-group-bg` | .tbl-grip, .tbl-group, .tbl-whole, .picked-bar (components/extras.tsx) |
| a value changed where it stands | `--edit-bg` `--edit-line` `--edit-r` | .edit (`<EditCell>`) |
| code | `--codebox-bg` `--codebox-h` `--codebox-key` `--codebox-name` `--codebox-note` `--codebox-num` `--codebox-r` `--codebox-str` | .codebox (`<CodeBlock>`, and the code in `<Markdown>`) |
| hours and minutes, months and quarters | `--clock-w` `--period-h` `--period-w` | .clock (`<DateTimeField>`), .periods (`<PeriodField>`) |
| tags, colours | `--swatch-r` | .tags (`<TagsField>`), .swatches (`<ColorField>`) |
| writing, a box that scrolls | `--prose-font` `--prose-gap` `--prose-w` `--scroll-fade` | .prose, .scroll-box (components/text.tsx) |
| a face, a list | `--face-bg` `--face-fg` `--face-r` `--face-size` `--items-bg` `--items-border` `--items-pad` `--items-r` | .face, .items (components/item.tsx) |
| a page's title, facts, a state in a word | `--badge-bg` `--badge-border` `--badge-fg` `--badge-pad` `--badge-r` `--facts-min` `--head-font` `--head-gap` `--head-size` `--row-gap` `--stack-gap` | .stack, .row, .head, .facts, .badge (components/page.tsx) |
| the menus of a game, `shapes/game.css` (not in all.css) | `--gm-art` `--gm-cap` `--gm-cap-ink` `--gm-cell` `--gm-edge` `--gm-focus` `--gm-font` `--gm-gap` `--gm-go` `--gm-go-cap` `--gm-go-cap-ink` `--gm-go-ink` `--gm-ground` `--gm-ink` `--gm-key` `--gm-mark` `--gm-name` `--gm-on` `--gm-on-ink` `--gm-pad` `--gm-plate` `--gm-r` `--gm-r-in` `--gm-rest` `--gm-rest-ink` `--gm-text` `--gm-title` `--gm-veil` | .gm (`<GameScreen>` and the others of dicranum/game) |
