/** The page's HTML: build.ts bundles this for a server. */
import type { Component } from "svelte";
import { render } from "svelte/server";
import App from "./App.svelte";

export const html = render(App as Component).body;
