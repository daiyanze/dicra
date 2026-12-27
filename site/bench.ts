/** The measurements of bench/README.md, "Next to React, Preact and Vue", for the pages that show them. test/site.test.ts compares them with those tables. */
export type Line = readonly [
  what: string,
  dicra: number,
  react: number,
  preact: number,
  vue: number,
  hand: number,
];
/** Milliseconds, in the order of the table there. */
export const ROWS: readonly Line[] = [
  ["打开页面", 3.04, 14.5, 2.94, 7.34, 0.93],
  ["建 1,000 行", 42.6, 44.9, 46.1, 42, 42.4],
  ["换掉 1,000 行", 35.2, 40.2, 41.7, 35.3, 30.9],
  ["改动每第 10 行", 12.3, 13.7, 14.5, 13.7, 12.4],
  ["选中一行", 0.19, 0.85, 0.73, 0.46, 0.12],
  ["交换两行", 3.62, 31.3, 4.25, 3.86, 3.51],
  ["删掉一行", 3.28, 4.66, 3.84, 4.86, 3.14],
  ["追加 1,000 行", 35.4, 37.9, 40.8, 34.4, 32.5],
  ["清空 1,000 行", 3.7, 6.93, 4.53, 4.88, 3.24],
  ["建 10,000 行", 529.3, 824.7, 557.3, 517.2, 501.9],
];
export const ORDERS: readonly Line[] = [
  ["打开页面", 27.9, 29.8, 27.1, 26.7, 25],
  ["10 个价格变动", 1.48, 1.84, 1.68, 1.59, 1.44],
  ["勾选一行", 0.32, 0.7, 0.56, 0.44, 0.28],
  ["换页", 15.8, 17.4, 16.2, 15.6, 14.8],
  ["整份重读", 1.8, 2.65, 2.02, 1.73, 1.66],
  ["按客户排序", 23, 24.9, 23.4, 22.4, 21.9],
  ["搜索", 17.4, 19.7, 18.4, 17.7, 16.3],
];
/** The whole of each page over the one by hand; megabytes that 10,000 rows hold; kilobytes of each bundle, gzipped. */
export const WHOLE: readonly Line[] = [
  ["表格增删改", 1.24, 2.49, 1.58, 1.59, 1],
  ["订单页", 1.08, 1.39, 1.22, 1.13, 1],
];
export const MEMORY: Line = ["10,000 行占的内存", 9.1, 19.9, 17.7, 18.5, 1.9];
export const BUNDLES: readonly Line[] = [
  ["表格增删改", 5.6, 70, 6.4, 23.7, 1],
  ["订单页", 6.1, 70.2, 6.7, 24.2, 1.4],
];
/** Eight tasks, two models, twice each: right the first time. */
export const AGENTS = { right: 31, preact: 32, of: 32 };

/** The numbers of a line with the same number of decimals, as many as the longest has. */
export const figures = ([, ...v]: Line) => {
  const d = Math.max(...v.map((x) => String(x).split(".")[1]?.length ?? 0));
  return v.map((x) => x.toFixed(d));
};

const of = (lines: readonly Line[], what: string) => lines.find((l) => l[0] === what)!;
/** For the first page: lines where dicra is ahead and lines where it is not. */
export const VERSUS: readonly (readonly [line: Line, label: string])[] = [
  [of(ROWS, "选中一行"), "选中一行，毫秒"],
  [of(ROWS, "交换两行"), "交换两行，毫秒"],
  [of(ROWS, "建 10,000 行"), "建 10,000 行，毫秒"],
  [of(ORDERS, "换页"), "订单页换页，毫秒"],
  [MEMORY, "10,000 行占内存，MB"],
  [BUNDLES[0], "打包（gzip），KB"],
];
