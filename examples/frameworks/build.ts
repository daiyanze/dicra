/** The sample page in each framework: bun examples/frameworks/build.ts, then http://localhost:3000/react (preact, vue, svelte). */
import type { BunPlugin } from "bun";
import { join } from "node:path";
import { sveltePlugin } from "./svelte/plugin";

export const FRAMEWORKS = ["react", "preact", "vue", "svelte"] as const;
export const VUE = { __VUE_OPTIONS_API__: "true", __VUE_PROD_DEVTOOLS__: "false", __VUE_PROD_HYDRATION_MISMATCH_DETAILS__: "false" };
/** Vue with its template compiler: the sample is no .vue file. */
const fullVue: BunPlugin = { name: "vue", setup(b) { b.onResolve({ filter: /^vue$/ }, () => ({ path: Bun.resolveSync("vue/dist/vue.esm-bundler.js", import.meta.dir) })); } };
/** The files of one page, with publicPath before the names of its script and styles. */
export async function buildPage(name: (typeof FRAMEWORKS)[number], publicPath = "/") {
  const out = await Bun.build({ entrypoints: [join(import.meta.dir, name, "index.html")], publicPath, plugins: [sveltePlugin(), fullVue], define: VUE });
  return out.outputs;
}
/** The page as a server writes it, for those that dicra has a layer for. */
export async function writeApp(name: "react" | "preact" | "vue"): Promise<string> {
  if (name === "react") { const [{ renderToString }, { createElement }, { App }] = await Promise.all([import("react-dom/server"), import("react"), import("./react/app")]); return renderToString(createElement(App)); }
  if (name === "preact") { const [{ renderToString }, { h }, { App }] = await Promise.all([import("preact-render-to-string"), import("preact"), import("./preact/app")]); return renderToString(h(App, null)); }
  const [{ renderToString }, { createSSRApp }, { App }] = await Promise.all([import("vue/server-renderer"), import("vue"), import("./vue/app")]);
  return renderToString(createSSRApp(App));
}

if (import.meta.main) {
  const files = new Map<string, Blob>();
  for (const name of FRAMEWORKS) for (const f of await buildPage(name)) files.set(f.path.endsWith(".html") ? `/${name}` : new URL(f.path, "http://x/").pathname, f);
  const server = Bun.serve({ port: Number(process.env.PORT ?? 3000), fetch: (r) => { const f = files.get(new URL(r.url).pathname); return f ? new Response(f, { headers: { "content-type": f.type } }) : new Response("Not found", { status: 404 }); } });
  console.log(FRAMEWORKS.map((f) => `${server.url}${f}`).join("\n"));
}
