/**
 * The package as an app gets it: bun run test:package. It is written, packed and unpacked into test/install, where there is an app for each of React, Preact,
 * Vue and Svelte with the settings of Vite's own template, unchanged. Each is type checked, built and opened in Chrome; Node imports the package too.
 * kits-react and kits-vue have dicranum beside antd, shadcn's Radix and Base UI, Element Plus and form libraries, and walk through their page themselves (shared/kits.ts).
 *
 * With --latest the apps are copied elsewhere and get the newest versions on npm instead of those in their package.json: the workflow `latest` does it each week.
 */
import { cp, mkdir, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { writePackage } from "../scripts/package";
import { SETTINGS } from "../site/compiled";

const latest = process.argv.includes("--latest"),
  tmp = await mkdtemp(join(tmpdir(), "package-")),
  source = join(import.meta.dir, "install"),
  here = latest ? join(tmp, "apps") : source,
  APPS: Record<string, string[][]> = {
    react: [["tsc", "-b"]],
    preact: [["tsc", "-b"]],
    vue: [["vue-tsc", "-b"]],
    svelte: [["svelte-check", "--tsconfig", "./tsconfig.app.json"]],
    // beside component libraries and form libraries: the samples of KITS.md
    "kits-react": [["tsc", "-b"]],
    "kits-vue": [["vue-tsc", "-b"]],
    // settings that the source of dicranum itself would not pass
    strict: [["tsc", "-p", "."]],
  };
async function run(cwd: string, ...cmd: string[]) {
  const p = Bun.spawn(cmd, { cwd, stdout: "pipe", stderr: "pipe" });
  const [out, err, code] = await Promise.all([
    new Response(p.stdout).text(),
    new Response(p.stderr).text(),
    p.exited,
  ]);
  if (code) throw new Error(`${cmd.join(" ")} failed:\n${(out + err).slice(0, 3000)}`);
  return out;
}

type Versions = Record<string, string>;
const versions = async (app: string): Promise<Versions> =>
  (await Bun.file(join(source, app, "package.json")).json()).dependencies;

/** The apps in `here`, asking for the newest of everything. TypeScript keeps its major version: vue-tsc and svelte-check follow a new one months later. */
async function copyLatest() {
  await cp(source, here, {
    recursive: true,
    filter: (from) => !/[\\/](node_modules|bun\.lock)$/.test(from),
  });
  for (const app of Object.keys(APPS)) {
    const file = Bun.file(join(here, app, "package.json")),
      json = await file.json();
    for (const [name, version] of Object.entries<string>(json.dependencies))
      json.dependencies[name] = name === "typescript" ? `^${version}` : "latest";
    await file.write(JSON.stringify(json, null, 2));
  }
}
/** What is newer than in test/install, for whoever reads that a check failed. */
async function tellNewer() {
  const lines: string[] = [];
  for (const app of Object.keys(APPS))
    for (const [name, had] of Object.entries(await versions(app))) {
      const own = Bun.file(join(here, app, "node_modules", name, "package.json")),
        shared = Bun.file(join(here, "node_modules", name, "package.json")),
        has = (await ((await own.exists()) ? own : shared).json()).version;
      if (has !== had) lines.push(`(newer) ${app}: ${name} ${had} -> ${has}`);
    }
  console.log(lines.join("\n") || "(newer) nothing: test/install has the newest versions");
}

let bad = 0;
const check = async (what: string, fn: () => Promise<unknown>) => {
  try {
    await fn();
    console.log(`(pass) ${what}`);
  } catch (e) {
    bad++;
    console.error(`(fail) ${what}\n${e}`);
  }
};
try {
  if (latest) await copyLatest();
  const [, name] = await Promise.all([
    run(here, process.execPath, "install", ...(latest ? [] : ["--frozen-lockfile"])),
    writePackage(join(tmp, "npm")).then((dir) =>
      run(dir, process.execPath, "pm", "pack", "--quiet", "--destination", tmp),
    ),
  ]);
  if (latest) await tellNewer();
  await run(tmp, "tar", "xzf", name.trim());
  // beside each app's own framework, as an install puts it: from the folder above, dicranum/react would find another React than the app's
  await Promise.all(
    ["", ...Object.keys(APPS)].map(async (app) => {
      const at = join(here, app, "node_modules/dicranum");
      await rm(at, { recursive: true, force: true });
      await mkdir(join(here, app, "node_modules"), { recursive: true });
      await cp(join(tmp, "package"), at, { recursive: true });
    }),
  );

  await Promise.all([
    check("Node imports it and writes HTML with it", async () => {
      const out = await run(
        here,
        "node",
        "--input-type=module",
        "-e",
        `import { Button } from "dicranum"; import { renderToString } from "dicranum/server"; import "dicranum/fsroutes"; console.log(renderToString(() => Button({ children: "Save" })));`,
      );
      if (!out.includes("Save</button>")) throw new Error(out);
    }),
    check("for production an error is a number, and the parts still fit together", async () => {
      const code = `import { Button, DataTable, createTable } from "dicranum"; import "dicranum/filters"; import { renderToString } from "dicranum/server"; import { writePart } from "dicranum/frameworks/core"; import { DataTable as T } from "dicranum/react"; import { createElement as h } from "react"; import { renderToString as r } from "react-dom/server";
        const columns = [{ key: "id", label: "Id", filter: "date" }];
        console.log(renderToString(() => Button({ children: "Save" })), r(h(T, { label: "Rows", rows: [{ id: "2026-12-01" }], columns, rowKey: (x) => x.id })));
        try { createTable({ columns }); } catch (e) { console.log(e.message); }`;
      const out = await run(
        join(here, "react"),
        "node",
        "--conditions=production",
        "--input-type=module",
        "-e",
        code,
      );
      for (const has of ["Save</button>", ">2026-12-01</th>", "dicranum: error 20, https"])
        if (!out.includes(has)) throw new Error(`${has} is not in ${out.slice(0, 1500)}`);
    }),
    // as somebody has them who copied them, with the settings the documentation gives
    ...[
      ["examples/blocks", []],
      ["examples/sets/game", ["syndroo"]],
    ].map(([from, besides]) =>
      check(`the types of ${from}, copied into a project`, async () => {
        const at = join(tmp, String(from).replaceAll("/", "-")),
          root = join(import.meta.dir, "..");
        await cp(join(root, String(from)), at, {
          recursive: true,
          filter: (f) => !/(app\.tsx|art\.tsx|data\.ts|\.html|\.css)$/.test(f),
        });
        await cp(join(tmp, "package"), join(at, "node_modules/dicranum"), { recursive: true });
        for (const b of besides as string[])
          await cp(join(root, "node_modules", b), join(at, "node_modules", b), {
            recursive: true,
            dereference: true,
          });
        const { compilerOptions } = JSON.parse(SETTINGS) as { compilerOptions: object };
        await Bun.write(
          join(at, "tsconfig.json"),
          JSON.stringify({
            compilerOptions: {
              target: "es2022",
              module: "esnext",
              moduleResolution: "bundler",
              strict: true,
              noEmit: true,
              types: [],
              ...compilerOptions,
            },
          }),
        );
        await run(join(here, "strict"), process.execPath, "x", "tsc", "-p", at);
      }),
    ),
    ...Object.entries(APPS).map(([app, checks]) =>
      check(`${app}: types${app === "strict" ? "" : ", build, page"}`, async () => {
        const cwd = join(here, app);
        for (const c of checks) await run(cwd, process.execPath, "x", ...c);
        if (app === "strict") return;
        const dist = join(tmp, app);
        await run(cwd, process.execPath, "x", "vite", "build", "--outDir", dist, "--emptyOutDir");
        let code = "";
        for (const f of new Bun.Glob("**/*.js").scanSync(dist))
          code += await Bun.file(join(dist, f)).text();
        if (code.includes("Give the column value") || !code.includes("ERRORS.md"))
          throw new Error("the production build has dicranum's messages in words, not as numbers");
        let walked!: (how: string) => void;
        const walk = new Promise<string>((ok) => (walked = ok));
        const server = Bun.serve({
          port: 0,
          fetch: async (r) => {
            const p = new URL(r.url).pathname;
            if (p === "/walked") {
              walked(await r.text());
              return new Response();
            }
            return p === "/favicon.ico"
              ? new Response(null, { status: 404 })
              : new Response(Bun.file(join(dist, p === "/" ? "index.html" : p)));
          },
        });
        // not --dump-dom: its clock runs ahead of the frames that these libraries wait for when they close something
        const walks = async () => {
          const chrome = Bun.spawn(
            [
              process.env.CHROME ?? "google-chrome",
              "--headless=new",
              "--no-sandbox",
              "--disable-gpu",
              "--no-first-run",
              `--user-data-dir=${join(tmp, `${app}-profile`)}`,
              server.url.href,
            ],
            { stdout: "ignore", stderr: "ignore" },
          );
          const how = await Promise.race([walk, Bun.sleep(45_000).then(() => "no word from it")]);
          chrome.kill();
          await chrome.exited;
          if (how) throw new Error(how);
        };
        try {
          if (app.startsWith("kits")) return await walks();
          const page = await run(
            cwd,
            process.env.CHROME ?? "google-chrome",
            "--headless=new",
            "--no-sandbox",
            "--disable-gpu",
            `--user-data-dir=${join(tmp, `${app}-profile`)}`,
            "--virtual-time-budget=3000",
            "--dump-dom",
            server.url.href,
          );
          for (const has of [
            "$25.50",
            "Sales a day",
            "cht-plot",
            ">paid in full</strong>",
            "<p>1 found</p>",
            "Sales by channel",
            ">open</strong>",
            // extras: a group's row, a grip, the button for a file
            "tbl-group",
            "tbl-grip",
            "Export CSV",
          ])
            if (!page.includes(has))
              throw new Error(`the page lacks ${has}: ${page.slice(0, 1500)}`);
        } finally {
          server.stop(true);
        }
      }),
    ),
  ]);
} finally {
  await rm(tmp, { recursive: true, force: true });
}
process.exit(bad ? 1 : 0);
