/**
 * Six tasks for a coding agent that has read AGENTS.md, what it needs of agents/, and nothing else: a list with filters and a page for one of its rows, each with something
 * more. Five for other parts are in parts.ts. bun bench/agents/tasks.ts 2 writes out/<task>-<n>/TASK.md for two agents each; bun bench/agents/judge.ts looks at what they wrote.
 */
import { join } from "node:path";
import { customers, events, invoices, products, sensors, tickets } from "./data";
import { PARTS } from "./parts";

export interface Task {
  id: string;
  what: string;
  /** The type of a row, as the agent reads it. */
  type: string;
  rows: readonly Record<string, unknown>[];
  remote: boolean;
  /** Label of the column, field, kind of filter. The first one leads to the page of the row. */
  columns: [label: string, key: string, filter: "text" | "number" | "choice" | "date"][];
  /** More, on the list and on the page of a row. */
  more: string[];
}
export const TASKS: Task[] = [
  {
    id: "customers",
    what: "customer",
    type: "interface Customer { id: number; name: string; email: string; plan: string; seats: number; since: string; country: string }",
    rows: customers,
    remote: false,
    columns: [
      ["Name", "name", "text"],
      ["Plan", "plan", "choice"],
      ["Seats", "seats", "number"],
      ["Since", "since", "date"],
    ],
    more: [],
  },
  {
    id: "events",
    what: "event",
    type: "interface Event { id: number; message: string; service: string; level: string; took: number; day: string }",
    rows: events,
    remote: true,
    columns: [
      ["Message", "message", "text"],
      ["Service", "service", "choice"],
      ["Level", "level", "choice"],
      ["Took", "took", "number"],
      ["Day", "day", "date"],
    ],
    more: [
      "The level stands in a coloured label: warning and error look different from info.",
      "The list begins with the newest day.",
    ],
  },
  {
    id: "products",
    what: "product",
    type: "interface Product { id: number; name: string; category: string; price: number; state: string }",
    rows: products,
    remote: true,
    columns: [
      ["Name", "name", "text"],
      ["Category", "category", "choice"],
      ["Price", "price", "number"],
      ["State", "state", "choice"],
    ],
    more: [
      'Rows of the list can be picked. A button "Archive" archives the picked ones with POST /api/products/archive and the body { ids: number[] }; it asks first, and the button that says yes is "Archive" too. Afterwards the list shows their new state, "archived", without a reload of the page.',
    ],
  },
  {
    id: "invoices",
    what: "invoice",
    type: "interface Invoice { id: number; number: string; client: string; amount: number; due: string; state: string; note: string }",
    rows: invoices,
    remote: true,
    columns: [
      ["Number", "number", "text"],
      ["Client", "client", "text"],
      ["Amount", "amount", "number"],
      ["Due", "due", "date"],
      ["State", "state", "choice"],
    ],
    more: [
      'The page of an invoice has a form with the fields "Due" (a day, required) and "Note" (several lines) and a button "Save". It sends POST /api/invoices/<id> with the body { due, note }; the answer is the changed invoice. The details on the page, and the list when one goes back to it, show the new values. What the server refuses is said in the form.',
    ],
  },
  {
    id: "sensors",
    what: "sensor",
    type: "interface Sensor { id: number; name: string; place: string; battery: number; day: string }",
    rows: sensors,
    remote: false,
    columns: [
      ["Name", "name", "text"],
      ["Place", "place", "choice"],
      ["Battery", "battery", "number"],
      ["Day", "day", "date"],
    ],
    more: [
      "The page of a sensor has a line chart of its temperature. data.ts exports readings(id: number): { day: string; value: number | null }[], oldest first; null means the sensor was off.",
    ],
  },
  {
    id: "tickets",
    what: "ticket",
    type: "interface Ticket { id: number; subject: string; state: string; opened: string; replies: number; customer: string }",
    rows: tickets,
    remote: true,
    columns: [
      ["Subject", "subject", "text"],
      ["State", "state", "choice"],
      ["Opened", "opened", "date"],
      ["Replies", "replies", "number"],
    ],
    more: [
      "The filters stand above the table, not in its header, and the ones that are on are listed with a way to take each off.",
      "In a narrow window each row of the list is a card.",
      'The page of a ticket has two tabs, "Details" with its fields and "History" with the sentence "Nothing has happened yet."',
    ],
  },
];

export const prompt = (t: Task) => `# Task

Write a small web app with dicranum. You know it only from AGENTS.md and the pages in agents/ it sends you to.

The app shows ${t.id}. ${t.type}

- \`/${t.id}\` lists them in a table with the columns ${t.columns.map(([label, key, kind]) => `"${label}" (${key}, filter: ${{ text: "words", number: "from a number to a number", choice: "one or more of its values", date: "from a day to a day" }[kind]})`).join(", ")}. Each column can be sorted and filtered. \`/\` shows the same list.
- Order, page and filters are in the address: a reload shows the same view.
- The first column is a link to \`/${t.id}/<id>\`, the page of one ${t.what}. Its heading is the ${t.columns[0][1]}, and it shows every field but the id, days as they are ("2026-12-05"). It has a link back to the list, and the browser's Back shows the list as it was left.
- An address with an id that does not exist shows a page with the heading "Not found".
- The app has a frame with a link to the list.
${t.more.map((m) => `- ${m}`).join("\n")}${t.more.length ? "\n" : ""}
${t.remote ? `The rows are on a server: \`GET /api/${t.id}\` answers as agents/table.md says a table's server does, \`GET /api/${t.id}/<id>\` one row, or 404 with \`{ error }\`. There is no real one: \`import { server } from "./data"\`, and call \`setPlatform({ net: server })\` before anything reads.` : `The rows are at hand: \`import { ${t.id} } from "./data"\` gives an array of them.`}

Write \`index.html\` and \`app.tsx\` in this folder, more files if you like. They are built with \`bun build index.html\` and checked with TypeScript, strict.
`;

if (import.meta.main) {
  for (const t of TASKS)
    for (let n = 1; n <= Number(process.argv[2] ?? 1); n++) {
      const out = join(import.meta.dir, "out", `${t.id}-${n}`);
      await Bun.write(join(out, "TASK.md"), prompt(t));
      await Bun.write(
        join(out, "data.ts"),
        `export { ${t.id}${t.id === "sensors" ? ", readings" : ""}${t.remote ? ", server" : ""} } from "../../data";\n`,
      );
      console.log(out);
    }
  for (const t of PARTS)
    for (let n = 1; n <= Number(process.argv[2] ?? 1); n++) {
      const out = join(import.meta.dir, "out", `${t.id}-${n}`);
      await Bun.write(join(out, "TASK.md"), t.prompt);
      await Bun.write(
        join(out, "data.ts"),
        `export { ${t.id === "product" ? "product" : "server"} } from "../../parts";\n`,
      );
      console.log(out);
    }
}
