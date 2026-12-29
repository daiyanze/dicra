/** The words the ready-made parts say, in English. Hand in your own with their words option: { any: "全部", locale: "zh-CN" }. */
export interface FilterWords {
  filter: (label: string) => string;
  all: string;
  min: string;
  max: string;
  from: string;
  to: string;
  anyDate: string;
  search: string;
  loading: string;
  noMatch: string;
  searchFailed: string;
  clear: string;
  /** how many of the options are drawn */
  more: (shown: number, of: number) => string;
  previousMonth: string;
  nextMonth: string;
  previousYear: string;
  nextYear: string;
  /** the shortcuts of a date range, and how many days each goes back from today */
  spans: readonly (readonly [string, number])[];
  remove: (what: string) => string;
  clearAll: string;
  /** names of months and days */
  locale: string;
  /** the first day of a week: 1 Monday, 0 Sunday */
  weekStart: number;
}
export const FILTER_WORDS: FilterWords = {
  filter: (label) => `Filter ${label}`,
  all: "All",
  min: "min",
  max: "max",
  from: "from",
  to: "to",
  anyDate: "Any date",
  search: "Search",
  loading: "Loading",
  noMatch: "No matches",
  searchFailed: "Could not search.",
  clear: "Clear",
  more: (a, b) => `${a} of ${b.toLocaleString("en-US")}. Type to find others.`,
  previousMonth: "Previous month",
  nextMonth: "Next month",
  previousYear: "Previous year",
  nextYear: "Next year",
  spans: [
    ["Last 7 days", 7],
    ["Last 30 days", 30],
    ["Last 90 days", 90],
    ["Last 365 days", 365],
  ],
  remove: (what) => `Remove ${what}`,
  clearAll: "Clear all",
  locale: "en-US",
  weekStart: 1,
};

/** The words of the charts. */
export interface ChartWords {
  /** opens the numbers as a table */
  numbers: string;
  /** no rows; a point with no number */
  nothing: string;
  none: string;
  /** the sum of stacked series */
  total: string;
  /** what a sparkline says to a screen reader */
  spark: (first: string, last: string, low: string, high: string) => string;
  locale: string;
}
export const CHART_WORDS: ChartWords = {
  numbers: "Show the numbers",
  nothing: "Nothing to show",
  none: "–",
  total: "Total",
  spark: (first, last, low, high) => `from ${first} to ${last}, lowest ${low}, highest ${high}`,
  locale: "en-US",
};

/** The words of a dialog and of ask(). */
export interface DialogWords {
  close: string;
  yes: string;
  no: string;
}
export const DIALOG_WORDS: DialogWords = { close: "Close", yes: "OK", no: "Cancel" };

/** The words a card says to a screen reader where it shows an arrow. */
export interface CardWords {
  up: string;
  down: string;
  same: string;
  locale: string;
}
export const CARD_WORDS: CardWords = {
  up: "up",
  down: "down",
  same: "no change,",
  locale: "en-US",
};

/** The words of the frame of an app. */
export interface ShellWords {
  nav: string;
  menu: string;
  skip: string;
}
export const SHELL_WORDS: ShellWords = { nav: "Main", menu: "Menu", skip: "Skip to the page" };

/** The words of a form. */
export interface FormWords {
  save: string;
}
export const FORM_WORDS: FormWords = { save: "Save" };

/** The words of the fields in components/input.tsx, for a screen reader or on their small buttons. */
export interface InputWords {
  /** the button that opens the system's picker of a colour */
  pick: string;
  increase: string;
  decrease: string;
  show: string;
  hide: string;
  clear: string;
  calendar: string;
}
export const INPUT_WORDS: InputWords = {
  pick: "Pick",
  increase: "Increase",
  decrease: "Decrease",
  show: "Show",
  hide: "Hide",
  clear: "Clear",
  calendar: "Open the calendar",
};

/** The words of <DateTimeField> and <PeriodField>, beside those of the other fields. */
export interface WhenWords {
  hour: string;
  minute: string;
  second: string;
  now: string;
  done: string;
  /** the button that opens the list, before the label of the field */
  choose: string;
  /** a quarter of a year, by its number */
  quarter: (n: number) => string;
  previousYears: string;
  nextYears: string;
}
export const WHEN_WORDS: WhenWords = {
  hour: "Hour",
  minute: "Minute",
  second: "Second",
  now: "Now",
  done: "Done",
  choose: "Choose",
  quarter: (n) => `Q${n}`,
  previousYears: "Years before",
  nextYears: "Years after",
};

/** The words of <EditCell>. */
export interface EditWords {
  /** after a value that can be changed, for a screen reader */
  edit: string;
  /** when saving failed without a word */
  failed: string;
}
export const EDIT_WORDS: EditWords = { edit: "Edit", failed: "Could not save it." };

/** The words of columnWidths(), csvButton(), groupRows() and <PickedBar>. */
export interface ExtraWords {
  /** the grip of a column, by its name */
  width: (name: string) => string;
  csv: string;
  csvBusy: string;
  csvFailed: string;
  /** after how many rows a group has, for a screen reader */
  rows: string;
  /** the row with the sums of all groups */
  whole: string;
  /** what the bar is, for a screen reader */
  picked: string;
  count: (n: number) => string;
  /** picks every row, of this many */
  all: (n: number) => string;
  allFailed: string;
  clear: string;
}
export const EXTRA_WORDS: ExtraWords = {
  width: (name) => `Width of ${name}`,
  csv: "Export CSV",
  csvBusy: "Exporting…",
  csvFailed: "Export failed. Try again",
  rows: "rows",
  whole: "Total",
  picked: "Selected rows",
  count: (n) => `${n.toLocaleString("en-US")} selected`,
  all: (n) => `Select all ${n.toLocaleString("en-US")}`,
  allFailed: "Could not select all. Try again",
  clear: "Clear",
};

/** The words of <TreeSelect>, <Cascader> and <Transfer>. */
export interface BranchWords {
  choose: string;
  search: string;
  noMatch: string;
  clear: string;
  loading: string;
  failed: string;
  again: string;
  /** between the names of a way: "Italy / Rome" */
  way: string;
  /** the two lists of <Transfer>, its buttons, and what is said of them */
  there: string;
  chosen: string;
  add: string;
  takeOut: string;
  nothing: string;
  count: (picked: number, of: number) => string;
  moved: (n: number, to: string) => string;
  /** how many of them are drawn */
  more: (shown: number, of: number) => string;
}
export const BRANCH_WORDS: BranchWords = {
  choose: "Choose",
  search: "Search",
  noMatch: "No matches",
  clear: "Clear",
  loading: "Loading",
  failed: "Could not load it.",
  again: "Try again",
  way: " / ",
  there: "Available",
  chosen: "Chosen",
  add: "Add",
  takeOut: "Take out",
  nothing: "Nothing here",
  count: (picked, of) => (picked ? `${picked} of ${of}` : `${of}`),
  moved: (n, to) => `${n} moved to ${to}`,
  more: (a, b) => `${a} of ${b.toLocaleString("en-US")}. Type to find others.`,
};

/** The words of <Breadcrumbs>, <Pagination> and <Steps>. */
export interface WayWords {
  way: string;
  pages: string;
  before: string;
  after: string;
  page: (n: number) => string;
  /** after the name of a step that is behind */
  done: string;
}
export const WAY_WORDS: WayWords = {
  way: "Breadcrumbs",
  pages: "Pages",
  before: "Previous page",
  after: "Next page",
  page: (n) => `Page ${n}`,
  done: "done",
};

/** The words of components/entry.tsx and of <CopyButton>. */
export interface EntryWords {
  stars: (n: number, of: number) => string;
  chooseFile: string;
  chooseFiles: string;
  orDrop: string;
  takeOut: (name: string) => string;
  tooBig: (name: string, most: string) => string;
  wrongType: (name: string) => string;
  copy: string;
  copied: string;
  copyFailed: string;
}
export const ENTRY_WORDS: EntryWords = {
  stars: (n, of) => `${n} of ${of} stars`,
  chooseFile: "Choose a file",
  chooseFiles: "Choose files",
  orDrop: "or drag and drop",
  takeOut: (name) => `Remove ${name}`,
  tooBig: (name, most) => `${name} is larger than ${most}.`,
  wrongType: (name) => `${name} is of a kind that is not taken here.`,
  copy: "Copy",
  copied: "Copied",
  copyFailed: "Could not copy",
};

/** The words of what is made for a finger: components/appbar.tsx, components/touch.tsx, components/slides.tsx. */
export interface TouchWords {
  back: string;
  places: string;
  refresh: string;
  loading: string;
  more: string;
  failed: string;
  again: string;
  end: string;
  rub: string;
  done: string;
  slide: (n: number, of: number) => string;
  before: string;
  next: string;
  pictures: string;
}
export const TOUCH_WORDS: TouchWords = {
  back: "Back",
  places: "Main",
  refresh: "Refresh",
  loading: "Loading",
  more: "Load more",
  failed: "Could not load more.",
  again: "Try again",
  end: "That is all.",
  rub: "Delete the last one",
  done: "Done",
  slide: (n, of) => `${n} of ${of}`,
  before: "Previous",
  next: "Next",
  pictures: "Pictures",
};

/** The words of <Tree> and <SortList>. */
export interface TreeWords {
  loading: string;
  failed: string;
  again: string;
  empty: string;
  /** the grip of a thing in a list */
  move: (name: string, n: number, of: number) => string;
  moved: (name: string, n: number, of: number) => string;
}
export const TREE_WORDS: TreeWords = {
  loading: "Loading",
  failed: "Could not load it.",
  again: "Try again",
  empty: "Nothing in it",
  move: (name, n, of) => `Move ${name}, ${n} of ${of}. Use the arrow keys`,
  moved: (name, n, of) => `${name} is now ${n} of ${of}`,
};

/** The words of components/chat.tsx, composer.tsx, answer.tsx and work.tsx. */
export interface ChatWords {
  user: string;
  assistant: string;
  /** the button that leads to the newest message */
  latest: string;
  retry: string;
  /** <Composer> */
  send: string;
  stop: string;
  attach: string;
  /** what fences drawn by the page say while they are on their way */
  drawing: string;
  source: (n: number, title: string) => string;
  sources: (n: number) => string;
  thinking: string;
  thought: (seconds: number | null) => string;
  /** the parts and the states of <ToolCall> */
  input: string;
  output: string;
  waiting: string;
  running: string;
  done: string;
  failed: string;
  denied: string;
  /** after a long value that is not shown whole */
  cut: string;
  /** <Approval> */
  yes: string;
  no: string;
  approved: string;
  refused: string;
  notSent: string;
}
export const CHAT_WORDS: ChatWords = {
  user: "You",
  assistant: "Assistant",
  latest: "Latest message",
  retry: "Try again",
  send: "Send",
  stop: "Stop",
  attach: "Attach files",
  drawing: "Drawing",
  source: (n, title) => `Source ${n}: ${title}`,
  sources: (n) => (n === 1 ? "1 source" : `${n} sources`),
  thinking: "Thinking",
  thought: (s) => (s === null ? "Thoughts" : `Thought for ${s} s`),
  input: "Input",
  output: "Result",
  waiting: "Waiting",
  running: "Running",
  done: "Done",
  failed: "Failed",
  denied: "Not allowed",
  cut: "… and more",
  yes: "Approve",
  no: "Refuse",
  approved: "Approved",
  refused: "Refused",
  notSent: "Your answer did not get through. Try again.",
};
