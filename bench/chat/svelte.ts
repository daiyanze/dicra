import { mount, unmount } from "svelte";
import App from "./App.svelte";
import { go, type Turn } from "./page";

go((target, start) => {
  let set!: (t: readonly Turn[]) => void;
  const app = mount(App, {
    target,
    props: { start, hear: (f: typeof set) => (set = f) },
  });
  return { set: (t) => set(t), stop: () => void unmount(app) };
});
