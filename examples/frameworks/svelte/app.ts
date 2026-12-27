import { hydrate, mount } from "svelte";
import App from "./App.svelte";
const target = document.getElementById("app")!;
(target.firstChild ? hydrate : mount)(App as Parameters<typeof mount>[0], { target });
