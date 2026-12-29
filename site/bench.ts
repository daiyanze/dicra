/** The measurements of bench/README.md, "Next to React, Preact and Vue", for the pages that show them. test/site.test.ts compares them with those tables. */
import { t } from "./lang";

export type Line = readonly [
  what: string,
  dicranum: number,
  react: number,
  preact: number,
  vue: number,
  hand: number,
];
/** Milliseconds, in the order of the table there. */
export const ROWS: readonly Line[] = [
  [t("打开页面", "Open the page"), 3.04, 14.5, 2.94, 7.34, 0.93],
  [t("建 1,000 行", "Make 1,000 rows"), 42.6, 44.9, 46.1, 42, 42.4],
  [t("换掉 1,000 行", "Replace 1,000 rows"), 35.2, 40.2, 41.7, 35.3, 30.9],
  [t("改动每第 10 行", "Change every 10th row"), 12.3, 13.7, 14.5, 13.7, 12.4],
  [t("选中一行", "Pick a row"), 0.19, 0.85, 0.73, 0.46, 0.12],
  [t("交换两行", "Swap two rows"), 3.62, 31.3, 4.25, 3.86, 3.51],
  [t("删掉一行", "Remove a row"), 3.28, 4.66, 3.84, 4.86, 3.14],
  [t("追加 1,000 行", "Add 1,000 rows"), 35.4, 37.9, 40.8, 34.4, 32.5],
  [t("清空 1,000 行", "Clear 1,000 rows"), 3.7, 6.93, 4.53, 4.88, 3.24],
  [t("建 10,000 行", "Make 10,000 rows"), 529.3, 824.7, 557.3, 517.2, 501.9],
];
export const ORDERS: readonly Line[] = [
  [t("打开页面", "Open the page"), 27.9, 29.8, 27.1, 26.7, 25],
  [t("10 个价格变动", "10 prices change"), 1.48, 1.84, 1.68, 1.59, 1.44],
  [t("勾选一行", "Tick a row"), 0.32, 0.7, 0.56, 0.44, 0.28],
  [t("换页", "Go to another page"), 15.8, 17.4, 16.2, 15.6, 14.8],
  [t("整份重读", "Read everything again"), 1.8, 2.65, 2.02, 1.73, 1.66],
  [t("按客户排序", "Sort by customer"), 23, 24.9, 23.4, 22.4, 21.9],
  [t("搜索", "Search"), 17.4, 19.7, 18.4, 17.7, 16.3],
];
/** The whole of each page over the one by hand; megabytes that 10,000 rows hold; kilobytes of each bundle, gzipped. */
export const WHOLE: readonly Line[] = [
  [t("表格增删改", "Editing a table"), 1.24, 2.49, 1.58, 1.59, 1],
  [t("订单页", "Page of orders"), 1.08, 1.39, 1.22, 1.13, 1],
];
export const MEMORY: Line = [
  t("10,000 行占的内存", "Memory of 10,000 rows"),
  9.1,
  19.9,
  17.7,
  18.5,
  1.9,
];
export const BUNDLES: readonly Line[] = [
  [t("表格增删改", "Editing a table"), 5.6, 70, 6.4, 23.7, 1],
  [t("订单页", "Page of orders"), 6.1, 70.2, 6.7, 24.2, 1.4],
];
/** Eight tasks, two models, twice each: right the first time. */
export const AGENTS = { right: 31, preact: 32, of: 32 };

/** The numbers of a line with the same number of decimals, as many as the longest has. */
export const figures = ([, ...v]: Line) => {
  const d = Math.max(...v.map((x) => String(x).split(".")[1]?.length ?? 0));
  return v.map((x) => x.toFixed(d));
};

/** For the first page: lines where dicranum is ahead and lines where it is not. */
export const VERSUS: readonly (readonly [line: Line, label: string])[] = [
  [ROWS[4], t("选中一行，毫秒", "Pick a row, ms")],
  [ROWS[5], t("交换两行，毫秒", "Swap two rows, ms")],
  [ROWS[9], t("建 10,000 行，毫秒", "Make 10,000 rows, ms")],
  [ORDERS[3], t("订单页换页，毫秒", "Another page of orders, ms")],
  [MEMORY, t("10,000 行占内存，MB", "Memory of 10,000 rows, MB")],
  [BUNDLES[0], t("打包（gzip），KB", "Bundle (gzip), KB")],
];
