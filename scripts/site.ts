/**
 * The documentation site: bun run site writes dist/site, files for any web host. --serve shows it at http://localhost:4000 as well.
 * --since <commit> counts the changes from there in place of the first stage.
 */
import { join } from "node:path";
import { buildSite } from "../site/build";

const args = process.argv.slice(2),
  at = args.indexOf("--since"),
  out = join(import.meta.dir, "../dist/site");
const data = await buildSite(out, at < 0 ? undefined : args[at + 1]);
for (const c of data.changes) {
  const quiet = c.api.filter((a) => !a.told);
  console.log(
    `${c.version} after ${c.from}: ${c.api.length} exports changed, ${c.api.filter((a) => a.care).length} of them may need code changed, ${c.vars.length} variables, ${c.sizes.length} sizes`,
  );
  if (quiet.length)
    console.log(`  CHANGES.md does not name: ${quiet.map((a) => a.name).join(", ")}`);
}
console.log(out);
if (args.includes("--serve")) {
  const server = Bun.serve({
    port: Number(process.env.PORT ?? 4000),
    async fetch(r) {
      const path = decodeURIComponent(new URL(r.url).pathname),
        file = Bun.file(join(out, path.endsWith("/") ? `${path}index.html` : path));
      return !path.includes("..") && (await file.exists())
        ? new Response(file)
        : new Response("Not found", { status: 404 });
    },
  });
  console.log(String(server.url));
}
