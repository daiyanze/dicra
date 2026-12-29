import { expect, test } from "bun:test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { buildRoutes, routeOf, routesModule, sortRoutes } from "../src/fsroutes";
import { matchRoute, type Route } from "../src/routes";

test("a file's path is its address", () => {
  expect(routeOf("index.ts")).toBe("/");
  expect(routeOf("terms.ts")).toBe("/terms");
  expect(routeOf("docs/index.ts")).toBe("/docs");
  expect(routeOf("day/[day].ts")).toBe("/day/:day");
  expect(routeOf("files/[...path].ts")).toBe("/files/:path(.*)");
  expect(routeOf("_parts.ts")).toBeNull();
  expect(routeOf("day/_chart.ts")).toBeNull();
  expect(routeOf("terms.test.ts")).toBeNull();
  expect(() => routeOf("day/[day.ts")).toThrow();
});

test("fixed names win over params, params over catch-alls, whatever the names sort to", () => {
  const order = sortRoutes(
    ["/:rest(.*)", "/day/:day", "/day/latest", "/", "/about", "/:slug"].map((route) => ({ route })),
  ).map((r) => r.route);
  expect(order).toEqual(["/", "/about", "/day/latest", "/day/:day", "/:slug", "/:rest(.*)"]);
  const routes: Route<string>[] = order.map((pattern) => ({ pattern, page: pattern }));
  expect(matchRoute(routes, "/day/latest")?.page).toBe("/day/latest");
  expect(matchRoute(routes, "/day/2026-12-21")?.params).toEqual({ day: "2026-12-21" });
  expect(matchRoute(routes, "/a/b/c")?.params).toEqual({ rest: "a/b/c" });
});

test("the module lists every page once, and two files for one address fail", () => {
  const src = routesModule(["index.ts", "day/[day].ts", "_x.ts"], "./pages", "dicranum");
  expect(src).toContain(`["/", pageRoute(() => import("./pages/index"))]`);
  expect(src).toContain(`["/day/:day", pageRoute(() => import("./pages/day/[day]"))]`);
  expect(src).not.toContain("_x");
  expect(() => routesModule(["docs.ts", "docs/index.ts"], "./pages", "dicranum")).toThrow(
    /both \/docs/,
  );
});

test("an installed dicranum is imported by its name, a copy beside the app by its path", async () => {
  const app = await mkdtemp(join(tmpdir(), "routes-")),
    kit = join(app, "node_modules/kit");
  try {
    await Bun.write(join(app, "pages/index.ts"), "");
    await Bun.write(join(kit, "package.json"), `{ "name": "kit" }`);
    const from = async (lib: string) =>
      /from "(.*)\/hot"/.exec(
        await buildRoutes(join(app, "pages"), join(app, "routes.gen.ts"), lib),
      )![1];
    expect(await from(join(kit, "src"))).toBe("kit");
    expect(await from(join(app, "dicranum/src"))).toBe("./dicranum/src");
  } finally {
    await rm(app, { recursive: true, force: true });
  }
});
