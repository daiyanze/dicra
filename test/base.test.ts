/** An app under a folder of the site: its pages write addresses from the app's root, the browser sees the folder, and history itself is left alone. */
import { GlobalRegistrator } from "@happy-dom/global-registrator";
import { afterAll, expect, test } from "bun:test";

GlobalRegistrator.register({ url: "http://localhost/app/terms?day=1" });
const { setParam, setPlatform, startRouter } = await import("../src/index");
const { THEME_BOOT } = await import("../src/ui/theme");
const back = setPlatform({});
afterAll(async () => {
  back();
  await GlobalRegistrator.unregister();
});
const settle = async () => {
  for (let i = 0; i < 5; i++) await new Promise((r) => setTimeout(r, 0));
};

test("links, go() and queries get the folder in front; what the server answers does not", async () => {
  const outlet = document.createElement("main"),
    push = history.pushState,
    seen: string[] = [];
  document.body.append(outlet);
  const page = ({ path }: { path: string }) => {
    seen.push(path);
    outlet.innerHTML = `<a id="in" href="/items#x">i</a><a id="api" href="/api/x">a</a>`;
  };
  const router = startRouter({
    outlet,
    base: "/app",
    serverPaths: /^\/api\//,
    routes: [
      ["/terms", page],
      ["/items", page],
      ["/", page],
    ],
  });
  await settle();
  expect(outlet.querySelector("#in")!.getAttribute("href")).toBe("/app/items#x");
  expect(outlet.querySelector("#api")!.getAttribute("href")).toBe("/api/x");
  setParam("day", 2);
  expect(location.pathname + location.search).toBe("/app/terms?day=2");
  outlet.querySelector<HTMLElement>("#in")!.click();
  await settle();
  expect(location.pathname + location.hash).toBe("/app/items#x");
  router.go("/");
  await settle();
  expect(location.pathname).toBe("/app");
  expect(seen).toEqual(["/terms?day=1", "/items", "/"]);
  expect(history.pushState).toBe(push);
});

test("the theme's boot script and its file are the same script", async () => {
  expect(
    (await Bun.file(new URL("../src/ui/theme-boot.js", import.meta.url)).text()).split("\n")[1],
  ).toBe(`${THEME_BOOT};`);
});
