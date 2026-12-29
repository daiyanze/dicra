/** The example of a component's page that can be changed: a few settings, what they draw, and the code that draws it. */
import "dicranum/filters";
import {
  AreaChart,
  BarChart,
  Button,
  createTable,
  DataTable,
  LineChart,
  localSource,
  StatCard,
  type Child,
  type Source,
} from "dicranum";
import type { Order } from "../examples/table/rows";
import { t } from "./lang";
import { COLUMNS, ROWS } from "./orders";

export type Values = Record<string, string>;
/** One of several, or on and off: "1" and "". code is what it is called in code. */
export type Setting =
  | { key: string; label: string; of: readonly (readonly [value: string, label: string])[] }
  | { key: string; label: string; code: string };
export interface Play {
  first: Values;
  settings: Setting[];
  draw: (v: Values) => Child;
  code: (v: Values) => string;
}

/** The attributes of a tag as they are written, those that are off left out. */
const tag = (name: string, attrs: (string | false)[], inside?: string) => {
  const on = attrs.filter((a) => a !== false),
    one = `<${name}${on.map((a) => ` ${a}`).join("")}`,
    open = one.length > 72 ? `<${name}\n${on.map((a) => `  ${a}`).join("\n")}\n` : one;
  return inside === undefined
    ? `${open}${open === one ? " " : ""}/>`
    : `${open}>${inside}</${name}>`;
};
const never: Source<Order> = () => new Promise(() => {}),
  away: Source<Order> = async () => {
    throw new Error("The server is away.");
  };
const DAYS = Array.from({ length: 24 }, (_, i) => ({
  day: new Date(Date.UTC(2026, 10, 1 + i)).toISOString().slice(0, 10),
  web: Math.round(900 + 260 * Math.sin(i / 4) + 90 * Math.sin(i * 1.7)),
  shop: Math.round(520 + 160 * Math.sin(i / 5 + 2) + 60 * Math.sin(i * 2.1)),
}));
const SERIES = [
  { key: "web", label: "Web" },
  { key: "shop", label: "Shop" },
] as const;

/** The three charts take the same things, but for stacked and smooth. */
function chart(name: "LineChart" | "AreaChart" | "BarChart"): Play {
  const stacks = name !== "LineChart",
    bends = name !== "BarChart";
  return {
    first: { data: "rows", stacked: "", smooth: "" },
    settings: [
      {
        key: "data",
        label: t("数据", "Data"),
        of: [
          ["rows", t("有", "Some")],
          ["busy", t("在更新", "Updating")],
          ["none", t("没有", "None")],
        ],
      },
      ...(stacks ? [{ key: "stacked", label: t("叠起来", "Stacked"), code: "stacked" }] : []),
      ...(bends ? [{ key: "smooth", label: t("平滑", "Smooth"), code: "smooth" }] : []),
    ],
    draw(v) {
      const all = {
        label: "Visitors a day",
        data: v.data === "none" ? [] : bends ? DAYS : DAYS.slice(-7),
        x: "day" as const,
        series: SERIES,
        busy: v.data === "busy" ? () => true : undefined,
      };
      return name === "BarChart" ? (
        <BarChart {...all} stacked={!!v.stacked} />
      ) : name === "AreaChart" ? (
        <AreaChart {...all} stacked={!!v.stacked} smooth={!!v.smooth} />
      ) : (
        <LineChart {...all} smooth={!!v.smooth} />
      );
    },
    code: (v) =>
      tag(name, [
        `label="Visitors a day"`,
        v.data === "none" ? "data={[]}" : "data={days}",
        `x="day"`,
        `series={[{ key: "web", label: "Web" }, { key: "shop", label: "Shop" }]}`,
        !!v.stacked && "stacked",
        !!v.smooth && "smooth",
        v.data === "busy" && "busy={() => true}",
      ]),
  };
}

export const PLAYS: Record<string, Play> = {
  table: {
    first: { data: "rows", select: "1", banner: "1", chips: "", chooser: "" },
    settings: [
      {
        key: "data",
        label: t("数据", "Data"),
        of: [
          ["rows", t("有", "Some")],
          ["wait", t("在等", "Waiting")],
          ["none", t("没有", "None")],
          ["fail", t("出错", "Failed")],
        ],
      },
      { key: "select", label: t("能选行，最多两行", "Pick rows, two at most"), code: "select" },
      { key: "banner", label: t("上面盖一行", "A row above the others"), code: "banner" },
      { key: "chips", label: t("列出已选条件", "List the filters that are on"), code: "chips" },
      { key: "chooser", label: t("能选列", "Choose columns"), code: "chooser" },
    ],
    draw(v) {
      const source = {
        rows: localSource(ROWS, COLUMNS),
        wait: never,
        none: localSource<Order>([], COLUMNS),
        fail: away,
      }[v.data as "rows"];
      const table = createTable({
        columns: COLUMNS,
        key: (r) => r.id,
        source,
        size: 5,
        sort: { key: "day", dir: "desc" },
        ...(v.select ? { select: { max: 2 } } : {}),
      });
      if (v.chips) table.setFilter("status", { in: ["paid", "open"] });
      return (
        <DataTable
          table={table}
          label="Orders"
          chips={!!v.chips}
          chooser={!!v.chooser}
          banner={v.banner ? <b>Prices without tax</b> : undefined}
          empty="No orders yet."
        />
      );
    },
    code: (v) =>
      `const table = createTable({\n  columns, key: (r) => r.id, size: 5,\n  source: ${v.data === "rows" ? "localSource(rows, columns)" : v.data === "none" ? "localSource([], columns)" : `remoteSource("/api/orders", load)`},\n  sort: { key: "day", dir: "desc" },${v.select ? "\n  select: { max: 2 }," : ""}\n});${v.chips ? `\ntable.setFilter("status", { in: ["paid", "open"] });` : ""}\n\n${tag("DataTable", ["table={table}", `label="Orders"`, !!v.chips && "chips", !!v.chooser && "chooser", !!v.banner && "banner={<b>Prices without tax</b>}", `empty="No orders yet."`])}`,
  },
  button: {
    first: { kind: "main", small: "", busy: "", disabled: "" },
    settings: [
      {
        key: "kind",
        label: t("种类", "Kind"),
        of: [
          ["main", t("主要", "Main")],
          ["", t("普通", "Ordinary")],
          ["danger", t("危险", "Danger")],
          ["quiet", t("安静", "Quiet")],
        ],
      },
      { key: "small", label: t("小号", "Small"), code: "size" },
      { key: "busy", label: t("进行中", "Busy"), code: "busy" },
      { key: "disabled", label: t("不可用", "Disabled"), code: "disabled" },
    ],
    draw: (v) => (
      <Button
        kind={(v.kind || undefined) as "main" | undefined}
        size={v.small ? "small" : undefined}
        busy={v.busy ? () => true : undefined}
        disabled={!!v.disabled}
      >
        Export
      </Button>
    ),
    code: (v) =>
      tag(
        "Button",
        [
          !!v.kind && `kind="${v.kind}"`,
          !!v.small && `size="small"`,
          !!v.busy && "busy={() => true}",
          !!v.disabled && "disabled",
        ],
        "Export",
      ),
  },
  "line-chart": chart("LineChart"),
  "area-chart": chart("AreaChart"),
  "bar-chart": chart("BarChart"),
  "stat-card": {
    first: { change: "0.12", good: "", trend: "1", loading: "" },
    settings: [
      {
        key: "change",
        label: t("变化", "Change"),
        of: [
          ["0.12", t("涨", "Up")],
          ["0", t("没变", "No change")],
          ["-0.2", t("跌", "Down")],
        ],
      },
      {
        key: "good",
        label: t("怎样算好", "What is good"),
        of: [
          ["", t("涨", "Up")],
          ["down", t("跌", "Down")],
          ["none", t("不分", "Neither")],
        ],
      },
      { key: "trend", label: t("带走势", "With a line"), code: "trend" },
      { key: "loading", label: t("在等数据", "Loading"), code: "loading" },
    ],
    draw: (v) => (
      <div class="d-card">
        <StatCard
          label="Revenue"
          value="$12.4K"
          change={Number(v.change)}
          good={(v.good || undefined) as "down" | undefined}
          note="from last month"
          trend={v.trend ? [5, 6, 4, 7, 8, 6, 9, 11, 10, 12] : undefined}
          loading={v.loading ? () => true : undefined}
        />
      </div>
    ),
    code: (v) =>
      tag("StatCard", [
        `label="Revenue"`,
        `value="$12.4K"`,
        `change={${v.change}}`,
        !!v.good && `good="${v.good}"`,
        `note="from last month"`,
        !!v.trend && "trend={[5, 6, 4, 7, 8, 6, 9, 11, 10, 12]}",
        !!v.loading && "loading={() => true}",
      ]),
  },
};
