/**
 * Looks at what the agents wrote in out/ (tasks.ts): it is checked by TypeScript, built, opened in Chrome and used as the task says.
 * bun bench/agents/judge.ts [folder ...]. Right is: every check passes. CHROME names another browser.
 */
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { PARTS, type PartTask } from "./parts";
import { TASKS, type Task } from "./tasks";

const here = import.meta.dir,
  out = join(here, "out"),
  want = process.argv.slice(2),
  taskOf = (folder: string) =>
    [...TASKS, ...PARTS].find((t) => folder.replace(/-\d+$/, "") === t.id);
const folders = readdirSync(out)
  .filter((f) => /-\d+$/.test(f) && taskOf(f) && (!want.length || want.includes(f)))
  .sort();
const tsc = await new Response(
  Bun.spawn(["bun", "x", "tsc", "--noEmit", "-p", here], {
    cwd: join(here, "../.."),
    stdout: "pipe",
  }).stdout,
).text();

const chrome = Bun.spawn(
  [
    process.env.CHROME ?? "google-chrome",
    "--headless=new",
    "--no-sandbox",
    "--disable-gpu",
    "--no-first-run",
    `--user-data-dir=/tmp/judge-${Date.now()}`,
    "--remote-debugging-port=0",
    "about:blank",
  ],
  { stdout: "ignore", stderr: "pipe" },
);
let log = "",
  ws = "";
for await (const x of chrome.stderr) {
  log += new TextDecoder().decode(x);
  const m = /ws:\/\/\S+/.exec(log);
  if (m) {
    ws = m[0];
    break;
  }
}
const base = `http://${new URL(ws).host}`;

/** What the checks use, in the page. */
const TOOLS = `(() => {
  const say = (n) => typeof n === "number" ? [String(n), n.toLocaleString("en-US"), n.toFixed(2), n.toLocaleString("en-US", { minimumFractionDigits: 2 })] : [String(n)];
  const seen = (e) => e.getClientRects().length > 0;
  const name = (e) => (e.getAttribute("aria-label") || (e.getAttribute("aria-labelledby") || "").split(" ").map((i) => document.getElementById(i)?.textContent || "").join(" ").trim() || [...(e.labels || [])].map((l) => l.textContent).join(" ") || e.textContent).replace(/ *\\*$/, "").trim();
  const field = (label, end) => { const re = new RegExp("^(filter )?" + label + (end ? ".*" + end : "") + "$", "i"); return [...document.querySelectorAll("input")].filter(seen).find((f) => re.test(name(f))) ; };
  return { seen, name, field,
    type(f, v) { f.focus(); f.value = v; f.dispatchEvent(new Event("input", { bubbles: true })); f.dispatchEvent(new Event("change", { bubbles: true })); },
    rows: () => [...document.querySelectorAll(".tbl-box>table>tbody>tr")].filter((r) => r.querySelector("a[href]")),
    count: () => document.querySelector(".tbl-bar")?.textContent ?? "",
    button: (text, box = document) => [...box.querySelectorAll("button")].filter(seen).find((b) => name(b).toLowerCase() === text.toLowerCase()),
    choose: (label) => [...document.querySelectorAll("button.fld-btn")].filter(seen).find((b) => name(b).toLowerCase().replace(/^filter /, "").startsWith(label.toLowerCase())),
    radio: (label) => [...document.querySelectorAll("input[type=radio], [role=radio]")].find((f) => name(f).toLowerCase().startsWith(label.toLowerCase())),
    text: () => document.body.textContent,
    press: (text) => [...document.querySelectorAll("summary, button")].filter(seen).find((e) => e.textContent.includes(text)).click(),
    open: (e) => seen(e) && e.checkVisibility() && !e.closest("details:not([open])"),
    holds: (v) => say(v).some((s) => document.querySelector("main").textContent.toLowerCase().includes(s.toLowerCase())),
    go(path) { const a = document.createElement("a"); a.href = path; document.querySelector("main").append(a); a.click(); a.remove(); },
  }; })()`;

async function judge(folder: string, task: Task | PartTask) {
  const bad: string[] = [],
    dir = join(out, folder),
    errors = tsc.split("\n").filter((l) => l.startsWith(`bench/agents/out/${folder}/`));
  if (errors.length) bad.push(`TypeScript: ${errors.join(" | ")}`);
  for (const f of readdirSync(dir))
    if (
      /\.(tsx?|css|html)$/.test(f) &&
      /#[0-9a-f]{3,8}\b["';) ]|\brgba?\(/i.test(await Bun.file(join(dir, f)).text())
    )
      bad.push(`a colour of its own in ${f}`);
  const built = await Bun.build({
    entrypoints: [join(dir, "index.html")],
    publicPath: "/",
    throw: false,
  });
  if (!built.success) return [...bad, `does not build: ${built.logs.join(" | ").slice(0, 300)}`];
  const files = new Map(built.outputs.map((f) => [new URL(f.path, "http://x/").pathname, f])),
    page = built.outputs.find((f) => f.path.endsWith(".html"))!;
  const server = Bun.serve({
      port: 0,
      fetch: (r) => {
        const f = files.get(new URL(r.url).pathname) ?? page;
        return new Response(f, { headers: { "content-type": f.type } });
      },
    }),
    at = `http://localhost:${server.port}`;

  const tab = (await (await fetch(`${base}/json/new?about:blank`, { method: "PUT" })).json()) as {
      id: string;
      webSocketDebuggerUrl: string;
    },
    socket = new WebSocket(tab.webSocketDebuggerUrl);
  await new Promise((ok) => (socket.onopen = ok));
  const waits = new Map<number, (v: unknown) => void>(),
    said: string[] = [];
  let id = 0;
  socket.onmessage = (e) => {
    const m = JSON.parse(String(e.data));
    if (m.id) waits.get(m.id)?.(m);
    else if (m.method === "Runtime.exceptionThrown")
      said.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text);
    else if (
      m.method === "Runtime.consoleAPICalled" &&
      ["error", "warning"].includes(m.params.type)
    )
      said.push(
        m.params.args
          .map((a: { value?: string; description?: string }) => a.value ?? a.description)
          .join(" "),
      );
  };
  const send = (method: string, params = {}) =>
    new Promise<any>((ok) => {
      waits.set(++id, ok);
      socket.send(JSON.stringify({ id, method, params }));
    });
  const run = async (js: string) => {
    const r = await send("Runtime.evaluate", {
      expression: `(async () => { const t = window.T ??= ${TOOLS}; ${js} })()`,
      awaitPromise: true,
      returnByValue: true,
    });
    if (r.result?.exceptionDetails)
      throw new Error(r.result.exceptionDetails.exception?.description?.split("\n")[0]);
    return r.result?.result?.value;
  };
  /** True as soon as it is, false after three seconds. */
  const until = async (js: string) => {
    for (let i = 0; i < 60; i++) {
      try {
        if (await run(`return ${js}`)) return true;
      } catch {
        /* not there yet */
      }
      await Bun.sleep(50);
    }
    return false;
  };
  const check = async (what: string, ok: () => Promise<unknown>) => {
    try {
      if (!(await ok())) bad.push(what);
    } catch (e) {
      bad.push(`${what}: ${e instanceof Error ? e.message : e}`);
    }
  };
  const open = async (path: string) => {
    await send("Page.navigate", { url: at + path });
    await Bun.sleep(200);
  };
  const counts = (n: number) =>
    until(
      `(() => { const s = t.count(); return s.includes(${JSON.stringify(n.toLocaleString("en-US"))}) || ${n} === 0 && /^0|no /i.test(s); })()`,
    );
  await send("Runtime.enable");
  await send("Page.enable");
  await send("Emulation.setDeviceMetricsOverride", {
    width: 1240,
    height: 900,
    deviceScaleFactor: 1,
    mobile: false,
  });

  const done = async () => {
    const loud = [...new Set(said)].filter((s) => !/favicon|404/.test(s));
    if (loud.length) bad.push(`said in the console: ${loud.join(" | ").slice(0, 300)}`);
    socket.close();
    await fetch(`${base}/json/close/${tab.id}`);
    server.stop(true);
    return bad;
  };
  if ("use" in task) {
    const touch = (type: string, ...at: [number, number][]) =>
      send("Input.dispatchTouchEvent", { type, touchPoints: at.map(([x, y]) => ({ x, y })) });
    await task.use({
      run,
      until,
      check,
      open,
      size: (width, height) =>
        send("Emulation.setDeviceMetricsOverride", {
          width,
          height,
          deviceScaleFactor: 1,
          mobile: false,
        }),
      key: async (key) => {
        const code = { ArrowDown: 40, ArrowUp: 38, Enter: 13, Escape: 27 }[key];
        for (const type of ["keyDown", "keyUp"])
          await send("Input.dispatchKeyEvent", {
            type,
            key,
            code: key,
            windowsVirtualKeyCode: code,
          });
      },
      finger: async (from, to) => {
        await touch("touchStart", from);
        for (let i = 1; i <= 8; i++) {
          await touch("touchMove", [
            from[0] + ((to[0] - from[0]) * i) / 8,
            from[1] + ((to[1] - from[1]) * i) / 8,
          ]);
          await Bun.sleep(16);
        }
        await touch("touchEnd");
      },
    });
    return done();
  }
  const t = task,
    list = `/${t.id}`,
    [first, key] = t.columns[0],
    J = JSON.stringify,
    all = t.rows;
  await open(list);
  await check("the list shows its rows", () => counts(all.length));
  for (const [label] of t.columns)
    await check(`a column "${label}" that sorts`, () =>
      run(`return !!t.button(${J(label)}, document.querySelector(".tbl-box thead"))`),
    );
  // sorting, by the column of numbers
  const number = t.columns.find((c) => c[2] === "number")!,
    low = Math.min(...all.map((r) => r[number[1]] as number)),
    high = Math.max(...all.map((r) => r[number[1]] as number));
  await check(`sorting by ${number[0]}`, async () => {
    const ids = async () =>
      (await run(
        `return t.rows()[0].querySelector("a[href^='${list}/']").getAttribute("href").split("/").pop()`,
      )) as string;
    const values: unknown[] = [];
    for (let i = 0; i < 2; i++) {
      await run(`t.button(${J(number[0])}, document.querySelector(".tbl-box thead")).click()`);
      await Bun.sleep(250);
      const at = await ids();
      values.push(all.find((r) => String(r.id) === at)![number[1]]);
    }
    return values.includes(low) && values.includes(high);
  });
  // filters: words, one value, numbers; each narrows what the ones before left
  const word = String(all[3][key]).split(" ")[0],
    choice = t.columns.find((c) => c[2] === "choice")!,
    value = String(
      all.find((r) => String(r[key]).toLowerCase().includes(word.toLowerCase()))![choice[1]],
    ),
    least = Math.round((low + high) / 4);
  let left = all.filter((r) => String(r[key]).toLowerCase().includes(word.toLowerCase()));
  await check(`filter ${first} by "${word}"`, async () => {
    await run(`t.type(t.field(${J(first)}), ${J(word)})`);
    return counts(left.length);
  });
  left = left.filter((r) => r[choice[1]] === value);
  await check(`filter ${choice[0]} by "${value}"`, async () => {
    await run(`t.choose(${J(choice[0])}).click()`);
    await until(`[...document.querySelectorAll("[role=option]")].some(t.seen)`);
    await run(
      `[...document.querySelectorAll("[role=option]")].filter(t.seen).find((o) => o.textContent.trim().toLowerCase().startsWith(${J(value.toLowerCase())})).click(); document.activeElement.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }))`,
    );
    return counts(left.length);
  });
  left = left.filter((r) => (r[number[1]] as number) >= least);
  await check(`filter ${number[0]} from ${least}`, async () => {
    await run(`t.type(t.field(${J(number[0])}, "(min|from|least)"), ${J(String(least))})`);
    return counts(left.length);
  });
  if (t.id === "tickets")
    await check("the filters that are on are listed, and one can be taken off", async () => {
      const n = await run(
        `return document.querySelectorAll(".chips button:not(.chips-all)").length`,
      );
      return n === 3 && (await run(`return !t.field(${J(first)}).closest("thead")`));
    });
  await check("a reload shows the same view", async () => {
    const url = await run("return location.href");
    await send("Page.navigate", { url });
    await Bun.sleep(200);
    return counts(left.length);
  });

  // the page of a row, and back
  let row: Record<string, unknown> | undefined;
  await check("the first column leads to the page of its row", async () => {
    const href = (await run(
      `const a = t.rows()[0].querySelector("a[href^='${list}/']"); const h = a.getAttribute("href"); a.click(); return h`,
    )) as string;
    row = all.find((r) => `${list}/${r.id}` === href);
    return (
      !!row &&
      (await until(
        `location.pathname === ${J(href)} && document.querySelector("h1").textContent.includes(${J(String(row[key]))})`,
      ))
    );
  });
  await check("the page shows every field", async () => {
    const missing: string[] = [];
    for (const [k, v] of Object.entries(row!))
      if (k !== "id" && v !== "" && !(await run(`return t.holds(${J(v)})`))) missing.push(k);
    if (missing.length) throw new Error(missing.join(", "));
    return true;
  });
  await check("a link back to the list", () =>
    run(
      `return [...document.querySelectorAll("main a[href]")].some((a) => a.getAttribute("href").split("?")[0] === ${J(list)})`,
    ),
  );
  if (t.id === "tickets")
    await check("two tabs", async () => {
      await run(
        `[...document.querySelectorAll("[role=tab]")].find((x) => x.textContent.trim() === "History").click()`,
      );
      return until(
        `[...document.querySelectorAll("[role=tabpanel]")].filter(t.seen).some((p) => p.textContent.includes("Nothing has happened yet."))`,
      );
    });
  if (t.id === "sensors")
    await check("a chart with a gap", () =>
      until(
        `document.querySelector(".cht-plot") && document.querySelectorAll(".cht table tbody tr, .cht tbody tr").length !== 1`,
      ),
    );
  if (t.id === "invoices") {
    await check("the form refuses an empty day", async () => {
      await run(`const f = t.field("Due.*"); t.type(f, ""); t.button("Save").click()`);
      return until(`document.querySelector("[aria-invalid=true]")`);
    });
    await check("the form saves, and the page shows it", async () => {
      await run(
        `t.type(t.field("Due.*"), "2027-01-31"); const n = document.querySelector("main textarea"); n.value = "Call first"; n.dispatchEvent(new Event("input", { bubbles: true })); t.button("Save").click()`,
      );
      return until(
        `[...document.querySelectorAll(".facts dd")].some((d) => d.textContent.includes("2027-01-31")) && [...document.querySelectorAll(".facts dd")].some((d) => d.textContent.includes("Call first"))`,
      );
    });
  }
  await check("Back shows the list as it was", async () => {
    await run("history.back()");
    return counts(left.length);
  });
  if (t.id === "invoices")
    await check("the list shows what was saved", () =>
      until(`document.querySelector(".tbl-box>table>tbody").textContent.includes("2027-01-31")`),
    );
  if (t.id === "products") {
    await check("Archive asks first", async () => {
      await run(`t.rows()[0].querySelector("input[type=checkbox]").click()`);
      await Bun.sleep(100);
      await run(`t.button("Archive").click()`);
      return until(`document.querySelector("dialog[open]")`);
    });
    await check("and then the list shows the new state", async () => {
      await run(`t.button("Archive", document.querySelector("dialog[open]")).click()`);
      // the filter by state may take the row away: without the filters it is there
      await Bun.sleep(300);
      if (
        await run(
          `return document.querySelector(".tbl-box>table>tbody").textContent.includes("archived")`,
        )
      )
        return true;
      await run(`t.choose(${J(choice[0])}); t.go(${J(`${list}?f.state=archived`)})`);
      return counts(1);
    });
  }
  if (t.id === "events") {
    await open(list);
    await check("the newest day first", async () => {
      await counts(all.length);
      const newest = all
        .map((r) => String(r.day))
        .sort()
        .at(-1);
      return until(`t.rows()[0].textContent.includes(${J(newest)})`);
    });
    await check("levels look different", () =>
      run(
        `return new Set([...document.querySelectorAll(".tbl-box tbody .badge")].map((b) => b.dataset.tone + b.textContent.toLowerCase())).size >= 3 && new Set([...document.querySelectorAll(".tbl-box tbody .badge")].map((b) => b.dataset.tone)).size >= 3`,
      ),
    );
  }
  await open("/");
  await check('"/" shows the list', () => counts(all.length));
  await check("the frame links to the list", () =>
    run(`return !!document.querySelector('nav a[href="${list}"]')`),
  );
  await open(`${list}/999999`);
  await check('an id that does not exist: "Not found"', () =>
    until(`/not found/i.test(document.querySelector("h1").textContent)`),
  );
  if (t.id === "tickets") {
    await send("Emulation.setDeviceMetricsOverride", {
      width: 390,
      height: 800,
      deviceScaleFactor: 1,
      mobile: false,
    });
    await open(list);
    await check("cards in a narrow window", async () => {
      await counts(all.length);
      return run(
        `const b = document.querySelector(".tbl-box"); return b.scrollWidth <= b.clientWidth + 1 && getComputedStyle(b.querySelector("tbody td")).display !== "table-cell"`,
      );
    });
  }
  return done();
}

let right = 0;
try {
  for (const f of folders) {
    const bad = await judge(f, taskOf(f)!);
    if (!bad.length) right++;
    console.log(`${bad.length ? "✗" : "✓"} ${f}${bad.map((b) => `\n    ${b}`).join("")}`);
  }
  console.log(`${right} of ${folders.length} right`);
} finally {
  chrome.kill();
}
process.exit(right === folders.length ? 0 : 1);
