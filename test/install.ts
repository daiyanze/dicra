/**
 * The package as an app gets it: bun run test:package. It is written, packed and unpacked into test/install, where there is an app for each of React, Preact,
 * Vue and Svelte with the settings of Vite's own template, unchanged. Each is type checked, built and opened in Chrome; Node imports the package too.
 */
import { cp, mkdir, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { writePackage } from "../scripts/package";

const here = join(import.meta.dir, "install"),
  APPS: Record<string, string[][]> = {
    react: [["tsc", "-b"]],
    preact: [["tsc", "-b"]],
    vue: [["vue-tsc", "-b"]],
    svelte: [["svelte-check", "--tsconfig", "./tsconfig.app.json"]],
    // settings that the source of dicra itself would not pass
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

const tmp = await mkdtemp(join(tmpdir(), "package-"));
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
  const [, name] = await Promise.all([
    run(here, process.execPath, "install", "--frozen-lockfile"),
    writePackage(join(tmp, "npm")).then((dir) =>
      run(dir, "npm", "pack", "--silent", "--pack-destination", tmp),
    ),
  ]);
  await run(tmp, "tar", "xzf", name.trim());
  // beside each app's own framework, as an install puts it: from the folder above, dicra/react would find another React than the app's
  await Promise.all(
    ["", ...Object.keys(APPS)].map(async (app) => {
      const at = join(here, app, "node_modules/dicra");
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
        `import { Button } from "dicra"; import { renderToString } from "dicra/server"; import "dicra/fsroutes"; console.log(renderToString(() => Button({ children: "Save" })));`,
      );
      if (!out.includes("Save</button>")) throw new Error(out);
    }),
    ...Object.entries(APPS).map(([app, checks]) =>
      check(`${app}: types${app === "strict" ? "" : ", build, page"}`, async () => {
        const cwd = join(here, app);
        for (const c of checks) await run(cwd, process.execPath, "x", ...c);
        if (app === "strict") return;
        const dist = join(tmp, app);
        await run(cwd, process.execPath, "x", "vite", "build", "--outDir", dist, "--emptyOutDir");
        const server = Bun.serve({
          port: 0,
          fetch: (r) => {
            const p = new URL(r.url).pathname;
            return p === "/favicon.ico"
              ? new Response(null, { status: 404 })
              : new Response(Bun.file(join(dist, p === "/" ? "index.html" : p)));
          },
        });
        try {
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
