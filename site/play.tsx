/** The example of a component's page that can be changed: a few settings, what they draw, and the code that draws it. */
import "dicra/filters";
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
} from "dicra";
import type { Order } from "../examples/table/rows";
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
        label: "数据",
        of: [
          ["rows", "有"],
          ["busy", "在更新"],
          ["none", "没有"],
        ],
      },
      ...(stacks ? [{ key: "stacked", label: "叠起来", code: "stacked" }] : []),
      ...(bends ? [{ key: "smooth", label: "平滑", code: "smooth" }] : []),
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
        label: "数据",
        of: [
          ["rows", "有"],
          ["wait", "在等"],
          ["none", "没有"],
          ["fail", "出错"],
        ],
      },
      { key: "select", label: "能选行，最多两行", code: "select" },
      { key: "banner", label: "上面盖一行", code: "banner" },
      { key: "chips", label: "列出已选条件", code: "chips" },
      { key: "chooser", label: "能选列", code: "chooser" },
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
        label: "种类",
        of: [
          ["main", "主要"],
          ["", "普通"],
          ["danger", "危险"],
          ["quiet", "安静"],
        ],
      },
      { key: "small", label: "小号", code: "size" },
      { key: "busy", label: "进行中", code: "busy" },
      { key: "disabled", label: "不可用", code: "disabled" },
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
        label: "变化",
        of: [
          ["0.12", "涨"],
          ["0", "没变"],
          ["-0.2", "跌"],
        ],
      },
      {
        key: "good",
        label: "怎样算好",
        of: [
          ["", "涨"],
          ["down", "跌"],
          ["none", "不分"],
        ],
      },
      { key: "trend", label: "带走势", code: "trend" },
      { key: "loading", label: "在等数据", code: "loading" },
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
