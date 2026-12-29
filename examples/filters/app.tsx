/** Every filter field, in two themes, light and dark. */
import {
  Autocomplete,
  createTable,
  DateRange,
  FilterChips,
  localSource,
  MultiSelect,
  NumberRange,
  render,
  signal,
  TextFilter,
  type Column,
  type Filter,
  type SelectItem,
} from "dicranum";
import { orders, type Order } from "../table/rows";

const STATUS: SelectItem[] = ["Paid", "Shipped", "Open", "Refunded", "Lost"].map((label) => ({
  value: label.toLowerCase(),
  label,
  disabled: label === "Lost",
}));
const rows = orders(200),
  columns: Column<Order>[] = [
    { key: "customer", label: "Customer", filter: "text" },
    { key: "total", label: "Total", filter: "number" },
    { key: "status", label: "Status", filter: "choice" },
  ];

function Panel({ ui, theme }: { ui: string; theme: string }) {
  const id = `${ui}-${theme}`,
    table = createTable({ columns, key: (r) => r.id, source: localSource(rows, columns) });
  table.setFilter("customer", { text: "ada" });
  table.setFilter("total", { min: 100 });
  table.setFilter("status", { in: ["paid", "open"] });
  return (
    <section class="ui-page" data-ui={ui} data-theme={theme}>
      <b>
        {ui}, {theme}
      </b>
      <TextFilter label="Customer" value={signal<Filter>({})} placeholder="Name" />
      <NumberRange label="Total" value={signal<Filter>({ min: 100 })} />
      <MultiSelect
        id={`${id}-status`}
        label="Status"
        value={signal<Filter>({ in: ["paid", "open"] })}
        items={STATUS}
      />
      <DateRange
        id={`${id}-day`}
        label="Day"
        value={signal<Filter>({ from: "2026-12-08", to: "2026-12-17" })}
      />
      <Autocomplete
        id={`${id}-auto`}
        label="Customer"
        value={signal("")}
        items={[...new Set(rows.map((r) => r.customer))]
          .sort()
          .map((x) => ({ value: x, label: x }))}
        placeholder="Type a name"
      />
      <FilterChips table={table} />
    </section>
  );
}
render(document.getElementById("app")!, () => (
  <>
    {["soft", "quiet", "ticket"].flatMap((ui) =>
      ["light", "dark"].map((theme) => <Panel ui={ui} theme={theme} />),
    )}
  </>
));
