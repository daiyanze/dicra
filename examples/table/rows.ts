/** Made-up orders, the same ones every time: enough of them to see what 100,000 rows do. */
export interface Order {
  id: number;
  customer: string;
  country: string;
  status: string;
  total: number;
  items: number;
  day: string;
  note: string | null;
}
const FIRST = [
    "Ada",
    "Bo",
    "Chen",
    "Dara",
    "Emil",
    "Fay",
    "Goro",
    "Hana",
    "Ines",
    "Jun",
    "Kai",
    "Lena",
    "Mio",
    "Nils",
    "Omar",
    "Pia",
  ],
  LAST = [
    "Abe",
    "Berg",
    "Costa",
    "Diaz",
    "Endo",
    "Frey",
    "Gupta",
    "Holm",
    "Ito",
    "Jansen",
    "Kim",
    "Lopez",
  ];
const COUNTRY = ["Japan", "Germany", "Brazil", "India", "Norway", "Spain", "Korea"],
  STATUS = ["paid", "paid", "paid", "shipped", "shipped", "open", "refunded"];

export function orders(n: number): Order[] {
  let seed = 7;
  const next = (k: number) => {
    // mulberry32
    let t = (seed = (seed + 0x6d2b79f5) | 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) % k;
  };
  const pick = <T>(list: T[]) => list[next(list.length)];
  return Array.from({ length: n }, (_, i) => ({
    id: i + 1,
    customer: `${pick(FIRST)} ${pick(LAST)}`,
    country: pick(COUNTRY),
    status: pick(STATUS),
    total: next(200000) / 100,
    items: 1 + next(12),
    day: new Date(Date.UTC(2024, 0, 1 + next(1000))).toISOString().slice(0, 10),
    note: next(5) ? null : "Leave at the door",
  }));
}
