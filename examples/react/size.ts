/** What the bridge costs: bun examples/react/size.ts. Each page's imports bundled alone for production, minified, gzipped, in bytes. */
import { mkdtemp, rm } from "node:fs/promises";
import { join } from "node:path";

const bridge = JSON.stringify(join(import.meta.dir, "bridge")),
  react = `import { createElement, useState } from "react"; import { createRoot } from "react-dom/client"; console.log(createElement, useState, createRoot);`;
const table = `import { createTable, DataTable, localSource } from "dicranum"; console.log(createTable, DataTable, localSource);`;
const PAGES: Record<string, string> = {
  "React alone": react,
  "React, toReact": `${react} import { toReact } from ${bridge}; console.log(toReact);`,
  "React, toReact, dicranum's table": `${react} ${table} import { toReact } from ${bridge}; console.log(toReact);`,
  "dicranum's table alone": table,
  "dicranum's table, ReactPart": `${table} import { ReactPart } from ${bridge}; console.log(ReactPart);`,
  "dicranum's table, ReactPart, the calendar": `${table} import { ReactPart } from ${bridge}; import { DayPicker } from "react-day-picker"; console.log(ReactPart, DayPicker);`,
};
// inside the repository, so that the packages are found
const tmp = await mkdtemp(join(import.meta.dir, "size-"));
try {
  for (const [name, code] of Object.entries(PAGES)) {
    const entry = join(tmp, "entry.ts");
    await Bun.write(entry, code);
    const out = await Bun.build({
      entrypoints: [entry],
      target: "browser",
      minify: true,
      define: { "process.env.NODE_ENV": '"production"' },
    });
    console.log(
      name.padEnd(42),
      Bun.gzipSync(Buffer.from(await out.outputs[0].text()), { level: 9 }).length,
    );
  }
} finally {
  await rm(tmp, { recursive: true, force: true });
}
