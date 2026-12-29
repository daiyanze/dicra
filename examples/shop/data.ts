/** What the pages and the pretend server share: the rows, their columns, the addresses' answers. */
import { addDays, today, type DataColumn, type Tone } from "dicranum";
import type { Order } from "../table/rows";

export type { Order };
export const STATUS: Record<string, { label: string; tone?: Tone }> = {
  open: { label: "Open", tone: "warn" },
  paid: { label: "Paid", tone: "good" },
  shipped: { label: "Shipped" },
  refunded: { label: "Refunded", tone: "bad" },
};
/** How the server sorts and filters; the pages add how it looks. */
export const FIELDS: DataColumn<Order>[] = [
  { key: "id" },
  { key: "customer", filter: "text" },
  { key: "status", filter: "choice" },
  { key: "country", filter: "choice" },
  { key: "total", filter: "number" },
  { key: "items", filter: "number" },
  { key: "day", filter: "date" },
];

/** The made-up orders lie on 1,000 days: the server moves them so that the last is today. */
export const LAST = today(),
  FIRST = addDays(LAST, -999);

export interface Overview {
  revenue: number;
  orders: number;
  average: number;
  refunded: number;
  /** The same, as a part of the span of the same length before; null when there was nothing. */
  change: {
    revenue: number | null;
    orders: number | null;
    average: number | null;
    refunded: number | null;
  };
  days: { day: string; revenue: number; orders: number }[];
  months: { month: string; paid: number; shipped: number; open: number; refunded: number }[];
  countries: { country: string; revenue: number }[];
}
export interface ShopSettings {
  name: string;
  email: string;
  currency: string;
  tax: number;
  note: string;
  open: boolean;
  weekly: boolean;
}

export const money = (n: number, short = false) =>
  `$${n.toLocaleString("en-US", short ? { notation: "compact" } : { maximumFractionDigits: 2, minimumFractionDigits: n % 1 ? 2 : 0 })}`;
