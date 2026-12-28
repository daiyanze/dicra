/**
 * What a browser opens to run the DOM tests: every test in test/dom (which bun test runs too, in happy-dom) and those in test/chrome (only in a
 * browser), bundled with bun:test and happy-dom replaced by the few lines of chrome/shim.ts. chrome.ts and webdriver.ts drive it.
 */
import { join } from "node:path";
import { buildPage, FRAMEWORKS, VUE, writeApp } from "../examples/frameworks/build";
import { buildSite } from "../site/build";

const here = import.meta.dir;
/** In a page with a server's HTML, before its code runs: marks the elements that are there, and keeps what is said in the console. */
const MARK = `<script>for (const x of document.querySelectorAll("#app *")) x.kept = 1; said = []; for (const k of ["error", "warn"]) { const was = console[k]; console[k] = (...a) => { said.push(a.map(String).join(" ").slice(0, 600)); was(...a); }; }</script>`;

/** ask answers what a test asks of the browser itself, as Chrome's DevTools protocol names it: null, or why it could not. Left out: the page has a tell() of its own. */
export async function serveTests(
  tmp: string,
  hear?: {
    say: (line: string) => void;
    end: (failed: number) => void;
    ask: (method: string, params: Record<string, unknown>) => Promise<string | null>;
  },
) {
  // ONLY=chrome/touch,dom/touch: the files whose name begins so
  const only = process.env.ONLY?.split(","),
    files = [...new Bun.Glob("{dom,chrome}/*.tsx").scanSync(here)]
      .filter((f) => !only || only.some((o) => f.startsWith(o)))
      .sort(),
    entry = join(tmp, "all.ts");
  await Bun.write(
    entry,
    `import { file, start } from ${JSON.stringify(join(here, "chrome/shim.ts"))};\n${files.map((f) => `file(${JSON.stringify(f)}); await import(${JSON.stringify(join(here, f))});`).join("\n")}\nawait start();`,
  );
  const build = async (options: Parameters<typeof Bun.build>[0]) => {
    const out = await Bun.build(options);
    if (!out.success) {
      for (const l of out.logs) console.error(l);
      process.exit(1);
    }
    return out.outputs;
  };
  const code = await (
    await build({
      entrypoints: [entry],
      target: "browser",
      format: "esm",
      define: VUE,
      tsconfig: join(here, "../tsconfig.json"),
      plugins: [
        {
          name: "shim",
          setup(b) {
            b.onResolve({ filter: /^(bun:test|@happy-dom\/global-registrator)$/ }, () => ({
              path: join(here, "chrome/shim.ts"),
            }));
          },
        },
      ],
    })
  )[0].text();
  // three of the examples, for chrome/shop.tsx, gallery.tsx and extensions.tsx: a frame gets a page at every address, where the tests' own page is too
  const apps = new Map<string, Blob>(),
    appFiles = new Map<string, Blob>();
  for (const name of ["shop", "gallery", "extensions"])
    for (const f of await build({
      entrypoints: [join(here, `../examples/${name}/index.html`)],
      publicPath: "/",
    })) {
      if (f.path.endsWith(".html")) apps.set(name, f);
      else appFiles.set(new URL(f.path, "http://x/").pathname, f);
    }
  // the same two pages in four frameworks, for chrome/frameworks.tsx and chrome/chat.tsx
  for (const name of FRAMEWORKS)
    for (const page of ["index", "chat"] as const)
      for (const f of await buildPage(name, "/", page)) {
        if (f.path.endsWith(".html")) apps.set(page === "chat" ? `${name}-chat` : name, f);
        else appFiles.set(new URL(f.path, "http://x/").pathname, f);
      }
  // and with the HTML a server wrote in it
  const written = {
    react: await writeApp("react"),
    preact: await writeApp("preact"),
    vue: await writeApp("vue"),
    svelte: await writeApp("svelte"),
  };
  for (const name of FRAMEWORKS)
    apps.set(
      `${name}-server`,
      new Blob(
        [
          (await apps.get(name)!.text())
            .replace('id="app">', () => `id="app">${written[name]}`)
            .replace("</main>", () => `</main>${MARK}`),
        ],
        { type: "text/html" },
      ),
    );
  // the documentation, for chrome/site.tsx
  const site = join(tmp, "site");
  await buildSite(site);
  const tell = hear
    ? `<script>globalThis.still = true; globalThis.tell = (m) => { fetch("/tell", { method: "POST", body: m }).then((r) => r.json()).then((a) => { if (a.call) answer(a.call, a.error); }); };
    addEventListener("load", () => import("/all.js").catch((e) => tell(JSON.stringify({ say: String(e.stack || e), end: 1 }))));</script>`
    : "";
  return Bun.serve({
    port: 0,
    idleTimeout: 60,
    async fetch(r) {
      const url = new URL(r.url),
        f =
          r.headers.get("sec-fetch-dest") === "iframe"
            ? apps.get(url.searchParams.get("app") ?? "")
            : appFiles.get(url.pathname);
      if (f) return new Response(f, { headers: { "content-type": f.type } });
      if (url.pathname.startsWith("/site/") && !url.pathname.includes(".."))
        return new Response(
          Bun.file(join(site, url.pathname.slice(6).replace(/\/$/, "/index.html"))),
        );
      if (url.pathname === "/all.js")
        return new Response(code, { headers: { "content-type": "text/javascript" } });
      if (url.pathname === "/tell" && hear) {
        const m = (await r.json()) as {
          say?: string;
          end?: number;
          call?: number;
          method: string;
          params: Record<string, unknown>;
        };
        if (m.say !== undefined) hear.say(m.say);
        if (m.end !== undefined) hear.end(m.end);
        return Response.json(
          m.call ? { call: m.call, error: await hear.ask(m.method, m.params) } : {},
        );
      }
      return new Response(`<!doctype html><meta charset="utf-8">${tell}<body></body>`, {
        headers: { "content-type": "text/html" },
      });
    },
  });
}
