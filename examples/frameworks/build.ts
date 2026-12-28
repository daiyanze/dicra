/** The sample page in each framework: bun examples/frameworks/build.ts, then http://localhost:3000/react (preact, vue, svelte). */
import type { BunPlugin } from "bun";
import { join } from "node:path";
import { sveltePlugin } from "./svelte/plugin";

export const FRAMEWORKS = ["react", "preact", "vue", "svelte"] as const;
export const VUE = {
  __VUE_OPTIONS_API__: "true",
  __VUE_PROD_DEVTOOLS__: "false",
  __VUE_PROD_HYDRATION_MISMATCH_DETAILS__: "false",
};
/** Vue with its template compiler: the sample is no .vue file. */
const fullVue: BunPlugin = {
  name: "vue",
  setup(b) {
    b.onResolve({ filter: /^vue$/ }, () => ({
      path: Bun.resolveSync("vue/dist/vue.esm-bundler.js", import.meta.dir),
    }));
  },
};
/** The files of one page, with publicPath before the names of its script and styles. page: "chat" is the talk with a model. */
export async function buildPage(
  name: (typeof FRAMEWORKS)[number],
  publicPath = "/",
  page: "index" | "chat" = "index",
) {
  const out = await Bun.build({
    entrypoints: [join(import.meta.dir, name, `${page}.html`)],
    publicPath,
    plugins: [sveltePlugin("client", true), fullVue],
    define: VUE,
  });
  return out.outputs;
}
/** The page as a server writes it. */
export async function writeApp(name: (typeof FRAMEWORKS)[number]): Promise<string> {
  if (name === "react") {
    const [{ renderToString }, { createElement }, { App }] = await Promise.all([
      import("react-dom/server"),
      import("react"),
      import("./react/app"),
    ]);
    return renderToString(createElement(App));
  }
  if (name === "preact") {
    const [{ renderToString }, { h }, { App }] = await Promise.all([
      import("preact-render-to-string"),
      import("preact"),
      import("./preact/app"),
    ]);
    return renderToString(h(App, null));
  }
  if (name === "svelte") {
    // .svelte files have other code for a server, so the page is bundled first
    const out = await Bun.build({
      entrypoints: [join(import.meta.dir, "svelte/server.ts")],
      target: "bun",
      plugins: [sveltePlugin("server")],
    });
    const { html } = (await import(
      `data:text/javascript;base64,${Buffer.from(await out.outputs[0].text()).toString("base64")}`
    )) as { html: string };
    return html;
  }
  const [{ renderToString }, { createSSRApp }, { App }] = await Promise.all([
    import("vue/server-renderer"),
    import("vue"),
    import("./vue/app"),
  ]);
  return renderToString(createSSRApp(App));
}

if (import.meta.main) {
  const files = new Map<string, Blob>();
  for (const name of FRAMEWORKS)
    for (const page of ["index", "chat"] as const)
      for (const f of await buildPage(name, "/", page))
        files.set(
          f.path.endsWith(".html")
            ? `/${name}${page === "chat" ? "/chat" : ""}`
            : new URL(f.path, "http://x/").pathname,
          f,
        );
  const server = Bun.serve({
    port: Number(process.env.PORT ?? 3000),
    fetch: (r) => {
      const f = files.get(new URL(r.url).pathname);
      return f
        ? new Response(f, { headers: { "content-type": f.type } })
        : new Response("Not found", { status: 404 });
    },
  });
  console.log(
    FRAMEWORKS.flatMap((f) => [`${server.url}${f}`, `${server.url}${f}/chat`]).join("\n"),
  );
}
