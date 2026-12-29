/** The orders that the examples of the site are about. */
import { Badge, type Column } from "dicranum";
import { orders, type Order } from "../examples/table/rows";
import { t } from "./lang";

const TONE = { paid: "good", open: "warn", refunded: "bad" } as Record<
  string,
  "good" | "warn" | "bad" | undefined
>;
export const money = (n: number, short = false) =>
  n.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    ...(short ? { notation: "compact", maximumFractionDigits: 1 } : { minimumFractionDigits: 2 }),
  });
export const ROWS = orders(500);
/** The states of an order as the first page says them. */
export const STATUS: Record<string, string> = {
  paid: t("已付款", "paid"),
  shipped: t("已发货", "shipped"),
  open: t("待付款", "open"),
  refunded: t("已退款", "refunded"),
};
export const COLUMNS: Column<Order>[] = [
  { key: "customer", label: "Customer", filter: "text" },
  {
    key: "status",
    label: "State",
    filter: "choice",
    cell: (r) => <Badge tone={TONE[r.status]}>{r.status}</Badge>,
  },
  { key: "total", label: "Total", filter: "number", align: "end", cell: (r) => money(r.total) },
  { key: "day", label: "Day", filter: "date" },
];
/** The same in the language of the site, for the first page. The examples of the components are in English, as their code is. */
export const HOME_COLUMNS: Column<Order>[] = [
  { ...COLUMNS[0], label: t("客户", "Customer") },
  {
    ...COLUMNS[1],
    label: t("状态", "State"),
    cell: (r) => <Badge tone={TONE[r.status]}>{STATUS[r.status]}</Badge>,
  },
  { ...COLUMNS[2], label: t("金额", "Total") },
  { ...COLUMNS[3], label: t("日期", "Day") },
];
