/** A table with filters in a page that did not import dicranum/filters. By itself: in test/dom, Chrome runs all files in one page, which has it. */
import { afterAll, expect, test } from "bun:test";
import { GlobalRegistrator } from "@happy-dom/global-registrator";

GlobalRegistrator.register({ url: "http://localhost/" });
const { createTable, DataTable, localSource, render } = await import("../src/index");
afterAll(async () => {
  await GlobalRegistrator.unregister();
});

test("filters without dicranum/filters: the message says which line to add", async () => {
  const el = document.createElement("div");
  const draw = (kind?: "text", o: object = {}) =>
    render(el, () => {
      const columns = [{ key: "id", label: "Id", filter: kind }];
      const table = createTable({
        columns,
        key: (r) => r.id,
        source: localSource([{ id: 1 }], columns),
      });
      return <DataTable table={table} label="Rows" {...o} />;
    });
  draw()();
  draw("text", { filters: "none" })();
  expect(() => draw("text")).toThrow('import "dicranum/filters"');
  expect(() => draw(undefined, { chips: true })).toThrow('import "dicranum/filters"');
});
