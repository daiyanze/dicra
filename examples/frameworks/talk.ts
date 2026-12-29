/** What the four pages that ask the shop's data share: a script in place of a model, and what it says kept as a list of turns. */
import type { Order } from "./sample";
import { start } from "./sample";
import type { TableColumn } from "dicranum/react";
import type { SourceItem } from "dicranum";

export interface Turn {
  id: number;
  from: "user" | "assistant";
  /** What was asked, or the answer so far. */
  text: string;
  live: boolean;
  thought?: string;
  tool?: "running" | "done";
  rows?: Order[];
  sources?: SourceItem[];
  /** Asks whether to write to them; null while nobody has answered. */
  agreed?: boolean | null;
}
export const questions = ["Which orders are open?", "Sales by month"];
export const late: TableColumn<Order>[] = [
  { key: "id", label: "Number", align: "end" },
  { key: "customer", label: "Customer", filter: "text" },
  { key: "total", label: "Total", align: "end", cell: (r) => `$${r.total.toFixed(2)}` },
];
export const query = { table: "orders", where: { status: "open" } };
export interface Sales {
  month: string;
  sales: number;
}
export const salesOf = (code: string) => JSON.parse(code) as Sales[];

const open = start()
  .filter((r) => r.status === "open")
  .slice(0, 5);
const ANSWERS = {
  open: `**${open.length} orders** are open, and *all* of them are from this month [1].\n\nShall I write to these customers?`,
  sales: `Sales went up again [1]:\n\n\`\`\`chart\n[{"month":"Oct","sales":340},{"month":"Nov","sales":451},{"month":"Dec","sales":533}]\n\`\`\`\n\nDecember is not over yet.`,
};

/** read gives the turns as they are, write puts new ones in their place. pace: ms between two words. */
export function talk(read: () => readonly Turn[], write: (turns: Turn[]) => void, pace = 12) {
  let made = 0,
    run = 0;
  const wait = () => new Promise((ok) => setTimeout(ok, pace));
  const change = (id: number, to: Partial<Turn>) =>
    write(read().map((t) => (t.id === id ? { ...t, ...to } : t)));
  async function say(id: number, key: "text" | "thought", words: string, mine: number) {
    let said = "";
    for (const w of words.match(/\s*\S+/g)!) {
      await wait();
      if (run !== mine) return;
      change(id, { [key]: (said += w) });
    }
  }
  const stop = () => {
    run++;
    for (const t of read()) if (t.live) change(t.id, { live: false });
  };
  async function ask(question: string) {
    stop();
    const mine = run,
      id = made + 2;
    write([
      ...read(),
      { id: made + 1, from: "user", text: question, live: false },
      { id, from: "assistant", text: "", live: true },
    ]);
    made += 2;
    const sources = [{ title: "Orders", url: "/orders", note: "300 rows" }];
    if (/sales/i.test(question)) {
      change(id, { sources });
      await say(id, "text", ANSWERS.sales, mine);
    } else {
      await say(id, "thought", "Open means paid by nobody yet.", mine);
      if (run === mine) change(id, { tool: "running" });
      await wait();
      if (run === mine) change(id, { tool: "done", sources, rows: open });
      await say(id, "text", ANSWERS.open, mine);
      if (run === mine) change(id, { agreed: null });
    }
    if (run === mine) change(id, { live: false });
  }
  return { ask, stop, agree: (id: number, agreed: boolean) => change(id, { agreed }) };
}
