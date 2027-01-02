/**
 * What each part adds to a page in production (its messages are numbers there: short.ts): bundled alone (a framework that dicranum has a layer for stays out), minified, gzipped. bun run size compares with size.json and prints the
 * change; --write keeps the new numbers (commit them: the pull request then shows the change); --check fails when size.json is out of
 * date or a part is over its limit below, which CI runs. The numbers belong to one version of Bun (package.json, packageManager): another minifies differently.
 */
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { sveltePlugin } from "../examples/frameworks/svelte/plugin";
import { shortPlugin, takeover } from "./short";

const src = join(import.meta.dir, "../src"),
  kept = join(import.meta.dir, "../size.json");
/** name: the exports a page would import, by file */
const PARTS: Record<string, Record<string, string[]>> = {
  "signals, JSX, <For>, <Catch>": {
    reactive: ["signal", "computed", "effect"],
    "jsx-runtime": ["jsx", "Catch"],
    list: ["For"],
  },
  "router, loader": { router: ["startRouter"], data: ["createLoader"] },
  liveData: { live: ["liveData"] },
  hydrate: { hydrate: ["hydrate"] },
  forms: { forms: ["handleSubmit", "syncQuery"] },
  createSelect: { "headless/select": ["createSelect"] },
  "createSelect, from index": { index: ["createSelect"] },
  "createTable, localSource": { "headless/table": ["createTable"], "data/view": ["localSource"] },
  "<DataTable>, remoteSource": {
    "headless/table": ["createTable"],
    "data/view": ["remoteSource"],
    "components/table": ["DataTable"],
  },
  "<DataTable>, remoteSource, dicranum/filters": {
    "headless/table": ["createTable"],
    "data/view": ["remoteSource"],
    "components/table": ["DataTable"],
    filters: [],
  },
  virtualRows: { "headless/virtual": ["virtualRows"] },
  "MultiSelect, NumberRange, TextFilter": {
    "components/filters": ["MultiSelect", "NumberRange", "TextFilter"],
  },
  DateRange: { "components/filters": ["DateRange"] },
  Autocomplete: { "components/filters": ["Autocomplete"] },
  "LineChart, AreaChart, BarChart": { "components/charts": ["LineChart", "AreaChart", "BarChart"] },
  Button: { "components/button": ["Button"] },
  Tabs: { "components/tabs": ["Tabs"] },
  Tip: { "components/tip": ["Tip"] },
  "Dialog, ask": { "components/dialog": ["Dialog", "ask"] },
  "Card, StatCard, Skeleton": { "components/card": ["Card", "StatCard", "Skeleton"] },
  Skeleton: { "components/card": ["Skeleton"] },
  "the menus of a game": {
    game: [
      "createGameMenu",
      "GameScreen",
      "GameAsk",
      "GameTabs",
      "GameBar",
      "BarButton",
      "GameList",
      "GameItem",
      "PickGrid",
      "PickCards",
      "PickPreview",
      "OptionRow",
      "NumberRow",
      "SwitchRow",
      "KeyHint",
      "KeyRow",
      "RoomList",
      "RoomPeople",
      "CodePad",
    ],
  },
  "a pause: GameScreen, GameList, GameItem, createGameMenu": {
    game: ["createGameMenu", "GameScreen", "GameList", "GameItem"],
  },
  "Form, Field, Check": { "components/form": ["Form", "Field", "Check"] },
  "PageHead, Facts, Badge": { "components/page": ["PageHead", "Facts", "Badge"] },
  Shell: { "components/shell": ["Shell"] },
  Sparkline: { "components/charts": ["Sparkline"] },
  "RadioGroup, Segmented": { "components/choice": ["RadioGroup", "Segmented"] },
  "NumberField, PasswordField, SearchField": {
    "components/input": ["NumberField", "PasswordField", "SearchField"],
  },
  DateField: { "components/input": ["DateField"] },
  Menu: { "components/menu": ["Menu"] },
  Popup: { "components/menu": ["Popup"] },
  "Alert, Progress, Spinner, Empty": {
    "components/notice": ["Alert", "Progress", "Spinner", "Empty"],
  },
  Accordion: { "components/fold": ["Accordion"] },
  "Breadcrumbs, Pagination": { "components/ways": ["Breadcrumbs", "Pagination"] },
  "List, Item, Avatar, Divider, Kbd": {
    "components/item": ["List", "Item", "Avatar", "Divider", "Kbd"],
  },
  toast: { "ui/toast": ["toast"] },
  "Slider, Rating": { "components/entry": ["Slider", "Rating"] },
  CodeField: { "components/entry": ["CodeField"] },
  FileField: { "components/entry": ["FileField"] },
  Menubar: { "components/bars": ["Menubar"] },
  Toolbar: { "components/bars": ["Toolbar"] },
  ContextMenu: { "components/over": ["ContextMenu"] },
  HoverCard: { "components/over": ["HoverCard"] },
  Steps: { "components/ways": ["Steps"] },
  "Prose, ScrollArea, Ratio, CopyButton": {
    "components/text": ["Prose", "ScrollArea", "Ratio", "CopyButton"],
  },
  "Screen, NavBar, TabBar, Fab": { "components/appbar": ["Screen", "NavBar", "TabBar", "Fab"] },
  "Sheet, choose": { "components/sheet": ["Sheet", "choose"] },
  Wheel: { "components/wheel": ["Wheel"] },
  Keypad: { "components/touch": ["Keypad"] },
  "PullRefresh, LoadMore, SwipeActions": {
    "components/touch": ["PullRefresh", "LoadMore", "SwipeActions"],
  },
  Carousel: { "components/slides": ["Carousel"] },
  "Carousel, viewImages": { "components/slides": ["Carousel", "viewImages"] },
  Tree: { "components/tree": ["Tree"] },
  SortList: { "components/sort": ["SortList"] },
  Split: { "components/sort": ["Split"] },
  "Timeline, QrCode": { "components/time": ["Timeline", "QrCode"] },
  PieChart: { "components/pie": ["PieChart"] },
  ScatterChart: { "components/scatter": ["ScatterChart"] },
  Heatmap: { "components/heat": ["Heatmap"] },
  Gauge: { "components/gauge": ["Gauge"] },
  EditCell: { "components/edit": ["EditCell"] },
  columnWidths: { "components/extras": ["columnWidths"] },
  csvButton: { "components/extras": ["csvButton"] },
  groupRows: { "components/extras": ["groupRows"] },
  PickedBar: { "components/extras": ["PickedBar"] },
  TreeSelect: { "components/branch": ["TreeSelect"] },
  Cascader: { "components/branch": ["Cascader"] },
  Transfer: { "components/transfer": ["Transfer"] },
  TagsField: { "components/tags": ["TagsField"] },
  ColorField: { "components/input": ["ColorField"] },
  "Chat, Message, Composer, Markdown": {
    "components/chat": ["Chat", "Message"],
    "components/composer": ["Composer"],
    "components/answer": ["Markdown"],
  },
  // each on its page in the documentation
  TableFilter: { "components/filters": ["TableFilter"] },
  TextFilter: { "components/filters": ["TextFilter"] },
  NumberRange: { "components/filters": ["NumberRange"] },
  MultiSelect: { "components/filters": ["MultiSelect"] },
  Chips: { "components/filters": ["Chips"] },
  LineChart: { "components/charts": ["LineChart"] },
  AreaChart: { "components/charts": ["AreaChart"] },
  BarChart: { "components/charts": ["BarChart"] },
  Card: { "components/card": ["Card"] },
  StatCard: { "components/card": ["StatCard"] },
  PageHead: { "components/page": ["PageHead"] },
  Facts: { "components/page": ["Facts"] },
  Badge: { "components/page": ["Badge"] },
  Dialog: { "components/dialog": ["Dialog"] },
  ask: { "components/dialog": ["ask"] },
  RadioGroup: { "components/choice": ["RadioGroup"] },
  Segmented: { "components/choice": ["Segmented"] },
  NumberField: { "components/input": ["NumberField"] },
  PasswordField: { "components/input": ["PasswordField"] },
  SearchField: { "components/input": ["SearchField"] },
  TextField: { "components/input": ["TextField"] },
  DateTimeField: { "components/when": ["DateTimeField"] },
  PeriodField: { "components/when": ["PeriodField"] },
  CodeBlock: { "components/code": ["CodeBlock"] },
  TimeField: { "components/input": ["TimeField"] },
  Alert: { "components/notice": ["Alert"] },
  Progress: { "components/notice": ["Progress"] },
  Spinner: { "components/notice": ["Spinner"] },
  Empty: { "components/notice": ["Empty"] },
  Breadcrumbs: { "components/ways": ["Breadcrumbs"] },
  Pagination: { "components/ways": ["Pagination"] },
  List: { "components/item": ["List", "Item"] },
  Avatar: { "components/item": ["Avatar"] },
  Divider: { "components/item": ["Divider"] },
  Kbd: { "components/item": ["Kbd"] },
  Slider: { "components/entry": ["Slider"] },
  Rating: { "components/entry": ["Rating"] },
  Prose: { "components/text": ["Prose"] },
  ScrollArea: { "components/text": ["ScrollArea"] },
  Ratio: { "components/text": ["Ratio"] },
  CopyButton: { "components/text": ["CopyButton"] },
  Screen: { "components/appbar": ["Screen"] },
  NavBar: { "components/appbar": ["NavBar"] },
  TabBar: { "components/appbar": ["TabBar"] },
  Fab: { "components/appbar": ["Fab"] },
  Sheet: { "components/sheet": ["Sheet"] },
  choose: { "components/sheet": ["choose"] },
  PullRefresh: { "components/touch": ["PullRefresh"] },
  LoadMore: { "components/touch": ["LoadMore"] },
  SwipeActions: { "components/touch": ["SwipeActions"] },
  viewImages: { "components/slides": ["viewImages"] },
  Timeline: { "components/time": ["Timeline"] },
  QrCode: { "components/time": ["QrCode"] },
  Chat: { "components/chat": ["Chat"] },
  Message: { "components/chat": ["Message"] },
  Suggestions: { "components/chat": ["Suggestions"] },
  Composer: { "components/composer": ["Composer"] },
  Markdown: { "components/answer": ["Markdown"] },
  Sources: { "components/answer": ["Sources"] },
  Thinking: { "components/work": ["Thinking"] },
  ToolCall: { "components/work": ["ToolCall"] },
  Approval: { "components/work": ["Approval"] },
  answerPage: { "data/view": ["answerPage"] },
  webview: { webview: ["startWebview", "tellApp", "onApp"] },
  palette: { "ui/palette": ["createPalette"] },
  "in React: DataTable": { react: ["DataTable"] },
  "in React: DataTable, dicranum/filters": { react: ["DataTable"], filters: [] },
  "in React: all of dicranum/react": { react: ["*"] },
  "in React: Chat, Message, Composer, Markdown": {
    react: ["Chat", "Message", "Composer", "Markdown"],
  },
  "in Preact: DataTable": { preact: ["DataTable"] },
  "in Vue: DataTable": { vue: ["DataTable"] },
  "in Svelte: DataTable": { svelte: ["DataTable"] },
  everything: { index: ["*"] },
};
const CSS = [
  "shapes/all.css",
  "shapes/data.css",
  "shapes/ai.css",
  "shapes/base.css",
  "shapes/button.css",
  "shapes/tabs.css",
  "shapes/dialog.css",
  "shapes/card.css",
  "shapes/shell.css",
  "shapes/page.css",
  "shapes/select.css",
  "shapes/table.css",
  "shapes/field.css",
  "shapes/combo.css",
  "shapes/date.css",
  "shapes/chart.css",
  "shapes/chips.css",
  "shapes/menu.css",
  "shapes/palette.css",
  "shapes/form.css",
  "shapes/tip.css",
  "shapes/choice.css",
  "shapes/input.css",
  "shapes/pop.css",
  "shapes/notice.css",
  "shapes/fold.css",
  "shapes/ways.css",
  "shapes/item.css",
  "shapes/toast.css",
  "shapes/entry.css",
  "shapes/bars.css",
  "shapes/text.css",
  "shapes/sheet.css",
  "shapes/wheel.css",
  "shapes/appbar.css",
  "shapes/touch.css",
  "shapes/slides.css",
  "shapes/tree.css",
  "shapes/sort.css",
  "shapes/time.css",
  "shapes/pie.css",
  "shapes/tags.css",
  "shapes/scatter.css",
  "shapes/heat.css",
  "shapes/gauge.css",
  "shapes/edit.css",
  "shapes/extras.css",
  "shapes/branch.css",
  "shapes/transfer.css",
  "shapes/chat.css",
  "shapes/code.css",
  "shapes/when.css",
  "shapes/game.css",
  "themes/soft.css",
  "themes/quiet.css",
  "themes/poster.css",
  "themes/blank.css",
];

/**
 * What a page with only a table may weigh, whatever else dicranum gets: most of what is new does not belong in it. A change to the table itself that is worth
 * more raises the number here, in the same pull request, and says why.
 *
 * Raised for rows under rows and names over several columns: 1.2 KB here, 1.8 KB in a framework. They are drawn, sorted and filtered where the other rows are.
 * Raised by 100 to 200 bytes in Preact and Vue for the places where columnWidths(), csvButton() and groupRows() are put in: they themselves are only in a page that names them. By 900 for all of dicranum/react, which has <PickedBar> too.
 * Raised for all of dicranum/react only: the nine parts of a talk with a model, 7.9 KB that a page with a table does not load.
 * Raised there again for <CodeBlock>, 2.9 KB: the code of an answer in colour.
 */
const LIMITS: Record<string, number> = {
  "<DataTable>, remoteSource": 13_500,
  "in React: DataTable": 17_300,
  "in React: DataTable, dicranum/filters": 23_000,
  "in React: all of dicranum/react": 41_200,
  "in Preact: DataTable": 17_500,
  "in Vue: DataTable": 18_100,
  "in Svelte: DataTable": 17_900,
  "shapes/data.css": 6_100,
};

const short = await shortPlugin();
const gz = (s: string | Uint8Array<ArrayBuffer>) =>
  Bun.gzipSync(typeof s === "string" ? Buffer.from(s) : s, { level: 9 }).length;
const tmp = await mkdtemp(join(tmpdir(), "size-")),
  now: Record<string, number> = {};
try {
  for (const [name, files] of Object.entries(PARTS)) {
    const entry = join(tmp, "entry.ts"),
      all = Object.entries(files);
    await Bun.write(
      entry,
      all
        .map(([f, names], i) =>
          names[0] === "*"
            ? `import * as m${i} from ${JSON.stringify(join(src, f))}; console.log(m${i});`
            : `import { ${names.join(", ")} } from ${JSON.stringify(join(src, f))}; console.log(${names.join(", ")});`,
        )
        .join("\n"),
    );
    const out = await Bun.build({
      entrypoints: [entry],
      target: "browser",
      minify: true,
      external: ["react", "react-dom", "preact", "preact/*", "vue", "svelte", "svelte/*"],
      jsx: { runtime: "automatic", importSource: "dicranum", development: false },
      plugins: [sveltePlugin(), short, takeover],
    });
    now[name] = gz(await out.outputs[0].text());
  }
  for (const f of CSS)
    now[f] = gz(
      await (await Bun.build({ entrypoints: [join(src, f)], minify: true })).outputs[0].text(),
    );
} finally {
  await rm(tmp, { recursive: true, force: true });
}

const was = (await Bun.file(kept).exists())
  ? ((await Bun.file(kept).json()) as Record<string, number>)
  : {};
console.log("| Part | gzip, bytes | change |\n| --- | ---: | ---: |");
for (const k of new Set([...Object.keys(now), ...Object.keys(was)])) {
  const a = was[k],
    b = now[k],
    d = (b ?? 0) - (a ?? 0);
  console.log(
    `| ${k} | ${b ?? "gone"} | ${a === undefined ? "new" : d ? (d > 0 ? `+${d}` : d) : "0"} |`,
  );
}
const over = Object.entries(LIMITS).filter(([k, most]) => !(now[k] <= most));
for (const [k, most] of over)
  console.error(
    `${k} is ${now[k]} bytes, more than its limit of ${most} (LIMITS in scripts/size.ts).`,
  );
if (process.argv.includes("--write")) await Bun.write(kept, JSON.stringify(now, null, 2) + "\n");
else if (process.argv.includes("--check") && JSON.stringify(was) !== JSON.stringify(now)) {
  console.error("size.json is out of date: run bun run size --write and commit it.");
  process.exit(1);
}
if (over.length) process.exit(1);
