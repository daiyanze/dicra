/** .svelte files for Bun's bundler. */
import type { BunPlugin } from "bun";
import { compile } from "svelte/compiler";

export const sveltePlugin = (generate: "client" | "server" = "client"): BunPlugin => ({
  name: "svelte",
  setup(b) { b.onLoad({ filter: /\.svelte$/ }, async ({ path }) => ({ contents: compile(await Bun.file(path).text(), { filename: path, generate }).js.code, loader: "js" })); },
});
