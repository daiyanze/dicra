/** The words the ready-made parts say, in English. Hand in your own with their words option: { any: "全部", locale: "zh-CN" }. */
export interface FilterWords {
  filter: (label: string) => string;
  all: string; min: string; max: string; from: string; to: string; anyDate: string;
  search: string; loading: string; noMatch: string; searchFailed: string; clear: string;
  /** how many of the options are drawn */
  more: (shown: number, of: number) => string;
  previousMonth: string; nextMonth: string; previousYear: string; nextYear: string;
  /** the shortcuts of a date range, and how many days each goes back from today */
  spans: readonly (readonly [string, number])[];
  remove: (what: string) => string; clearAll: string;
  /** names of months and days */
  locale: string;
  /** the first day of a week: 1 Monday, 0 Sunday */
  weekStart: number;
}
export const FILTER_WORDS: FilterWords = {
  filter: (label) => `Filter ${label}`, all: "All", min: "min", max: "max", from: "from", to: "to", anyDate: "Any date",
  search: "Search", loading: "Loading", noMatch: "No matches", searchFailed: "Could not search.", clear: "Clear", more: (a, b) => `${a} of ${b.toLocaleString("en-US")}. Type to find others.`,
  previousMonth: "Previous month", nextMonth: "Next month", previousYear: "Previous year", nextYear: "Next year",
  spans: [["Last 7 days", 7], ["Last 30 days", 30], ["Last 90 days", 90], ["Last 365 days", 365]],
  remove: (what) => `Remove ${what}`, clearAll: "Clear all", locale: "en-US", weekStart: 1,
};

/** The words of the charts. */
export interface ChartWords {
  /** opens the numbers as a table */
  numbers: string;
  /** no rows; a point with no number */
  nothing: string; none: string;
  /** the sum of stacked series */
  total: string;
  /** what a sparkline says to a screen reader */
  spark: (first: string, last: string, low: string, high: string) => string;
  locale: string;
}
export const CHART_WORDS: ChartWords = {
  numbers: "Show the numbers", nothing: "Nothing to show", none: "–", total: "Total",
  spark: (first, last, low, high) => `from ${first} to ${last}, lowest ${low}, highest ${high}`, locale: "en-US",
};
