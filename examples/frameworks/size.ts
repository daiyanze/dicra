/** What dicra's parts add to a page of each framework: bun examples/frameworks/size.ts. Bundled for production, minified, gzipped, in bytes. */
import { mkdtemp, rm } from "node:fs/promises";
import { join } from "node:path";
import { VUE } from "./build";
import { shortPlugin, takeover } from "../../scripts/short";
import { sveltePlugin } from "./svelte/plugin";

const at = (f: string) => JSON.stringify(join(import.meta.dir, f));
const FILTERS = `import "dicra/filters";`,
  TABLE = "DataTable",
  PARTS = "DataTable, LineChart, TextFilter, NumberRange, MultiSelect",
  use = (names: string, from: string) => `import { ${names} } from ${from}; console.log(${names});`;
/** The framework as a page of its own has it, and the layer with dicra's parts. */
const PAGES: Record<string, [alone: string, layer: (names: string) => string]> = {
  React: [
    `${use("createElement, useState, useEffect", '"react"')} ${use("createRoot", '"react-dom/client"')}`,
    (n) => use(n, '"dicra/react"'),
  ],
  Preact: [
    `${use("h, render", '"preact"')} ${use("useState, useEffect", '"preact/hooks"')}`,
    (n) => use(n, '"dicra/preact"'),
  ],
  Vue: [
    use("createApp, h, ref, computed, watch, onMounted", '"vue"'),
    (n) => use(n, '"dicra/vue"'),
  ],
  Svelte: [
    `${use("mount", '"svelte"')} import S from ${at("svelte/Status.svelte")}; console.log(S);`,
    (n) => use(n, '"dicra/svelte"'),
  ],
};
const tmp = await mkdtemp(join(import.meta.dir, "size-"));
const size = async (code: string) => {
  const entry = join(tmp, "entry.ts");
  await Bun.write(entry, code);
  const out = await Bun.build({
    entrypoints: [entry],
    target: "browser",
    minify: true,
    plugins: [sveltePlugin(), await shortPlugin(), takeover],
    jsx: { development: false },
    define: { ...VUE, "process.env.NODE_ENV": '"production"' },
    conditions: ["production"],
  });
  return Bun.gzipSync(Buffer.from(await out.outputs[0].text()), { level: 9 }).length;
};
try {
  console.log(
    "| Framework | alone | + the table | + filters in it | + all five |\n| --- | ---: | ---: | ---: | ---: |",
  );
  for (const [name, [alone, layer]] of Object.entries(PAGES)) {
    const a = await size(alone);
    console.log(
      `| ${name} | ${a} | +${(await size(`${alone} ${layer(TABLE)}`)) - a} | +${(await size(`${alone} ${FILTERS} ${layer(TABLE)}`)) - a} | +${(await size(`${alone} ${layer(PARTS)}`)) - a} |`,
    );
  }
  console.log(
    `| none, dicra by itself | | ${await size(use("createTable, DataTable, localSource", '"dicra"'))} | ${await size(`${FILTERS} ${use("createTable, DataTable, localSource", '"dicra"')}`)} | ${await size(use("createTable, DataTable, localSource, LineChart, TextFilter, NumberRange, MultiSelect", '"dicra"'))} |`,
  );
} finally {
  await rm(tmp, { recursive: true, force: true });
}
