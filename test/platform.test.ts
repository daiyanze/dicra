/**
 * An app where no server answers its addresses and the page is a file: the address lives after the #, the store and the network are the
 * platform's. Router, links, queries, forms, loader and theme all go through platform.ts.
 */
import { GlobalRegistrator } from "@happy-dom/global-registrator";
import { afterAll, beforeAll, expect, test } from "bun:test";
import { hashAddress } from "./hash-address";

GlobalRegistrator.register({ url: "file:///android_asset/index.html" });
const {
  address,
  appUrl,
  createLoader,
  createSender,
  openExternal,
  setParam,
  setPlatform,
  setQuery,
  startRouter,
  syncQuery,
  themeButton,
  watchExternal,
} = await import("../src/index");

const kept = new Map<string, string>(),
  asked: [string, string][] = [],
  opened: string[] = [],
  hit: string[] = [];
const outlet = document.createElement("main");
let back = () => {},
  router: ReturnType<typeof startRouter>,
  draws = 0;
const settle = async () => {
  for (let i = 0; i < 5; i++) await new Promise((r) => setTimeout(r, 0));
};
const draw = (s: string) => {
  draws++;
  outlet.innerHTML = s;
};
const click = async (sel: string) => {
  const e = new MouseEvent("click", { bubbles: true, cancelable: true });
  document.querySelector(sel)!.dispatchEvent(e);
  await settle();
  return e.defaultPrevented;
};

beforeAll(async () => {
  back = setPlatform({
    address: hashAddress(),
    store: {
      get: (k) => kept.get(k) ?? null,
      set: (k, v) => {
        if (v === null) kept.delete(k);
        else kept.set(k, v);
      },
    },
    net: {
      fetch: async (url, init) => {
        asked.push([url, init?.method ?? "GET"]);
        return new Response(JSON.stringify("ok"));
      },
    },
    external: {
      open: (url) => {
        opened.push(url);
      },
    },
  });
  document.body.append(outlet);
  HTMLElement.prototype.scrollIntoView = function (this: HTMLElement) {
    hit.push(this.id);
  }; // this window's own, gone with it
  watchExternal();
  router = startRouter({
    outlet,
    routes: [
      [
        "/",
        () =>
          draw(
            `<a id="go" href="/item/7?tab=a">7</a><a id="out" href="https://other.test/x">out</a>`,
          ),
      ],
      [
        "/item/:id",
        ({ params, query }) =>
          draw(
            `<p>item ${params.id} ${query.get("tab")}</p><a id="part" href="#two">two</a><h2 id="two">Two</h2>`,
          ),
      ],
    ],
  });
  await settle();
});
afterAll(async () => {
  back();
  await GlobalRegistrator.unregister();
});

test("links are written from the app's root and lead to its pages; the file on disk stays the page", async () => {
  expect(document.querySelector("#go")!.getAttribute("href")).toBe("#/item/7?tab=a");
  expect(await click("#go")).toBe(true);
  expect(outlet.querySelector("p")!.textContent).toBe("item 7 a");
  expect(location.href).toBe("file:///android_asset/index.html#/item/7?tab=a");
  expect(router.here()).toBe("/item/7?tab=a");
});

test("a #part link on the page comes into view and leaves the app's address whole", async () => {
  const before = draws;
  expect(await click("#part")).toBe(true);
  expect(hit).toEqual(["two"]);
  expect(draws).toBe(before);
  expect(address.read()).toBe("/item/7?tab=a#two");
});

test("queries and forms write the app's address", () => {
  setParam("tab", "b");
  expect(location.hash).toBe("#/item/7?tab=b#two");
  setQuery({ q: "x y" }, "/");
  expect(appUrl().searchParams.get("q")).toBe("x y");
  const form = document.createElement("form");
  form.innerHTML = `<input name="q">`;
  document.body.append(form);
  const stop = syncQuery(form),
    box = form.querySelector("input")!;
  expect(box.value).toBe("x y");
  box.value = "z";
  box.dispatchEvent(new Event("input", { bubbles: true }));
  expect(address.read()).toBe("/?q=z#two");
  stop();
  form.remove();
});

test("another site opens the platform's way, from a link and from code", async () => {
  router.go("/");
  await settle();
  expect(await click("#out")).toBe(true);
  openExternal("https://other.test/y");
  expect(opened).toEqual(["https://other.test/x", "https://other.test/y"]);
});

test("reads and saves use the platform's network, the theme its store", async () => {
  expect(await createLoader().load<string>("/data/a.json")).toBe("ok");
  await createSender()("/api/save", {});
  expect(asked).toEqual([
    ["/data/a.json", "GET"],
    ["/api/save", "POST"],
  ]);
  themeButton(null)();
  expect(["light", "dark"]).toContain(kept.get("theme")!);
});

test("base is for a folder of a web site: with another address it says so", () => {
  expect(() => startRouter({ outlet, routes: [], base: "/app" })).toThrow(
    "dicra: startRouter({ base })",
  );
});
