/** The measurements of README.md, "Next to Preact", for the pages that show them. test/site.test.ts compares them with that table. */
export const BENCH: readonly (readonly [
  what: string,
  dicra: number,
  tuned: number,
  hooks: number,
  signals: number,
])[] = [
  ["建 1,000 行", 91, 97, 87, 97],
  ["换掉 1,000 行", 91, 97, 98, 108],
  ["改动每第 10 行", 77, 80, 107, 75],
  ["选中一行", 15, 17, 97, 28],
  ["交换两行", 102, 99, 149, 105],
  ["删掉一行", 67, 60, 106, 61],
  ["建 10,000 行", 1254, 1151, 1224, 1378],
  ["追加 1,000 行", 125, 103, 118, 149],
  ["清空 1,000 行", 53, 53, 55, 102],
];
/** Gzipped, KB. */
export const BUNDLE = { dicra: 6.6, tuned: 6.7, hooks: 6.3, signals: 9.1 };
/** Eight tasks, two models, twice each: right the first time. */
export const AGENTS = { right: 31, preact: 32, of: 32 };

const row = (what: string) => {
  const r = BENCH.find((b) => b[0] === what)!;
  return [what, r[1], r[3], "ms"] as const;
};
/** Next to Preact written the plain way, with hooks: lines where dicra is ahead and lines where it is not. */
export const VERSUS: readonly (readonly [
  what: string,
  dicra: number,
  preact: number,
  unit: string,
])[] = [
  row("选中一行"),
  row("改动每第 10 行"),
  row("建 1,000 行"),
  row("建 10,000 行"),
  ["打包（gzip）", BUNDLE.dicra, BUNDLE.hooks, "KB"],
];
