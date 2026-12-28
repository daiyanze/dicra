import { mount, unmount } from "svelte";
import App from "./App.svelte";
import { go } from "./page";

go((target, kind, size) => {
  const app = mount(App, { target, props: { kind, size } });
  return () => void unmount(app);
});
