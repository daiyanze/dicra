/**
 * An app while working on it: bun run dev [folder], then http://localhost:3000. The folder (examples/starter by default) holds
 * index.html, which names its script and styles by relative paths. A saved file shows at once.
 *
 * - pages/ in the folder: its routes are written to routes.gen.ts first, and again when a page is added or removed;
 *   a saved page is drawn again in place (src/hot.ts), and uiTrace() works in the console (src/debug.ts).
 * - data/ in the folder is served at /data/. Every other address gets index.html, as a real host must do.
 */
import { existsSync, watch } from "node:fs";
import { join, resolve } from "node:path";
import { writeRoutes } from "../src/fsroutes";

const app = resolve(process.argv[2] ?? "examples/starter"),
  pages = join(app, "pages"),
  index = join(app, "index.html");
if (!existsSync(index)) {
  console.error(`There is no ${index}. Usage: bun run dev <folder with an index.html>`);
  process.exit(1);
}
if (existsSync(pages)) {
  const write = () =>
    writeRoutes(pages, join(app, "routes.gen.ts")).catch((e) => console.error(String(e)));
  await write();
  watch(pages, { recursive: true }, write);
}

const page = (await import(index)).default;
const server = Bun.serve({
  port: Number(process.env.PORT ?? 3000),
  development: { hmr: true },
  routes: {
    "/data/*": async (req) => {
      const path = join(app, decodeURIComponent(new URL(req.url).pathname)),
        file = Bun.file(path);
      return path.startsWith(join(app, "data") + "/") && (await file.exists())
        ? new Response(file)
        : new Response("Not found", { status: 404 });
    },
    "/*": page,
  },
});
console.log(`${server.url}  (${app})`);
