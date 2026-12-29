/**
 * dicranum: a few hundred lines that make a set of static pages feel like one app, with no dependencies.
 * See README.md. Every part also works on its own: import from the file when you need only one.
 */
export { esc, html, raw, Raw } from "./html";
export { liveData, type LiveData } from "./live";
export { createLoader, type Loader, type LoaderOptions } from "./data";
export { compile, matchRoute, type Params, type Route, type Match } from "./routes";
export {
  isAppLink,
  isExternal,
  markBase,
  markExternal,
  stripBase,
  watchBase,
  watchExternal,
  watchHrefs,
  withBase,
  type LinkClick,
} from "./links";
export {
  address,
  appUrl,
  external,
  hashAddress,
  net,
  openExternal,
  setPlatform,
  store,
  webAddress,
  type Address,
  type External,
  type Net,
  type Platform,
  type Store,
} from "./platform";
export { rewrite, setParam, setQuery, type Query } from "./url";
export {
  go,
  isAbort,
  pageSignal,
  startRouter,
  type Page,
  type PageCtx,
  type Router,
  type RouterOptions,
} from "./router";
export { bindTips, hideTip } from "./ui/tips";
export { toast, type ToastOptions } from "./ui/toast";
export { startSelectMenus } from "./ui/select";
export { createSelect, type Select, type SelectItem, type SelectOptions } from "./headless/select";
export {
  answerPage,
  localSource,
  pageOf,
  passes,
  remoteSource,
  viewFromUrl,
  viewToUrl,
  type DataColumn,
  type Filter,
  type FilterKind,
  type Page as RowsPage,
  type Sort,
  type Source,
  type View,
} from "./data/view";
export {
  cellOf,
  columnGroups,
  createTable,
  type Column,
  type ColumnGroup,
  type ExpandOptions,
  type GroupPart,
  type PickOptions,
  type Table,
  type TableExtra,
  type TableOptions,
  type TableStatus,
  type TableWords,
  type TreeOptions,
} from "./headless/table";
export {
  Autocomplete,
  Chips,
  DateRange,
  FilterChips,
  filterText,
  MultiSelect,
  NumberRange,
  TableFilter,
  TextFilter,
} from "./components/filters";
export { createAutocomplete, createMultiSelect, type FindOptions } from "./headless/combobox";
export { addDays, createDateRange, today, type DateRangeOptions } from "./headless/daterange";
export { createNumberRange } from "./headless/numberrange";
export {
  Check,
  Field,
  Form,
  type CheckProps,
  type FieldProps,
  type Sides,
  type FormProps,
} from "./components/form";
export { Badge, Facts, PageHead, type Tone } from "./components/page";
export { Button, type ButtonProps } from "./components/button";
export { Card, Skeleton, StatCard, type StatCardProps } from "./components/card";
export { ask, Dialog, type AskOptions, type DialogProps } from "./components/dialog";
export { Shell, type ShellGroup, type ShellLink, type ShellProps } from "./components/shell";
export { LinkTabs, Tabs, type LinkTab, type TabItem } from "./components/tabs";
export { Tip } from "./components/tip";
export {
  RadioGroup,
  Segmented,
  type Choice,
  type ChoiceProps,
} from "./components/choice";
export {
  DateField,
  NumberField,
  PasswordField,
  SearchField,
  TextField,
  TimeField,
  ColorField,
  hexColor,
  type DateFieldProps,
  type InputProps,
  type NumberFieldProps,
  type SearchFieldProps,
  type TextFieldProps,
  type TextLineProps,
} from "./components/input";
export {
  DateTimeField,
  PeriodField,
  type DateTimeFieldProps,
  type PeriodFieldProps,
} from "./components/when";
export { periodDays, type Period } from "./headless/period";
export { CodeBlock, type CodeBlockProps } from "./components/code";
export {
  Menu,
  Popup,
  type MenuEntry,
  type MenuItem,
  type MenuItems,
  type MenuProps,
  type PopupProps,
} from "./components/menu";
export { createMenu, type MenuBehaviour } from "./headless/menu";
export { Alert, Empty, Progress, Spinner } from "./components/notice";
export { Accordion, type FoldItem } from "./components/fold";
export { Breadcrumbs, Pagination, pageNumbers, Steps } from "./components/ways";
export {
  accepts,
  CodeField,
  FileField,
  fileSize,
  Rating,
  Slider,
  type SliderProps,
} from "./components/entry";
export { ContextMenu, HoverCard } from "./components/over";
export { Menubar, Toolbar } from "./components/bars";
export { CopyButton, copyText, Prose, Ratio, ScrollArea } from "./components/text";
export { choose, Sheet, type ChooseOptions } from "./components/sheet";
export { Wheel, Wheels, type WheelOption } from "./components/wheel";
export { Fab, NavBar, Screen, TabBar } from "./components/appbar";
export {
  Keypad,
  LoadMore,
  PullRefresh,
  SwipeActions,
  type SwipeAction,
} from "./components/touch";
export { Carousel, viewImages, type ViewImage } from "./components/slides";
export { Tree, type TreeItem } from "./components/tree";
export { SortList, Split } from "./components/sort";
export { QrCode, Timeline, type TimelineItem } from "./components/time";
export { qrCode } from "./qr";
export { PieChart, type PiePart } from "./components/pie";
export { ScatterChart, type ScatterProps } from "./components/scatter";
export { Heatmap, type HeatmapProps } from "./components/heat";
export { Gauge, type GaugeBand } from "./components/gauge";
export { EditCell, type EditNumberProps, type EditTextProps } from "./components/edit";
export {
  allRows,
  columnWidths,
  csvButton,
  groupRows,
  PickedBar,
  saveCsv,
  saveFile,
  type CsvOptions,
  type GroupOptions,
  type PickedBarProps,
  type WidthOptions,
} from "./components/extras";
export { csvOf } from "./data/csv";
export {
  answerGroups,
  type GroupedPage,
  type GroupKey,
  type GroupRules,
  type RowGroup,
  type SumKind,
  type SumValue,
} from "./data/group";
export {
  Cascader,
  TreeSelect,
  type CascadeItem,
  type CascaderProps,
  type TreeSelectProps,
} from "./components/branch";
export { Transfer, type TransferProps } from "./components/transfer";
export {
  Chat,
  Message,
  Suggestions,
  type MessageProps,
  type Suggestion,
} from "./components/chat";
export { Composer, type ComposerProps } from "./components/composer";
export { Markdown, Sources, type MarkdownProps, type SourceItem } from "./components/answer";
export { Approval, Thinking, ToolCall, toolState, type ToolState } from "./components/work";
export { TagsField } from "./components/tags";
export { Avatar, Divider, initials, Item, Kbd, List } from "./components/item";
export {
  BRANCH_WORDS,
  CARD_WORDS,
  CHAT_WORDS,
  DIALOG_WORDS,
  EDIT_WORDS,
  ENTRY_WORDS,
  EXTRA_WORDS,
  FORM_WORDS,
  INPUT_WORDS,
  SHELL_WORDS,
  TOUCH_WORDS,
  TREE_WORDS,
  WAY_WORDS,
  WHEN_WORDS,
  type BranchWords,
  type CardWords,
  type ChatWords,
  type DialogWords,
  type EditWords,
  type EntryWords,
  type ExtraWords,
  type FormWords,
  type InputWords,
  type ShellWords,
  type TouchWords,
  type TreeWords,
  type WayWords,
  type WhenWords,
} from "./words";
export {
  AreaChart,
  BarChart,
  LineChart,
  Sparkline,
  type ChartProps,
  type Series,
} from "./components/charts";
export { createChart, type Chart, type ChartOptions } from "./headless/chart";
export { nearest, plot, type Plot, type PlotInput } from "./charts/plot";
export { CHART_WORDS, type ChartWords } from "./words";
export { FILTER_WORDS, type FilterWords } from "./words";
export { virtualRows, type RowsPart } from "./headless/virtual";
export { DataTable, type DataTableProps } from "./components/table";
export {
  dropdown,
  popover,
  type DropdownOptions,
  type Popover,
  type PopoverOptions,
} from "./ui/popover";
export {
  createPalette,
  filterRanked,
  rank,
  type Palette,
  type PaletteItem,
  type PaletteOptions,
} from "./ui/palette";
export { MAC, modLabel, rowWalker, startKeys, typing, type KeyOptions } from "./ui/keys";
export { THEME_BOOT, themeButton } from "./ui/theme";
export { el, kept, listen, single, stepKey } from "./ui/dom";
export {
  batch,
  bindValue,
  computed,
  untrack,
  effect,
  mount,
  onCleanup,
  onMount,
  openScope,
  scope,
  selector,
  signal,
  type ReadSignal,
  type Signal,
} from "./reactive";
export {
  checkForm,
  fillForm,
  fromQuery,
  handleSubmit,
  readForm,
  syncQuery,
  toQuery,
  type Rules,
  type Values,
} from "./forms";
export {
  action,
  answerOf,
  createSender,
  HttpError,
  type Action,
  type ActionOptions,
  type Send,
  type SendOptions,
} from "./send";
export {
  ChunkError,
  combine,
  defineFeature,
  lazy,
  type Feature,
  type LazyPage,
  type RouteDef,
  type RouteEntry,
} from "./feature";
export { isNotFound, notFound, NotFound, pageRoute, type PageModule, type ReadsCtx } from "./pages";
export { For, type ForProps } from "./list";
export { context, Portal, Wait } from "./parts";
export { hydrate } from "./hydrate";
export { readData, render } from "./render";
export { Catch, cls, Fragment, Html, toHtml, type Child, type ClassValue } from "./jsx-runtime";
export {
  docHref,
  frontMatter,
  inline,
  markdown,
  markdownStream,
  slugify,
  type DocEntry,
  type MdBlock,
  type MdCode,
  type MdDoc,
  type MdOptions,
  type TocEntry,
} from "./markdown";
