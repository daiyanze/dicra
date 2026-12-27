/**
 * Every component in every state it has. A new component gets a part here: test/gallery.test.ts looks for each one that src/index.ts exports.
 * What a pointer or a key does (hover, focus, open) is there to be tried; what the page can set is on show.
 */
import "dicra/filters";
import {
  action,
  AreaChart,
  ask,
  Autocomplete,
  Badge,
  BarChart,
  Button,
  Card,
  Check,
  Chips,
  createPalette,
  createSelect,
  createTable,
  DataTable,
  DateRange,
  Dialog,
  Facts,
  Field,
  FilterChips,
  Form,
  LineChart,
  LinkTabs,
  localSource,
  MultiSelect,
  NumberRange,
  onCleanup,
  onMount,
  PageHead,
  signal,
  Skeleton,
  Sparkline,
  StatCard,
  TableFilter,
  Tabs,
  TextFilter,
  Tip,
  toast,
  virtualRows,
  type Child,
  type Column,
  type Filter,
  type SelectItem,
  type Source,
  type TableOptions,
  type Values,
} from "dicra";
import { orders, type Order } from "../table/rows";
import { address } from "dicra";

export interface State {
  name: string;
  draw: () => Child;
  /** Takes the whole width. */ wide?: boolean;
}
export interface Part {
  id: string;
  title: string;
  states: State[];
}

const Dots = () => (
  <svg viewBox="0 0 16 16" fill="currentColor">
    <circle cx="3" cy="8" r="1.5" />
    <circle cx="8" cy="8" r="1.5" />
    <circle cx="13" cy="8" r="1.5" />
  </svg>
);
const money = (n: number, short = false) =>
  n.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    ...(short
      ? { notation: "compact", maximumFractionDigits: 1 }
      : { minimumFractionDigits: Number.isInteger(n) ? 0 : 2 }),
  });
const STATUS: SelectItem[] = ["Paid", "Shipped", "Open", "Refunded"].map((label) => ({
  value: label.toLowerCase(),
  label,
}));
const TONE = { paid: "good", open: "warn", refunded: "bad" } as Record<
  string,
  "good" | "warn" | "bad" | undefined
>;

// select: the app's own markup round createSelect
const SORTS: SelectItem[] = [
  { value: "new", label: "Newest" },
  { value: "users", label: "Most users" },
  { value: "revenue", label: "Revenue", disabled: true },
  { value: "name", label: "Name" },
];
function Select(p: {
  label: string;
  first: string;
  disabled?: () => boolean;
  placeholder?: string;
}) {
  const s = createSelect({
    id: `sel-${p.label.toLowerCase().replaceAll(" ", "-")}`,
    items: SORTS,
    value: signal(p.first),
    disabled: p.disabled,
  });
  return (
    <div class="sel">
      <label {...s.label}>{p.label}</label>
      <button {...s.trigger}>
        <span>{() => s.selected.value?.label ?? p.placeholder}</span>
      </button>
      <div {...s.list}>
        {SORTS.map((x) => (
          <div {...s.option(x)}>{x.label}</div>
        ))}
      </div>
    </div>
  );
}

// table
const rows = orders(500),
  columns: Column<Order>[] = [
    { key: "customer", label: "Customer", filter: "text", width: "12rem" },
    {
      key: "status",
      label: "State",
      filter: "choice",
      cell: (r) => <Badge tone={TONE[r.status]}>{r.status}</Badge>,
    },
    { key: "total", label: "Total", filter: "number", align: "end", cell: (r) => money(r.total) },
    { key: "day", label: "Day", filter: "date" },
    { key: "note", label: "Note", sort: false, hidden: true },
  ];
const never: Source<Order> = () => new Promise(() => {}),
  away: Source<Order> = async () => {
    throw new Error("The server is away.");
  };
const Orders = ({
  label,
  source = localSource(rows, columns),
  options,
  ...show
}: { label: string; source?: Source<Order>; options?: Partial<TableOptions<Order>> } & Omit<
  Parameters<typeof DataTable<Order>>[0],
  "table" | "label"
>) => (
  <div style="--tbl-max-h:300px">
    <DataTable
      table={createTable({ columns, key: (r) => r.id, source, size: 5, ...options })}
      label={label}
      {...show}
    />
  </div>
);
function Filtered() {
  const table = createTable({
    columns,
    key: (r) => r.id,
    source: localSource(rows, columns),
    size: 5,
  });
  table.setFilter("status", { in: ["paid", "open"] });
  table.setFilter("total", { min: 100 });
  return (
    <>
      <div class="row" style="margin-bottom:var(--ui-space-3)">
        <TableFilter table={table} column="customer" />
        <TableFilter table={table} column="status" />
      </div>
      <FilterChips table={table} />
    </>
  );
}

function Picked() {
  const list = signal(["Ada Lopez", "Bo Berg", "Chen Kim"]);
  return (
    <Chips
      label="Customers"
      items={() => list.value.map((x) => ({ value: x, label: x }))}
      remove={(v) => {
        list.value = list.value.filter((x) => x !== v);
      }}
      clear={() => {
        list.value = [];
      }}
    />
  );
}

// charts
const wave = (i: number, seed: number) =>
  0.5 + 0.3 * Math.sin(i / 9 + seed) + 0.2 * Math.sin(i * 1.7 + seed * 3);
const days = Array.from({ length: 40 }, (_, i) => ({
  day: new Date(Date.UTC(2026, 10, 1 + i)).toISOString().slice(0, 10),
  web: Math.round(900 + 700 * wave(i, 1)),
  shop: Math.round(400 + 500 * wave(i, 2)),
  phone: i > 14 && i < 19 ? null : Math.round(90 + 200 * wave(i, 4)),
}));
const months = Array.from({ length: 8 }, (_, i) => ({
  month: `2026-${String(i + 1).padStart(2, "0")}`,
  web: 21000 + 900 * i,
  shop: 14000 - 600 * i,
  phone: 6000,
  lost: -3000 - 400 * i,
}));
const countries = [
  { name: "United States", sales: 48210 },
  { name: "Germany", sales: 21903 },
  { name: "Japan", sales: 18444 },
  { name: "Brazil", sales: 7015 },
];
const THREE = [
  { key: "web", label: "Web" },
  { key: "shop", label: "Shop" },
  { key: "phone", label: "Phone" },
] as const;

// form
const failing = action(async (_: Values) => {
    throw new Error("Another shop has that name.");
  }),
  sending = action((_: Values) => new Promise<void>(() => {})),
  saving = action(async (_: Values) => {
    toast("Saved");
  });

/** Sends the form in it once it is on the page, and leaves the focus and the scrolling where they were. */
const sent = (el: HTMLElement) =>
  onMount(() => {
    const timer = setTimeout(() => {
      const was = document.activeElement as HTMLElement,
        page = el.closest("main"),
        top = page?.scrollTop ?? 0;
      el.querySelector("form")!.requestSubmit();
      if (was === document.body) (document.activeElement as HTMLElement).blur();
      else was.focus();
      if (page) page.scrollTop = top;
    });
    onCleanup(() => clearTimeout(timer));
  });

function Dialogs({ side }: { side?: "right" | "left" }) {
  const open = signal(false);
  return (
    <>
      <Button
        onClick={() => {
          open.value = true;
        }}
      >
        {side ? `At the ${side}` : "In the middle"}
      </Button>
      <Dialog
        open={open}
        side={side}
        title="Order 1042"
        actions={
          <Button
            kind="main"
            onClick={() => {
              open.value = false;
            }}
          >
            Done
          </Button>
        }
      >
        {() => (
          <Facts
            items={[
              ["Customer", "Ada Lopez"],
              ["State", <Badge tone="good">Paid</Badge>],
            ]}
          />
        )}
      </Dialog>
    </>
  );
}
const palette = createPalette({
  placeholder: "Go to a part",
  items: (q) =>
    PARTS.filter((p) => p.title.toLowerCase().includes(q.toLowerCase())).map((p) => ({
      group: "Parts",
      label: p.title,
      run: () => {
        location.href = address.href(`/${p.id}`);
      },
    })),
});

export const PARTS: Part[] = [
  {
    id: "button",
    title: "Button",
    states: [
      {
        name: "kinds",
        draw: () => (
          <Row>
            <Button kind="main">Main</Button>
            <Button>Ordinary</Button>
            <Button kind="danger">Danger</Button>
            <Button kind="quiet">Quiet</Button>
          </Row>
        ),
      },
      {
        name: "small",
        draw: () => (
          <Row>
            <Button size="small" kind="main">
              Main
            </Button>
            <Button size="small">Ordinary</Button>
            <Button size="small" kind="danger">
              Danger
            </Button>
            <Button size="small" kind="quiet">
              Quiet
            </Button>
          </Row>
        ),
      },
      {
        name: "disabled",
        draw: () => (
          <Row>
            <Button disabled kind="main">
              Main
            </Button>
            <Button disabled>Ordinary</Button>
            <Button disabled kind="danger">
              Danger
            </Button>
            <Button disabled kind="quiet">
              Quiet
            </Button>
          </Row>
        ),
      },
      {
        name: "busy",
        draw: () => (
          <Row>
            <Button busy={() => true} kind="main">
              Saving
            </Button>
            <Button busy={() => true}>Refreshing</Button>
          </Row>
        ),
      },
      {
        name: "icon, icon alone, link",
        draw: () => (
          <Row>
            <Button icon={<Dots />}>More</Button>
            <Button icon={<Dots />} label="More" />
            <Button href="/button">A link</Button>
          </Row>
        ),
      },
    ],
  },
  {
    id: "form",
    title: "Form, Field, Check",
    states: [
      {
        name: "every kind of field",
        draw: () => (
          <Form action={saving} values={{ name: "Corner shop", plan: "b", open: true }}>
            <Field name="name" label="Text" required hint="With a line that helps" />
            <Field
              name="plan"
              label="One of these"
              options={[
                { value: "a", label: "Small" },
                { value: "b", label: "Large" },
              ]}
            />
            <div class="form-row">
              <Field name="tax" label="Number" type="number" min={0} placeholder="0" />
              <Field name="day" label="Day" type="date" />
            </div>
            <Field name="note" label="Lines" type="textarea" rows={2} />
            <Check name="open" label="A switch" toggle hint="Takes effect when saved" />
            <Check name="weekly" label="A checkbox" />
          </Form>
        ),
      },
      {
        name: "failed checks",
        draw: () => (
          <div ref={sent}>
            <Form
              action={saving}
              rules={{ mail: (v) => !String(v).includes("@") && "An address has an @ in it." }}
              values={{ mail: "ada" }}
            >
              <Field name="mail" label="Email" />
            </Form>
          </div>
        ),
      },
      {
        name: "refused by the server",
        draw: () => {
          void failing.run({});
          return (
            <Form action={failing} values={{ shop: "Taken" }}>
              <Field name="shop" label="Name" />
            </Form>
          );
        },
      },
      {
        name: "being sent",
        draw: () => {
          void sending.run({});
          return (
            <Form action={sending} values={{ sent: "Corner shop" }}>
              <Field name="sent" label="Name" />
            </Form>
          );
        },
      },
      {
        name: "disabled",
        draw: () => (
          <Form action={saving} actions="none">
            <Field name="off" label="Name" disabled placeholder="Not now" />
            <Check name="off-check" label="Not now" disabled />
            <Check name="off-switch" label="Not now" toggle disabled />
          </Form>
        ),
      },
    ],
  },
  {
    id: "select",
    title: "Select",
    states: [
      { name: "chosen", draw: () => <Select label="Sort by" first="users" /> },
      {
        name: "nothing chosen",
        draw: () => <Select label="Then by" first="" placeholder="Choose" />,
      },
      {
        name: "disabled",
        draw: () => <Select label="Not now" first="new" disabled={() => true} />,
      },
    ],
  },
  {
    id: "filters",
    title: "Filters",
    states: [
      {
        name: "text",
        draw: () => <TextFilter label="Customer" value={signal<Filter>({})} placeholder="Name" />,
      },
      {
        name: "numbers",
        draw: () => <NumberRange label="Total" value={signal<Filter>({ min: 100 })} />,
      },
      {
        name: "several of a list, empty",
        draw: () => <MultiSelect label="State" value={signal<Filter>({})} items={STATUS} />,
      },
      {
        name: "several of a list, chosen",
        draw: () => (
          <MultiSelect
            label="State"
            value={signal<Filter>({ in: ["paid", "open"] })}
            items={STATUS}
          />
        ),
      },
      {
        name: "one of many",
        draw: () => (
          <Autocomplete
            label="Customer"
            value={signal("")}
            items={[...new Set(rows.map((r) => r.customer))]
              .sort()
              .map((x) => ({ value: x, label: x }))}
            placeholder="Type a name"
          />
        ),
      },
      { name: "days, any", draw: () => <DateRange label="Day" value={signal<Filter>({})} /> },
      {
        name: "days, chosen",
        draw: () => (
          <DateRange label="Day" value={signal<Filter>({ from: "2026-12-08", to: "2026-12-17" })} />
        ),
      },
      { name: "chosen things to take out again", draw: () => <Picked /> },
      { name: "of a table, and the ones that are on", wide: true, draw: () => <Filtered /> },
    ],
  },
  {
    id: "table",
    title: "DataTable",
    states: [
      {
        name: "rows to pick, filters, chips, columns to choose",
        wide: true,
        draw: () => (
          <Orders
            label="Orders"
            options={{ select: true, sizes: [5, 10, 25], sort: { key: "day", dir: "desc" } }}
            chooser
            chips
          />
        ),
      },
      {
        name: "two at most, a row over the others",
        wide: true,
        draw: () => (
          <Orders
            label="Orders to compare"
            options={{ select: { max: 2, label: (r) => `Compare order ${r.id}` } }}
            filters="none"
            banner={<b>Prices without tax</b>}
          />
        ),
      },
      {
        name: "rows that open",
        wide: true,
        draw: () => (
          <Orders
            label="Orders with their lines"
            options={{
              select: true,
              expand: { value: signal(new Set([2])), label: (r) => `Lines of order ${r.id}` },
            }}
            filters="none"
            detail={(r) => (
              <Facts
                items={[
                  ["Order", r.value.id],
                  ["Placed", r.value.day],
                  ["Note", r.value.note || "None"],
                ]}
              />
            )}
          />
        ),
      },
      {
        name: "waiting for the first rows",
        wide: true,
        draw: () => <Orders label="Orders, waiting" source={never} filters="none" />,
      },
      {
        name: "no rows",
        wide: true,
        draw: () => (
          <Orders
            label="Orders, none"
            source={localSource([], columns)}
            filters="none"
            empty="No orders yet."
          />
        ),
      },
      {
        name: "the server failed",
        wide: true,
        draw: () => <Orders label="Orders, failed" source={away} filters="none" />,
      },
      {
        name: "500 rows on one page, only those on screen drawn",
        wide: true,
        draw: () => (
          <Orders
            label="Orders, all"
            options={{ size: Infinity }}
            filters="none"
            rows={virtualRows({ rowHeight: 36 })}
          />
        ),
      },
      {
        name: "cards in a narrow place",
        draw: () => (
          <Orders label="Orders, as cards" options={{ size: 2 }} filters="none" narrow="cards" />
        ),
      },
    ],
  },
  {
    id: "charts",
    title: "Charts",
    states: [
      {
        name: "lines, one with a gap",
        wide: true,
        draw: () => <LineChart label="Orders a day" data={days} x="day" series={THREE} />,
      },
      {
        name: "area",
        draw: () => (
          <AreaChart
            label="Web orders"
            data={days}
            x="day"
            series={[THREE[0]]}
            smooth
            height={180}
          />
        ),
      },
      {
        name: "areas on one another",
        draw: () => (
          <AreaChart
            label="Sales by channel"
            data={months}
            x="month"
            stacked
            series={THREE}
            format={money}
            height={180}
          />
        ),
      },
      {
        name: "bars side by side",
        draw: () => (
          <BarChart
            label="Sales by channel, a month"
            data={months.slice(-4)}
            x="month"
            series={THREE}
            format={money}
            height={180}
          />
        ),
      },
      {
        name: "bars on one another, some below zero",
        draw: () => (
          <BarChart
            label="Won and lost"
            data={months}
            x="month"
            stacked
            series={[
              { key: "web", label: "Won" },
              { key: "lost", label: "Lost" },
            ]}
            format={money}
            height={180}
          />
        ),
      },
      {
        name: "bars across",
        draw: () => (
          <BarChart
            label="Sales by country"
            data={countries}
            x="name"
            across
            series={[{ key: "sales", label: "Sales" }]}
            format={money}
          />
        ),
      },
      {
        name: "newer rows on their way",
        draw: () => (
          <LineChart
            label="Orders, being read again"
            data={days}
            x="day"
            series={[THREE[1]]}
            busy={() => true}
            height={180}
          />
        ),
      },
      {
        name: "nothing to show",
        draw: () => (
          <LineChart
            label="No orders"
            data={[] as typeof days}
            x="day"
            series={[THREE[0]]}
            height={120}
          />
        ),
      },
      {
        name: "small lines",
        draw: () => (
          <Row>
            <Sparkline label="Web" values={days.map((d) => d.web)} area />
            <Sparkline label="Phone" values={days.map((d) => d.phone)} color={2} />
          </Row>
        ),
      },
    ],
  },
  {
    id: "cards",
    title: "Card, StatCard, Skeleton",
    states: [
      {
        name: "good news, with a line and a link",
        draw: () => (
          <StatCard
            label="Revenue"
            value="$12.4K"
            change={0.12}
            note="from last month"
            trend={[5, 6, 4, 7, 8, 6, 9, 11, 10, 12]}
            href="/cards"
          />
        ),
      },
      {
        name: "up is bad news",
        draw: () => (
          <StatCard label="Refunds" value="38" change={0.041} good="down" note="from last month" />
        ),
      },
      {
        name: "neither",
        draw: () => (
          <StatCard
            label="Visitors"
            value="1,284"
            change={-0.2}
            good="none"
            note="from last month"
          />
        ),
      },
      {
        name: "the same as before",
        draw: () => <StatCard label="Shops" value="12" change={0} note="from last month" />,
      },
      {
        name: "on its way",
        draw: () => <StatCard label="Orders" value="0" change={0} loading={() => true} />,
      },
      {
        name: "a card with something to do",
        draw: () => (
          <Card title="Reports" level={3} actions={<Button size="small">Export</Button>}>
            <p>What the card holds.</p>
          </Card>
        ),
      },
      {
        name: "a card without a title",
        draw: () => (
          <Card>
            <p>What the card holds.</p>
          </Card>
        ),
      },
      { name: "lines on their way", draw: () => <Skeleton lines={3} label="Loading" /> },
      { name: "a box on its way", draw: () => <Skeleton height="80px" /> },
    ],
  },
  {
    id: "page",
    title: "PageHead, Facts, Badge",
    states: [
      {
        name: "the head of a page",
        wide: true,
        draw: () => (
          <PageHead
            title="Order 1042"
            tabTitle={false}
            back={{ href: "/page", label: "Orders" }}
            actions={
              <>
                <Button kind="main">Ship</Button>
                <Button kind="danger">Refund</Button>
              </>
            }
          >
            Placed on 5 December
          </PageHead>
        ),
      },
      {
        name: "the fields of one thing",
        wide: true,
        draw: () => (
          <Facts
            items={[
              ["Customer", "Ada Lopez"],
              ["State", <Badge tone="good">Paid</Badge>],
              ["Total", "$1,825.51"],
              ["Note", null],
            ]}
          />
        ),
      },
      {
        name: "states in a word",
        draw: () => (
          <Row>
            <Badge>Shipped</Badge>
            <Badge tone="good">Paid</Badge>
            <Badge tone="warn">Open</Badge>
            <Badge tone="bad">Refunded</Badge>
          </Row>
        ),
      },
    ],
  },
  {
    id: "tabs",
    title: "Tabs, LinkTabs",
    states: [
      {
        name: "links to views with addresses, and a choice within one",
        draw: () => (
          <>
            <LinkTabs
              label="Lists"
              now="tabs"
              items={[
                { value: "tabs", label: "Tabs", href: "/tabs" },
                { value: "table", label: "Table", href: "/table" },
              ]}
            />
            <LinkTabs
              kind="group"
              label="Window"
              now="7"
              items={[
                { value: "7", label: "7 days", href: "/tabs?d=7" },
                { value: "30", label: "30 days", href: "/tabs?d=30" },
              ]}
            />
          </>
        ),
      },
      {
        name: "one of them cannot be opened",
        draw: () => (
          <Tabs
            label="Reports"
            value={signal("sales")}
            items={[
              { value: "sales", label: "Sales", panel: () => <p>Sales go here.</p> },
              { value: "users", label: "Users", panel: () => <p>Users go here.</p> },
              { value: "none", label: "Nothing yet", disabled: true, panel: () => null },
            ]}
          />
        ),
      },
    ],
  },
  {
    id: "over",
    title: "Dialog, Tip, toast, palette",
    states: [
      {
        name: "a dialog",
        draw: () => (
          <Row>
            <Dialogs />
            <Dialogs side="right" />
            <Dialogs side="left" />
          </Row>
        ),
      },
      {
        name: "a question",
        draw: () => (
          <Row>
            <Button
              onClick={async () => {
                toast((await ask({ title: "Send the report?", yes: "Send" })) ? "Yes" : "No");
              }}
            >
              Ask
            </Button>
            <Button
              kind="danger"
              onClick={async () => {
                toast(
                  (await ask({
                    title: "Delete 3 orders?",
                    text: "They cannot be brought back.",
                    yes: "Delete",
                    danger: true,
                  }))
                    ? "Deleted"
                    : "Kept",
                );
              }}
            >
              Ask before deleting
            </Button>
          </Row>
        ),
      },
      {
        name: "a tip: point at it, or reach it with Tab",
        draw: () => (
          <Tip text="Read again every hour">
            <Button icon={<Dots />} label="More" />
          </Tip>
        ),
      },
      {
        name: "a line that leaves by itself",
        draw: () => <Button onClick={() => toast("Saved")}>Save</Button>,
      },
      {
        name: "the command palette",
        draw: () => <Button onClick={() => palette.open()}>Go to…</Button>,
      },
    ],
  },
];

function Row({ children }: { children: Child }) {
  return <div class="row">{children}</div>;
}
