/** A page of orders in five parts, made with the components themselves: the first page takes it apart, the page of themes shows it whole. */
import { AreaChart, Badge, Button, createTable, DataTable, FilterChips, localSource, PageHead, StatCard, type Child, type Column } from "dicra";
import { orders, type Order } from "../examples/table/rows";

const TONE = { paid: "good", open: "warn", refunded: "bad" } as Record<string, "good" | "warn" | "bad" | undefined>;
export const money = (n: number, short = false) => n.toLocaleString("en-US", { style: "currency", currency: "USD", ...(short ? { notation: "compact", maximumFractionDigits: 1 } : { minimumFractionDigits: 2 }) });
export const ROWS = orders(500);
export const COLUMNS: Column<Order>[] = [
  { key: "customer", label: "Customer", filter: "text" }, { key: "status", label: "State", filter: "choice", cell: (r) => <Badge tone={TONE[r.status]}>{r.status}</Badge> },
  { key: "total", label: "Total", filter: "number", align: "end", cell: (r) => money(r.total) }, { key: "day", label: "Day", filter: "date" },
];
const MONTHS = ["07", "08", "09", "10", "11", "12"].map((m, i) => ({ month: `2026-${m}`, web: [21000, 22000, 23500, 24000, 26000, 27500][i], shop: [14000, 13500, 13000, 12000, 11000, 10000][i], phone: [6000, 6200, 6000, 6400, 6200, 6500][i] }));

/** The parts from the top down. part is the page each belongs to. */
export function board(): { part: string; name: string; label: string; note: string; still?: true; draw: Child }[] {
  const table = createTable({ columns: COLUMNS, key: (r) => r.id, source: localSource(ROWS, COLUMNS), size: 5, sort: { key: "day", dir: "desc" } });
  table.setFilter("status", { in: ["paid", "open", "refunded"] });
  table.setFilter("total", { min: 100 });
  return [
    // it is a picture of a title: the page has one of its own
    { part: "page", name: "PageHead", label: "页面部件", note: "标题、返回、这一页能做的事。", still: true, draw: <PageHead title="Orders" tabTitle={false} actions={<Button kind="main">Export</Button>} /> },
    { part: "cards", name: "StatCard", label: "数字卡片", note: "一个数，和它比上次多了多少。", draw: <div class="d-stats"><StatCard label="Revenue" value={money(ROWS.reduce((n, r) => n + r.total, 0), true)} change={0.12} note="from last month" /><StatCard label="Orders" value={String(ROWS.length)} change={0.038} note="from last month" /><StatCard label="Refunds" value={String(ROWS.filter((r) => r.status === "refunded").length)} change={0.041} good="down" note="from last month" /></div> },
    { part: "charts", name: "AreaChart", label: "图表", note: "方向键能读数，也能展开成表格。", draw: <AreaChart label="Sales by channel" data={MONTHS} x="month" stacked series={[{ key: "web", label: "Web" }, { key: "shop", label: "Shop" }, { key: "phone", label: "Phone" }]} format={(n) => money(n, true)} height={170} /> },
    { part: "filters", name: "FilterChips", label: "筛选", note: "去掉一个条件，下面的表格跟着变。", draw: <FilterChips table={table} /> },
    { part: "table", name: "DataTable", label: "数据表格", note: "排序、翻页、筛选、选行都在里面，10 万行也能用。", draw: <DataTable table={table} label="Orders" filters="none" /> },
  ];
}
