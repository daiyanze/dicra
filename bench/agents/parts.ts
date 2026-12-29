/**
 * Five more tasks, for the parts that a list with a page for a row does not use: fields that do more, a phone's screen, a tree, pictures, steps. As tasks.ts has them, but
 * each with its own text, its own pretend server and its own checks.
 */
import type { Net } from "dicranum";

/** What a check is given: the page, driven by judge.ts. js is run in the page, where t holds the tools. */
export interface Page {
  run: (js: string) => Promise<any>;
  until: (js: string) => Promise<boolean>;
  check: (what: string, ok: () => Promise<unknown>) => Promise<void>;
  open: (path: string) => Promise<void>;
  size: (width: number, height: number) => Promise<unknown>;
  /** A real key: "Enter", "ArrowDown". */
  key: (key: string) => Promise<unknown>;
  /** A real finger, from here to there. */
  finger: (from: [number, number], to: [number, number]) => Promise<void>;
}
export interface PartTask {
  id: string;
  prompt: string;
  use: (p: Page) => Promise<void>;
}

const J = JSON.stringify;
const FOLDERS: Record<
  string,
  { id: string; name: string; kind: "folder" | "file"; size: number }[]
> = {
  "": [
    { id: "reports", name: "Reports", kind: "folder", size: 0 },
    { id: "photos", name: "Photos", kind: "folder", size: 0 },
    { id: "readme", name: "readme.txt", kind: "file", size: 1200 },
  ],
  reports: [
    { id: "r-2025", name: "2025.pdf", kind: "file", size: 88000 },
    { id: "r-2026", name: "2026.pdf", kind: "file", size: 91000 },
  ],
  photos: [{ id: "p-front", name: "front.jpg", kind: "file", size: 420000 }],
};
let orders = Array.from({ length: 50 }, (_, i) => ({
  id: 50 - i,
  customer: ["Ada Abe", "Bo Berg", "Chen Costa", "Dara Diaz", "Emil Endo"][i % 5],
  total: 20 + ((i * 37) % 300),
  state: i % 3 ? "sent" : "open",
}));
/** Everything the five apps ask for. What was sent stands in globalThis.asked, for the checks. */
export const server: Net = {
  async fetch(address, init) {
    await new Promise((ok) => setTimeout(ok, 40));
    init?.signal?.throwIfAborted();
    const url = new URL(address, "http://x"),
      body = init?.body ? JSON.parse(String(init.body)) : null,
      way = `${init?.method ?? "GET"} ${url.pathname}`,
      no = (status: number, error: string) => Response.json({ error }, { status });
    ((globalThis as { asked?: unknown[] }).asked ??= []).push({ way, query: url.search, body });
    if (way === "POST /api/bookings") {
      if (body.day === "2027-01-01") return no(409, "We are closed on New Year's Day.");
      return Response.json({ number: "B-2041" });
    }
    if (way === "POST /api/sign-in")
      return body.password === "correct horse"
        ? Response.json({ sent: true })
        : no(401, "That is not the right password.");
    if (way === "POST /api/code")
      return body.code === "246810"
        ? Response.json({ name: "Ada" })
        : no(401, "That code is wrong.");
    if (way === "POST /api/start-page") return Response.json({ saved: true });
    if (way === "GET /api/orders") {
      const from = Number(url.searchParams.get("from") ?? 0);
      return Response.json({ rows: orders.slice(from, from + 20), total: orders.length });
    }
    const one = /^(GET|DELETE) \/api\/orders\/(\d+)$/.exec(way);
    if (one) {
      const order = orders.find((o) => o.id === Number(one[2]));
      if (!order) return no(404, "There is no such order.");
      if (one[1] === "DELETE") orders = orders.filter((o) => o !== order);
      return Response.json(order);
    }
    if (way === "GET /api/files")
      return Response.json(FOLDERS[url.searchParams.get("in") ?? ""] ?? []);
    const file = /^(POST|DELETE) \/api\/files\/(.+)$/.exec(way);
    if (file)
      for (const list of Object.values(FOLDERS)) {
        const i = list.findIndex((f) => f.id === file[2]);
        if (i < 0) continue;
        if (file[1] === "DELETE") return Response.json(list.splice(i, 1)[0]);
        if (!body.name) return no(400, "A file has a name.");
        list[i] = { ...list[i], name: body.name };
        return Response.json(list[i]);
      }
    return no(404, `Nothing at ${way}.`);
  },
};
const drawing = (colour: string) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600"><rect width="800" height="600" fill="${colour}"/></svg>`)}`;
export const product = {
  name: "Moss lamp",
  price: 89,
  rating: 4.3,
  photos: [
    { src: drawing("seagreen"), alt: "The lamp on a desk" },
    { src: drawing("olive"), alt: "The lamp from above" },
    { src: drawing("teal"), alt: "The lamp switched off" },
  ],
  sizes: ["Small", "Medium", "Large"],
  questions: [
    { question: "How is it cleaned?", answer: "With a dry cloth." },
    { question: "Which bulb does it take?", answer: "An E14 bulb of up to 6 watts." },
  ],
  reviews: Array.from({ length: 23 }, (_, i) => ({
    id: i + 1,
    by: `Reader ${i + 1}`,
    stars: 3 + (i % 3),
    text: `Review number ${i + 1}.`,
  })),
};

const head = (what: string) => `# Task

Write a small web app with dicranum. You know it only from AGENTS.md and the pages in agents/ it sends you to. Use the parts dicranum has for this; do not build your own where it has one.

${what}
`,
  foot = (more: string) => `
${more}

Write \`index.html\` and \`app.tsx\` in this folder, more files if you like. They are built with \`bun build index.html\` and checked with TypeScript, strict.
`,
  net = `The server is a pretend one: \`import { server } from "./data"\`, and call \`setPlatform({ net: server })\` before anything reads. What it refuses it answers with a status and \`{ error: string }\`.`;

export const PARTS: PartTask[] = [
  {
    id: "booking",
    prompt:
      head(`One page, with the heading "Book a table": a form.

- "Room": one of "Garden" (with the line "Outside, under a roof" beneath it) or "Cellar" (with "Quiet, no windows"), both in sight at once. Required.
- "Guests": a number from 1 to 8 with buttons for one more and one less; it starts at 2.
- "Day": a day, required, not before 2026-12-28. "Time": a time of day in steps of 15 minutes, required.
- "Budget for one": a span between two ends from 0 to 200, moved by its two ends; it starts from 40 to 120.
- "Names": the names of the guests, any words, added one by one and taken away one by one.
- "Tell me about news": on or off, off at first.
- The button "Book" sends POST /api/bookings with the body \`{ room: "garden" | "cellar", guests: number, day: string, time: string, budget: [number, number], names: string[], news: boolean }\`; numbers are numbers. The answer is \`{ number: string }\`.
- What the server refuses is said in the form, and what was filled in stays.
- After it went well the form is gone; in its place a message that stays says "Booked" and the number of the booking.`) +
      foot(net),
    async use({ run, until, check, open }) {
      await open("/");
      await check("the heading", () =>
        until(`document.querySelector("h1").textContent.trim() === "Book a table"`),
      );
      await check("an empty form is not sent", async () => {
        await run(`t.button("Book").click()`);
        return (
          (await until(
            `document.querySelector("[aria-invalid=true], [data-error-for]:not(:empty)")`,
          )) && !(await run("return !!globalThis.asked"))
        );
      });
      await check("Room: two radios, with a line each", async () => {
        await run(`t.radio("Garden").click()`);
        return run(
          `return t.text().includes("Outside, under a roof") && t.text().includes("Quiet, no windows")`,
        );
      });
      await check("Guests: from 2 to 3 with a button", async () => {
        const at = `t.field("Guests").value`;
        if ((await run(`return ${at}`)) !== "2") throw new Error("does not start at 2");
        const n = `[...t.field("Guests").parentElement.querySelectorAll("button")]`;
        await run(`${n}.at(-1).click()`);
        return until(`${at} === "3"`);
      });
      await check("Day and Time", () =>
        run(
          `t.type(t.field("Day"), "2027-01-01"); t.type(t.field("Time"), "19:30"); return t.field("Day").value === "2027-01-01" && t.field("Time").type === "time"`,
        ),
      );
      await check("Budget: two ends", async () => {
        const ends = `[...document.querySelectorAll("input[type=range]")]`;
        if ((await run(`return ${ends}.map((x) => x.value).join()`)) !== "40,120")
          throw new Error("does not start at 40 and 120");
        await run(`t.type(${ends}[1], "150")`);
        return true;
      });
      await check("Names: two added, one taken away", async () => {
        for (const n of ["Ada", "Bob", "Chen"])
          await run(
            `const f = t.field("Names"); t.type(f, ${J(n)}); f.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }))`,
          );
        await run(
          `[...document.querySelectorAll(".chip")].find((c) => c.textContent.includes("Bob")).querySelector("button").click()`,
        );
        return run(`return !t.text().includes("Bob") && t.text().includes("Ada")`);
      });
      await check("what the server refuses stands in the form, and the fields stay", async () => {
        await run(`t.button("Book").click()`);
        return (
          (await until(`t.text().includes("closed on New Year")`)) &&
          run(`return t.field("Guests").value === "3" && t.text().includes("Chen")`)
        );
      });
      await check("then it is booked, and the number is said", async () => {
        await run(`t.type(t.field("Day"), "2027-01-05"); t.button("Book").click()`);
        return until(
          `/booked/i.test(t.text()) && t.text().includes("B-2041") && !document.querySelector("form")`,
        );
      });
      await check("what was sent", async () => {
        const got = await run(`return globalThis.asked.at(-1).body`),
          want = {
            room: "garden",
            guests: 3,
            day: "2027-01-05",
            time: "19:30",
            budget: [40, 150],
            names: ["Ada", "Chen"],
            news: false,
          };
        for (const [k, v] of Object.entries(want))
          if (J(got[k]) !== J(v)) throw new Error(`${k} is ${J(got[k])}, not ${J(v)}`);
        return true;
      });
    },
  },
  {
    id: "signin",
    prompt:
      head(`One page that signs somebody in, in three steps. Over them stands where one is: "Password", "Code", "Start page", the present one marked.

1. "Email" and "Password", both required; the password can be shown and hidden. "Continue" sends POST /api/sign-in \`{ email, password }\`. A wrong password is said there.
2. "Code": six digits in one field made for that. When the sixth is in, it is sent without a button: POST /api/code \`{ code }\`. A wrong code is said on the page ("That code is wrong."), and another can be typed. The answer is \`{ name: string }\`.
3. The heading is "Welcome, <name>". Under it is a list of "News", "Orders", "Messages" and "Weather" whose order can be changed by dragging and with the keyboard. "Save" sends POST /api/start-page \`{ order: string[] }\`, such as \`["Orders", "News", "Messages", "Weather"]\`; then a short notice that goes by itself says "Saved".

In steps 1 and 2 the heading is "Sign in".`) + foot(net),
    async use({ run, until, check, open, key }) {
      await open("/");
      await check("the heading, and the first step marked", () =>
        until(
          `document.querySelector("h1").textContent.trim() === "Sign in" && document.querySelector("[aria-current=step]").textContent.includes("Password")`,
        ),
      );
      await check("the password is shown and hidden", async () => {
        const f = `t.field("Password")`;
        await run(`${f}.parentElement.querySelector("button").click()`);
        const shown = await until(`${f}.type === "text"`);
        await run(`${f}.parentElement.querySelector("button").click()`);
        return shown && until(`${f}.type === "password"`);
      });
      await check("a wrong password is said", async () => {
        await run(
          `t.type(t.field("Email"), "ada@example.com"); t.type(t.field("Password"), "x"); t.button("Continue").click()`,
        );
        return until(`t.text().includes("not the right password")`);
      });
      await check("the right one leads to the code", async () => {
        await run(`t.type(t.field("Password"), "correct horse"); t.button("Continue").click()`);
        return until(
          `document.querySelector("[aria-current=step]").textContent.includes("Code") && t.field("Code").autocomplete === "one-time-code"`,
        );
      });
      await check("a wrong code is said", async () => {
        await run(`t.type(t.field("Code"), "111111")`);
        return until(`t.text().includes("That code is wrong.")`);
      });
      await check("the right code leads on, without a button", async () => {
        await run(`t.type(t.field("Code"), "246810")`);
        return until(
          `document.querySelector("h1").textContent.trim() === "Welcome, Ada" && document.querySelector("[aria-current=step]").textContent.includes("Start page")`,
        );
      });
      await check("each code is sent once", async () => {
        const n = await run(
          `return globalThis.asked.filter((x) => x.way === "POST /api/code").length`,
        );
        if (n !== 2) throw new Error(`sent ${n} times`);
        return true;
      });
      await check("the order changes with the keyboard", async () => {
        const grip = `[...document.querySelectorAll("li button")].filter(t.seen)`;
        await run(`${grip}[0].focus()`);
        await key("ArrowDown");
        return until(`document.querySelectorAll(".sort > li")[0].textContent.includes("Orders")`);
      });
      await check("Save sends the order, and says so", async () => {
        await run(`t.button("Save").click()`);
        return (
          (await until(
            `document.querySelector(".toasts, .toast, [role=status]") && document.body.textContent.includes("Saved")`,
          )) &&
          (await run(`return globalThis.asked.at(-1).body.order.join()`)) ===
            "Orders,News,Messages,Weather"
        );
      });
    },
  },
  {
    id: "phone",
    prompt:
      head(`An app for a phone: two places at its foot, "Orders" (\`/\`) and "About" (\`/about\`), each with an icon (draw a small SVG), the present one marked.

- "Orders" is a list, twenty at first. More are loaded as one scrolls to its end, until all are there. Pulled down at its top it is read again. A row shows the customer, the state and the total ("$57").
- A row leads to \`/orders/<id>\`: at the top a bar with "Order <id>" as the heading and a way back to the orders. The page shows the customer, the state and the total.
- A row pushed aside shows "Delete", which takes the order away: DELETE /api/orders/<id>. The row goes from the list, and a short notice says "Order <id> deleted".
- Above the list is a button "Filter". It brings up a sheet from the foot of the screen, "Filter", with one choice of "All", "Open" and "Sent", all in sight. It takes effect at once on the orders that are loaded; the sheet has a button "Done".
- The page of an order has a button "More", which brings up a few things to choose from the foot: "Call" and "Delete". "Delete" deletes the order and goes back to the orders; "Call" shows the notice "Calling <customer>".
- "About" has the heading "About" and the sentence "Made for a test."

\`GET /api/orders?from=0\` answers \`{ rows: Order[]; total: number }\`, twenty rows from the one numbered \`from\` on. \`GET /api/orders/<id>\` answers one. \`interface Order { id: number; customer: string; total: number; state: "open" | "sent" }\``) +
      foot(net),
    async use({ run, until, check, open, size, finger }) {
      await size(390, 780);
      await open("/");
      const rows = `[...document.querySelectorAll("li")].filter((l) => l.querySelector('a[href^="/orders/"]'))`,
        id =
          (await until(`${rows}.length >= 20`)) &&
          (await run(`return ${rows}[0].querySelector("a[href]").getAttribute("href")`));
      await check(
        "the list shows orders",
        async () =>
          id === "/orders/50" &&
          run(
            `return ${rows}[0].textContent.includes("Ada Abe") && ${rows}[0].textContent.includes("$20")`,
          ),
      );
      await check("two places at the foot, one marked", () =>
        run(
          `const n = [...document.querySelectorAll("nav a[href]")].filter(t.seen); return n.length === 2 && n[0].getAttribute("aria-current") === "page" && !!n[0].querySelector("svg")`,
        ),
      );
      await check("more come at the end, until all are there", async () => {
        for (let i = 0; i < 12; i++) {
          await run(`${rows}.at(-1).scrollIntoView({ block: "end" })`);
          await Bun.sleep(120);
        }
        const n = await run(`return ${rows}.length`);
        if (n !== 50) throw new Error(`${n} of 50`);
        return true;
      });
      await check("pulled down it is read again", async () => {
        await run(
          `for (const e of document.querySelectorAll("*")) if (e.scrollTop) e.scrollTo({ top: 0, behavior: "instant" }); globalThis.asked.length = 0`,
        );
        await Bun.sleep(100);
        const y = await run(`return Math.max(60, ${rows}[0].getBoundingClientRect().top + 10)`);
        await finger([150, y], [150, y + 220]);
        return until(`globalThis.asked.some((x) => x.way === "GET /api/orders")`);
      });
      await Bun.sleep(400);
      await check("a row pushed aside shows Delete, and it deletes", async () => {
        await until(`${rows}.length >= 20`);
        const [x, y] = await run(
          `const b = ${rows}[1].getBoundingClientRect(); return [b.right - 40, b.top + b.height / 2]`,
        );
        await finger([x, y], [x - 170, y]);
        if (!(await until(`${rows}[1].scrollLeft > 40`))) throw new Error("it is not pushed aside");
        await run(
          `[...${rows}[1].querySelectorAll("button")].find((b) => t.name(b) === "Delete").click()`,
        );
        return until(
          `!document.querySelector('a[href="/orders/49"]') && document.body.textContent.includes("Order 49 deleted")`,
        );
      });
      await check("the filter, in a sheet", async () => {
        await run(`t.button("Filter").click()`);
        if (!(await until(`document.querySelector("dialog[open]")`))) return false;
        await run(`t.radio("Open").click()`);
        const ok = await until(
          `${rows}.length > 0 && ${rows}.every((r) => /open/i.test(r.textContent))`,
        );
        await run(`t.button("Done", document.querySelector("dialog[open]")).click()`);
        return ok && until(`!document.querySelector("dialog[open]")`);
      });
      await check("the page of an order", async () => {
        await run(`document.querySelector('a[href="/orders/50"]').click()`);
        return until(
          `location.pathname === "/orders/50" && document.querySelector("h1").textContent.trim() === "Order 50" && t.text().includes("Ada Abe") && t.text().includes("$20")`,
        );
      });
      await check("a way back in its bar", () =>
        run(
          `return !!document.querySelector('a[href="/"]:not(nav a), a[href="/orders"], .navbar button')`,
        ),
      );
      await check("More: Call", async () => {
        await run(`t.button("More").click()`);
        if (!(await until(`document.querySelector("dialog[open]")`))) return false;
        await run(`t.button("Call", document.querySelector("dialog[open]")).click()`);
        return until(`document.body.textContent.includes("Calling Ada Abe")`);
      });
      await check("More: Delete goes back to the orders, without it", async () => {
        await until(`!document.querySelector("dialog[open]")`);
        await run(`t.button("More").click()`);
        await until(`document.querySelector("dialog[open]")`);
        await run(`t.button("Delete", document.querySelector("dialog[open]")).click()`);
        // a page may ask first
        await Bun.sleep(300);
        await run(
          `const d = document.querySelector("dialog[open]"); if (d) t.button("Delete", d)?.click()`,
        );
        return until(
          `location.pathname === "/" && ${rows}.length > 5 && !document.querySelector('a[href="/orders/50"]')`,
        );
      });
      await check("About", async () => {
        await run(`document.querySelector('nav a[href="/about"]').click()`);
        return until(
          `document.querySelector("h1").textContent.trim() === "About" && t.text().includes("Made for a test.") && document.querySelector('nav a[href="/about"]').getAttribute("aria-current") === "page"`,
        );
      });
      await check("nothing is wider than the phone", () =>
        run(`return document.documentElement.scrollWidth <= innerWidth`),
      );
    },
  },
  {
    id: "files",
    prompt:
      head(`One page, with the heading "Files", in two parts side by side with a line between them that can be moved.

- At the start: the files and folders as a tree that opens and shuts. What is in a folder is read when it is opened: \`GET /api/files\` answers what is at the top, \`GET /api/files?in=<id>\` what is in a folder, each a list of \`interface Item { id: string; name: string; kind: "folder" | "file"; size: number }\`.
- At the end: the file that is chosen in the tree, its name as a heading of the second level and its size as "88 KB" (1 KB is 1000 bytes, rounded). When none is chosen: "No file chosen" and, beneath it, "Choose one in the tree."
- A chosen file has a button "More" with a menu: "Rename", "Copy name", a line, "Delete".
- "Rename" opens a dialog with the field "Name", filled in, required, and the button "Save": POST /api/files/<id> \`{ name }\` answers the changed item. The dialog closes; the new name stands on the page and in the tree.
- "Copy name" puts the name on the clipboard and shows the notice "Copied".
- "Delete" asks first; the button that says yes is "Delete". Then DELETE /api/files/<id>; the file goes from the tree, and none is chosen.`) +
      foot(net),
    async use({ run, until, check, open }) {
      const row = (name: string) =>
          `[...document.querySelectorAll("[role=treeitem]")].filter(t.seen).find((r) => t.name(r) === ${J(name)})`,
        press = (name: string) =>
          run(
            `const r = ${row(name)}; r.querySelector(r.hasAttribute("aria-expanded") ? ".tree-turn" : ".tree-row").click()`,
          ),
        dialog = `document.querySelector("dialog[open]")`,
        menu = async (what: string) => {
          await run(`t.button("More").click()`);
          await until(`[...document.querySelectorAll("[role=menuitem]")].some(t.seen)`);
          await run(
            `[...document.querySelectorAll("[role=menuitem]")].filter(t.seen).find((m) => m.textContent.trim() === ${J(what)}).click()`,
          );
        };
      await open("/");
      await check("the top of the tree", () =>
        until(
          `document.querySelector("h1").textContent.trim() === "Files" && ${row("Reports")} && ${row("readme.txt")}`,
        ),
      );
      await check("a line that moves", () =>
        run(`return !!document.querySelector("[role=separator][tabindex]")`),
      );
      await check("none chosen", () =>
        run(
          `return t.text().includes("No file chosen") && t.text().includes("Choose one in the tree.")`,
        ),
      );
      await check("a folder is read when it is opened", async () => {
        const before = await run(
          `return globalThis.asked.filter((x) => x.query.includes("in=")).length`,
        );
        await press("Reports");
        return before === 0 && until(`${row("2025.pdf")}`);
      });
      await check("a chosen file is shown", async () => {
        await press("2025.pdf");
        return until(
          `document.querySelector("h2").textContent.trim() === "2025.pdf" && t.text().includes("88 KB")`,
        );
      });
      await check("Rename, with what it was in the field", async () => {
        await menu("Rename");
        if (!(await until(`${dialog} && t.field("Name").value === "2025.pdf"`))) return false;
        await run(`t.type(t.field("Name"), "last year.pdf"); t.button("Save", ${dialog}).click()`);
        return until(
          `!${dialog} && document.querySelector("h2").textContent.trim() === "last year.pdf" && ${row("last year.pdf")}`,
        );
      });
      await check("an empty name is not taken", async () => {
        await menu("Rename");
        await until(dialog);
        await run(`t.type(t.field("Name"), ""); t.button("Save", ${dialog}).click()`);
        const ok = await until(`${dialog}.querySelector("[aria-invalid=true]")`);
        await run(`${dialog}.dispatchEvent(new Event("cancel", { cancelable: true }))`);
        return ok && until(`!${dialog}`);
      });
      await check("Copy name", async () => {
        await run(
          `Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: async (x) => { globalThis.copied = x; } } })`,
        );
        await menu("Copy name");
        return until(
          `globalThis.copied === "last year.pdf" && document.body.textContent.includes("Copied")`,
        );
      });
      await check("Delete asks, and then it is gone", async () => {
        await menu("Delete");
        if (!(await until(dialog))) return false;
        if (!(await run(`return !!${row("last year.pdf")}`)))
          throw new Error("gone before the answer");
        await run(`t.button("Delete", ${dialog}).click()`);
        return until(
          `!${row("last year.pdf")} && ${row("2026.pdf")} && t.text().includes("No file chosen")`,
        );
      });
    },
  },
  {
    id: "product",
    prompt:
      head(`One page for a thing in a shop. \`import { product } from "./data"\` gives it: \`{ name: string; price: number; rating: number; photos: { src: string; alt: string }[]; sizes: string[]; questions: { question: string; answer: string }[]; reviews: { id: number; by: string; stars: number; text: string }[] }\`.

- Its name is the heading; its price "$89" and its rating as stars.
- Its photos stand side by side, one on show at a time, to push through and with buttons. A photo that is pressed is shown over the whole screen, that one first.
- "Size": one of the three sizes, all in sight in one row, "Medium" at first. The button "Add to basket" shows the notice "Medium added", with the size that is chosen.
- The questions: each opens and shuts to show its answer, one at a time.
- "Reviews": five on a page, each with who wrote it, the stars and the text, with the numbers of the pages under them.`) +
      foot("Everything is at hand; there is no server."),
    async use({ run, until, check, open }) {
      await open("/");
      await check("name, price and stars", () =>
        until(
          `document.querySelector("h1").textContent.trim() === "Moss lamp" && t.text().includes("$89") && [...document.querySelectorAll("[role=img][aria-label]")].some((e) => e.getAttribute("aria-label").includes("4.3"))`,
        ),
      );
      const row = `document.querySelector("[aria-roledescription=carousel] .slides-row")`;
      await check("the photos move with a button", async () => {
        await run(
          `const c = document.querySelector("[aria-roledescription=carousel]"); [...c.querySelectorAll("button")].filter(t.seen).at(-1).click()`,
        );
        return until(`${row}.scrollLeft > 100`);
      });
      await check("a photo pressed fills the screen, that one first", async () => {
        await Bun.sleep(300);
        await run(
          `document.querySelector('[aria-roledescription=carousel] img[alt="The lamp from above"]').click()`,
        );
        const ok = await until(
          `(() => { const i = document.querySelector('dialog[open] img[alt="The lamp from above"]').getBoundingClientRect(); return i.left >= 0 && i.right <= innerWidth + 1 && i.width > 100; })()`,
        );
        await run(
          `document.querySelector("dialog[open]").dispatchEvent(new Event("cancel", { cancelable: true }))`,
        );
        return ok && until(`!document.querySelector("dialog[open]")`);
      });
      await check("Size: Medium, then Large", async () => {
        if (!(await run(`return t.radio("Medium").checked`)))
          throw new Error("not Medium at first");
        await run(`t.button("Add to basket").click()`);
        if (!(await until(`document.body.textContent.includes("Medium added")`))) return false;
        await run(`t.radio("Large").click(); t.button("Add to basket").click()`);
        return until(`document.body.textContent.includes("Large added")`);
      });
      await check("the questions, one at a time", async () => {
        const answer = (a: string) =>
          `[...document.querySelectorAll("main *, body *")].some((e) => !e.children.length && e.textContent.includes(${J(a)}) && t.open(e))`;
        await run(`t.press("How is it cleaned?")`);
        const first = await until(answer("With a dry cloth."));
        await run(`t.press("Which bulb does it take?")`);
        return (
          first && (await until(answer("E14 bulb"))) && until(`!${answer("With a dry cloth.")}`)
        );
      });
      await check("five reviews on a page", async () => {
        const has = (n: number) => `/Review number ${n}\\./.test(t.text())`;
        if (!(await run(`return ${has(1)} && ${has(5)} && !${has(6)}`))) return false;
        await run(
          `[...document.querySelectorAll("nav button, nav a")].filter(t.seen).find((b) => b.textContent.trim() === "2" || t.name(b) === "2").click()`,
        );
        return until(`${has(6)} && ${has(10)} && !${has(1)} && !${has(11)}`);
      });
      await check("each review has its stars", () =>
        run(`return document.querySelectorAll("[role=img][aria-label]").length >= 6`),
      );
    },
  },
];
