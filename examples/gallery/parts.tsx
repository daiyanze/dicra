/**
 * Every component in every state it has. A new component gets a part here: test/gallery.test.ts looks for each one that src/index.ts exports.
 * What a pointer or a key does (hover, focus, open) is there to be tried; what the page can set is on show.
 */
import "dicranum/filters";
import {
  CodeBlock,
  DateTimeField,
  PeriodField,
  TextField,
  columnWidths,
  csvButton,
  groupRows,
  PickedBar,
  saveCsv,
  Approval,
  Chat,
  Composer,
  Markdown,
  Message,
  Sources,
  Suggestions,
  Thinking,
  ToolCall,
  Cascader,
  ColorField,
  EditCell,
  Gauge,
  Heatmap,
  ScatterChart,
  Transfer,
  TreeSelect,
  PieChart,
  QrCode,
  SortList,
  Split,
  TagsField,
  Timeline,
  Tree,
  Carousel,
  choose,
  Fab,
  Keypad,
  LoadMore,
  NavBar,
  PullRefresh,
  Screen,
  Sheet,
  SwipeActions,
  TabBar,
  viewImages,
  Wheel,
  Wheels,
  CodeField,
  ContextMenu,
  CopyButton,
  FileField,
  HoverCard,
  Menubar,
  Prose,
  Rating,
  Ratio,
  ScrollArea,
  Slider,
  Steps,
  TimeField,
  Toolbar,
  Accordion,
  Alert,
  Avatar,
  Breadcrumbs,
  DateField,
  Divider,
  Empty,
  Item,
  Kbd,
  List,
  Menu,
  NumberField,
  Pagination,
  PasswordField,
  Popup,
  Progress,
  RadioGroup,
  SearchField,
  Segmented,
  Spinner,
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
  type CascadeItem,
  type Child,
  type Column,
  type Filter,
  type SelectItem,
  type Source,
  type TableOptions,
  type TreeItem,
  type Values,
} from "dicranum";
import {
  BarButton,
  BarGuest,
  CodePad,
  createGameMenu,
  GameAsk,
  GameBar,
  GameItem,
  GameList,
  GameScreen,
  GameTabs,
  KeyHint,
  KeyRow,
  NumberRow,
  OptionRow,
  PickCards,
  PickGrid,
  PickPreview,
  RoomList,
  RoomPeople,
  SwitchRow,
} from "dicranum/game";
import { orders, type Order } from "../table/rows";
import { address } from "dicranum";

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
        name: "names over several columns",
        wide: true,
        draw: () => <Seasons />,
      },
      {
        name: "rows under rows",
        wide: true,
        draw: () => <Accounts />,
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
        draw: () => (
          <Row>
            <Button onClick={() => toast("Saved")}>Save</Button>
            <Button
              onClick={() =>
                toast("3 orders deleted", {
                  action: { label: "Undo", run: () => toast("Brought back", { tone: "good" }) },
                })
              }
            >
              Delete
            </Button>
            <Button onClick={() => toast("Could not send", { tone: "bad" })}>Send</Button>
          </Row>
        ),
      },
      {
        name: "the command palette",
        draw: () => <Button onClick={() => palette.open()}>Go to…</Button>,
      },
    ],
  },
  {
    id: "choice",
    title: "RadioGroup, Segmented",
    states: [
      {
        name: "one of a few",
        draw: () => (
          <RadioGroup
            label="Plan"
            value={signal("b")}
            options={[
              { value: "a", label: "Small", hint: "Up to 100 orders a month" },
              { value: "b", label: "Large", hint: "As many as you like" },
              { value: "c", label: "By contract", disabled: true },
            ]}
          />
        ),
      },
      {
        name: "beside one another",
        draw: () => (
          <RadioGroup
            row
            label="Size"
            hint="Of the parcel"
            value={signal("m")}
            options={[
              { value: "s", label: "S" },
              { value: "m", label: "M" },
              { value: "l", label: "L" },
            ]}
          />
        ),
      },
      {
        name: "in one box",
        draw: () => (
          <Segmented
            label="Span"
            value={signal("week")}
            options={[
              { value: "day", label: "Day" },
              { value: "week", label: "Week" },
              { value: "year", label: "Year", disabled: true },
            ]}
          />
        ),
      },
    ],
  },
  {
    id: "input",
    title: "TextField, NumberField, PasswordField, SearchField, DateField",
    states: [
      {
        name: "text before and after",
        draw: () => (
          <Row>
            <TextField label="Website" before="https://" value={signal("moss.example")} />
            <TextField label="Price" after="元" inputmode="decimal" value={signal("128")} />
          </Row>
        ),
      },
      {
        name: "a choice before the text",
        draw: () => (
          <TextField
            label="Phone"
            type="tel"
            before={
              <select aria-label="Country">
                <option>+86</option>
                <option>+81</option>
              </select>
            }
            value={signal("138 0013 8000")}
          />
        ),
      },
      {
        name: "a number",
        draw: () => (
          <NumberField label="Tax" value={signal(7.5)} min={0} max={30} step={0.5} unit="%" />
        ),
      },
      {
        name: "a password",
        draw: () => (
          <PasswordField label="Password" autocomplete="current-password" value={signal("moss")} />
        ),
      },
      {
        name: "words to look for",
        draw: () => (
          <SearchField label="Search orders" placeholder="Name or number" value={signal("Ada")} />
        ),
      },
      {
        name: "a day",
        draw: () => <DateField label="Delivery" value={signal("2026-12-24")} min="2026-12-05" />,
      },
      {
        name: "not to be changed",
        draw: () => (
          <Row>
            <NumberField label="Pieces" value={signal(3)} disabled />
            <DateField label="Sent" value={signal("2026-12-01")} disabled />
          </Row>
        ),
      },
    ],
  },
  {
    id: "when",
    title: "DateTimeField, PeriodField",
    states: [
      {
        name: "a day and a time",
        draw: () => (
          <DateTimeField
            label="Pick up at"
            value={signal("2026-12-24T14:30")}
            min="2026-12-05T09:00"
            step={900}
          />
        ),
      },
      {
        name: "a day and a time, not to be changed",
        draw: () => <DateTimeField label="Sent at" value={signal("2026-12-01T08:05")} disabled />,
      },
      {
        name: "a month",
        draw: () => <PeriodField by="month" label="Month" value={signal("2026-12")} />,
      },
      {
        name: "a quarter",
        draw: () => (
          <PeriodField by="quarter" label="Quarter" value={signal("2026-Q3")} max="2026-Q4" />
        ),
      },
      {
        name: "a year",
        draw: () => <PeriodField by="year" label="Year" value={signal("")} />,
      },
    ],
  },
  {
    id: "menu",
    title: "Menu, Popup",
    states: [
      {
        name: "things to do",
        draw: () => <OrderMenu />,
      },
      {
        name: "a small box",
        draw: () => (
          <Popup label="Filters" button={<Button>Filters</Button>}>
            {() => (
              <div class="stack">
                <TextFilter label="Name" value={signal<Filter>({})} />
                <NumberRange label="Total" value={signal<Filter>({})} />
              </div>
            )}
          </Popup>
        ),
      },
    ],
  },
  {
    id: "notice",
    title: "Alert, Progress, Spinner, Empty",
    states: [
      {
        name: "messages that stay",
        wide: true,
        draw: () => (
          <div class="stack">
            <Alert title="Prices change on 1 January">
              Orders placed before keep the old ones.
            </Alert>
            <Alert tone="good" title="The report was sent" onClose={() => {}} />
            <Alert
              tone="warn"
              title="Your card runs out this month"
              actions={<Button size="small">Renew</Button>}
            >
              Orders stop on 1 January.
            </Alert>
            <Alert tone="bad">The server could not be reached. What you see is from 09:41.</Alert>
          </div>
        ),
      },
      {
        name: "how far it is",
        draw: () => (
          <div class="stack">
            <Progress label="Uploading" value={0.62} />
            <Progress label="Orders sent" value={1} text={() => "8 of 8"} tone="good" />
            <Progress label="Counting" value={null} />
          </div>
        ),
      },
      {
        name: "how far it is, in a ring",
        draw: () => (
          <Row>
            <Progress ring label="Space" value={0.35} />
            <Progress ring label="Full" value={0.94} tone="bad" />
            <Progress ring label="Counting" value={null} />
          </Row>
        ),
      },
      {
        name: "a moment",
        draw: () => (
          <Row>
            <Spinner size="small" label="Loading" />
            <Spinner label="Loading" />
            <Spinner size="large" label="Loading" />
          </Row>
        ),
      },
      {
        name: "nothing in it yet",
        draw: () => (
          <Empty title="No orders yet" actions={<Button kind="main">New order</Button>}>
            They show here as they come in.
          </Empty>
        ),
      },
    ],
  },
  {
    id: "fold",
    title: "Accordion",
    states: [
      {
        name: "parts that open",
        draw: () => (
          <Accordion
            items={[
              { title: "Shipping", open: true, panel: () => <p>Two days, five abroad.</p> },
              { title: "Returns", note: "30 days", panel: () => <p>Free of charge.</p> },
            ]}
          />
        ),
      },
      {
        name: "one at a time",
        draw: () => (
          <Accordion
            one
            items={[
              { title: "Can I pay later?", panel: () => <p>Within 14 days.</p> },
              { title: "Do you deliver on Sundays?", panel: () => <p>No.</p> },
            ]}
          />
        ),
      },
    ],
  },
  {
    id: "ways",
    title: "Breadcrumbs, Pagination, Steps",
    states: [
      {
        name: "the way here",
        draw: () => (
          <Breadcrumbs
            items={[
              { label: "All of them", href: "/" },
              { label: "Table", href: "/table" },
              { label: "Order 1042" },
            ]}
          />
        ),
      },
      {
        name: "steps",
        wide: true,
        draw: () => (
          <Steps
            label="Order"
            now={1}
            items={[
              { title: "Basket", note: "3 things", href: "/ways" },
              { title: "Address" },
              { title: "Pay" },
            ]}
          />
        ),
      },
      {
        name: "steps under one another",
        draw: () => (
          <Steps
            down
            label="Parcel"
            now={2}
            items={[
              { title: "Packed", note: "Monday" },
              { title: "Sent", note: "Tuesday" },
              { title: "On its way" },
              { title: "There" },
            ]}
          />
        ),
      },
      {
        name: "pages",
        wide: true,
        draw: () => <Pagination page={signal(6)} pages={20} />,
      },
      {
        name: "pages in a narrow place",
        draw: () => (
          <div style="width:260px">
            <Pagination page={signal(6)} pages={20} />
          </div>
        ),
      },
    ],
  },
  {
    id: "item",
    title: "List, Avatar, Divider, Kbd",
    states: [
      {
        name: "a list",
        draw: () => (
          <List label="People">
            <Item
              start={<Avatar quiet name="Ada Lovelace" />}
              title="Ada Lovelace"
              note="Owner"
              href="/item"
            />
            <Item
              start={<Avatar quiet name="Chen Wei" />}
              title="Chen Wei"
              note="Sends the parcels"
              end={<Badge tone="good">Here</Badge>}
              onClick={() => toast("Chen Wei")}
            />
            <Item title="Seats" end="2 of 5" />
          </List>
        ),
      },
      {
        name: "faces",
        draw: () => (
          <Row>
            <Avatar size="small" name="Ada Lovelace" />
            <Avatar name="陈伟" />
            <Avatar size="large" name="Emil" />
            <Avatar square name="Corner Shop" />
          </Row>
        ),
      },
      {
        name: "lines",
        draw: () => (
          <div class="stack">
            <Divider />
            <Divider label="or" />
            <div style="display:flex;gap:12px">
              Paid <Divider upright /> Sent
            </div>
          </div>
        ),
      },
      {
        name: "keys",
        draw: () => (
          <Row>
            <Kbd keys="Mod+K" />
            <Kbd keys="Shift+Enter" />
            <Kbd keys="Esc" />
          </Row>
        ),
      },
    ],
  },
  {
    id: "entry",
    title: "Slider, Rating, CodeField, FileField",
    states: [
      {
        name: "one number",
        draw: () => <Slider label="Volume" value={signal(40)} text={(v) => `${v}%`} />,
      },
      {
        name: "two ends",
        draw: () => (
          <Slider
            label="Price"
            value={signal<[number, number]>([80, 320])}
            max={500}
            step={10}
            text={(v) => `$${v}`}
          />
        ),
      },
      {
        name: "stars to give, stars that were given",
        draw: () => (
          <div class="stack">
            <Rating label="How was it?" value={signal(3)} />
            <span>
              <Rating label="Rated" value={4.3} /> 4.3
            </span>
          </div>
        ),
      },
      {
        name: "a code from a message",
        draw: () => <CodeField label="The code we sent you" value={signal("482")} />,
      },
      {
        name: "files",
        wide: true,
        draw: () => (
          <FileField
            label="Photos"
            hint="JPEG or PNG, up to 5 MB each"
            accept="image/*"
            maxSize={5e6}
            multiple
            value={signal([new File(["x".repeat(52000)], "front.png", { type: "image/png" })])}
          />
        ),
      },
      {
        name: "a time",
        draw: () => <TimeField label="Pick up at" value={signal("14:30")} step={900} />,
      },
    ],
  },
  {
    id: "bars",
    title: "Menubar, Toolbar, ContextMenu, HoverCard",
    states: [
      {
        name: "the menus of an app",
        draw: () => (
          <Menubar
            label="Report"
            menus={[
              {
                label: "File",
                items: [
                  { label: "New", hint: <Kbd keys="Mod+N" />, run: () => toast("New") },
                  { label: "Print", run: () => toast("Print") },
                ],
              },
              { label: "Edit", items: [{ label: "Undo", run: () => toast("Undo") }] },
              { label: "Help", items: [{ label: "Keys", run: () => toast("Keys") }] },
            ]}
          />
        ),
      },
      {
        name: "tools over a text",
        draw: () => (
          <Toolbar label="Text">
            <Button kind="quiet" size="small">
              Bold
            </Button>
            <Button kind="quiet" size="small">
              Italic
            </Button>
            <Divider upright />
            <Button kind="quiet" size="small">
              Link
            </Button>
          </Toolbar>
        ),
      },
      {
        name: "a right press, or a finger held on it",
        draw: () => (
          <ContextMenu
            label="Card"
            items={[
              { label: "Copy", run: () => toast("Copied") },
              { label: "Delete", danger: true, run: () => toast("Deleted") },
            ]}
          >
            <Card>Press here with the right button.</Card>
          </ContextMenu>
        ),
      },
      {
        name: "more about a link",
        draw: () => (
          <p>
            Packed by{" "}
            <HoverCard
              card={() => (
                <Item start={<Avatar quiet name="Chen Wei" />} title="Chen Wei" note="Since 2019" />
              )}
            >
              <a href="/item">Chen Wei</a>
            </HoverCard>
          </p>
        ),
      },
    ],
  },
  {
    id: "text",
    title: "Prose, ScrollArea, Ratio, CopyButton",
    states: [
      {
        name: "writing",
        draw: () => (
          <Prose>
            <h2>Moss</h2>
            <p>
              It has no roots. Water goes in <b>through the leaves</b>, as <a href="/text">here</a>.
            </p>
            <ul>
              <li>Shade</li>
              <li>
                Rain, or <code>water()</code>
              </li>
            </ul>
            <blockquote>
              <p>Dry for years, green in a minute.</p>
            </blockquote>
          </Prose>
        ),
      },
      {
        name: "a box that scrolls",
        draw: () => (
          <ScrollArea label="Lines" style="max-height:140px">
            <List>
              {Array.from({ length: 8 }, (_, i) => (
                <Item title={`Line ${i + 1}`} />
              ))}
            </List>
          </ScrollArea>
        ),
      },
      {
        name: "a box of one shape",
        draw: () => (
          <Ratio of={16 / 9}>
            <Skeleton height="100%" />
          </Ratio>
        ),
      },
      {
        name: "text to take along",
        draw: () => (
          <Row>
            <CopyButton text="bun add dicranum" />
            <CopyButton size="small" text="https://dicranum.dev">
              Copy the address
            </CopyButton>
          </Row>
        ),
      },
    ],
  },
  {
    id: "phone",
    title: "Screen, NavBar, TabBar, Fab",
    states: [
      {
        name: "an app on a phone",
        draw: () => <PhoneApp />,
      },
      {
        name: "a title too long for its bar",
        draw: () => (
          <NavBar
            title="Order 1042 of the shop at the corner of Main Street"
            back="/phone"
            end={<Button kind="quiet">Edit</Button>}
          />
        ),
      },
    ],
  },
  {
    id: "sheet",
    title: "Sheet, choose, Wheel, Keypad",
    states: [
      { name: "from the foot of the page", draw: () => <Sheets /> },
      {
        name: "one of a few things, from the foot",
        draw: () => (
          <Button
            onClick={async () => {
              const what = await choose({
                title: "Photo of the shop",
                items: [
                  { label: "Take one", value: "camera" },
                  { label: "From the album", value: "album" },
                  { label: "Remove it", value: "none", danger: true },
                ],
              });
              if (what) toast(`Chosen: ${what}`);
            }}
          >
            Change the photo
          </Button>
        ),
      },
      {
        name: "wheels",
        draw: () => (
          <Wheels label="Pick up at">
            <Wheel label="Day" value={signal("tue")} options={DAYS} />
            <Wheel label="Hour" value={signal("14")} options={count(24)} />
            <Wheel label="Minute" value={signal("30")} options={count(12, 5)} />
          </Wheels>
        ),
      },
      { name: "numbers to press", draw: () => <Sum /> },
    ],
  },
  {
    id: "touch",
    title: "PullRefresh, LoadMore, SwipeActions, data-press",
    states: [
      { name: "pull it down, scroll on, push a row aside", draw: () => <Mail /> },
      {
        name: "it gives under the finger",
        draw: () => (
          <div data-press>
            <Card title="Order 1042">Press and hold.</Card>
          </div>
        ),
      },
    ],
  },
  {
    id: "slides",
    title: "Carousel, viewImages",
    states: [
      { name: "a row to push through", draw: () => <Photos /> },
      {
        name: "the next one looks in",
        draw: () => (
          <Carousel
            label="Plans"
            part={0.8}
            slides={["Small", "Middle", "Large"].map((x) => (
              <Card title={x}>Up to 100 orders a day.</Card>
            ))}
          />
        ),
      },
    ],
  },
  {
    id: "tree",
    title: "Tree, SortList, Split",
    states: [
      { name: "things within things", draw: () => <Files /> },
      { name: "a box before each", draw: () => <Rights /> },
      { name: "put in another order", draw: () => <Stops /> },
      {
        name: "two parts with a line that moves",
        wide: true,
        draw: () => (
          <div style="height:200px;border:var(--ui-rule)">
            <Split
              label="Letters and the letter"
              at={signal(35)}
              start={
                <List>
                  {["Ada", "Chen Wei", "Grace"].map((x) => (
                    <Item title={x} />
                  ))}
                </List>
              }
              end={
                <p style="padding:0 16px">The line between them is moved, or the arrows do it.</p>
              }
            />
          </div>
        ),
      },
    ],
  },
  {
    id: "time",
    title: "Timeline, QrCode",
    states: [
      {
        name: "one after another",
        draw: () => (
          <Timeline
            label="Order 1042"
            items={[
              { title: "Delivered", time: "3 Dec, 11:20", tone: "good" },
              { title: "Nobody at home", time: "2 Dec, 16:05", note: "Left with a neighbour" },
              { title: "Packed", time: "1 Dec, 09:14", note: "By Chen Wei" },
            ]}
          />
        ),
      },
      {
        name: "an address for a phone",
        draw: () => (
          <QrCode label="Order 1042 on your phone" text="https://dicranum.dev/orders/1042" />
        ),
      },
    ],
  },
  {
    id: "pie",
    title: "PieChart",
    states: [
      {
        name: "parts of a whole",
        draw: () => <PieChart label="Orders by channel" data={CHANNELS} />,
      },
      {
        name: "a ring with the sum in it",
        draw: () => <PieChart ring label="Orders by channel" data={CHANNELS} />,
      },
      {
        name: "nothing in it yet",
        draw: () => (
          <PieChart ring label="Orders today" data={CHANNELS.map((p) => ({ ...p, value: 0 }))} />
        ),
      },
    ],
  },
  {
    id: "scatter",
    title: "ScatterChart, Heatmap, Gauge",
    states: [
      {
        name: "two numbers of each thing",
        wide: true,
        draw: () => (
          <ScatterChart
            label="Price and orders"
            data={GOODS}
            x="price"
            y="orders"
            xName="Price"
            yName="Orders a week"
            name="name"
            group="kind"
            xFormat={money}
          />
        ),
      },
      {
        name: "a third number as the size",
        draw: () => (
          <ScatterChart
            label="Price, orders and returns"
            data={GOODS.slice(0, 16)}
            x="price"
            y="orders"
            size="returns"
            xName="Price"
            yName="Orders a week"
            sizeName="Returns"
            name="name"
            xFormat={money}
            height={260}
          />
        ),
      },
      {
        name: "strong where there is much",
        wide: true,
        draw: () => (
          <Heatmap
            label="Orders by hour"
            data={HOURS}
            x="hour"
            y="day"
            value="orders"
            yName="Day"
          />
        ),
      },
      {
        name: "above and below zero, one missing",
        draw: () => (
          <Heatmap
            label="Change to the year before"
            data={CHANGE}
            x="month"
            y="shop"
            value="by"
            format={(n) => `${n > 0 ? "+" : ""}${n}%`}
          />
        ),
      },
      {
        name: "how full it is, and what that means",
        draw: () => (
          <Row>
            <Gauge
              label="Storage"
              value={412}
              max={500}
              format={(n) => `${n} GB`}
              bands={[
                { upTo: 350, tone: "good", label: "Plenty left" },
                { upTo: 450, tone: "warn", label: "Filling up" },
                { upTo: 500, tone: "bad", label: "Nearly full" },
              ]}
            />
            <Gauge label="Seats taken" value={18} max={40} />
          </Row>
        ),
      },
    ],
  },
  {
    id: "code",
    title: "CodeBlock",
    states: [
      {
        name: "code with its words in colour",
        wide: true,
        draw: () => <CodeBlock lang="ts" code={PROGRAM} />,
      },
      {
        name: "a file with numbers, two lines pointed out",
        wide: true,
        draw: () => <CodeBlock name="late.sql" lang="sql" code={QUERY} numbers marks={[3, 4]} />,
      },
      {
        name: "what changed",
        wide: true,
        draw: () => <CodeBlock name="config.json" lang="diff" code={PATCH} />,
      },
      {
        name: "long lines go on in the next",
        wide: true,
        draw: () => (
          <CodeBlock
            lang="sh"
            wrap
            code={
              'curl -s "https://api.example.com/orders?status=open&sort=day" -H "Accept: application/json" | jq ".[] | .id"   # the open ones'
            }
          />
        ),
      },
    ],
  },
  {
    id: "chat",
    title: "Chat, Message, Composer, Suggestions, Markdown, Sources, Thinking, ToolCall, Approval",
    states: [
      {
        name: "a talk",
        wide: true,
        draw: () => (
          <div style="height:460px">
            <Chat label="Ask about orders" foot={<Composer label="Question" onSend={() => {}} />}>
              <Message from="user">Which orders are late?</Message>
              <Message from="assistant" copy={LATE} onRetry={() => {}}>
                <Thinking text="Late means older than three days and not sent." seconds={4} />
                <ToolCall
                  label="Look up the open orders"
                  state="done"
                  note="7 of 64 orders"
                  input={{ table: "orders", where: { sent: null } }}
                />
                <Markdown text={LATE} sources={FOUND} />
                <Sources items={FOUND} />
              </Message>
            </Chat>
          </div>
        ),
      },
      {
        name: "questions to begin with",
        draw: () => (
          <Suggestions
            label="Try asking"
            items={[
              "Which orders are late?",
              { label: "Sales by month", text: "Show the sales of this year, month by month" },
              "What is low in stock?",
            ]}
            onPick={(text) => toast(text)}
          />
        ),
      },
      {
        name: "a list, a table, code, a source",
        wide: true,
        draw: () => <Markdown text={WRITTEN} sources={FOUND} />,
      },
      {
        name: "a chart in the text",
        draw: () => (
          <Markdown
            text={DRAWN}
            draw={{
              chart: (code) => (
                <BarChart
                  label="Sales by month"
                  data={JSON.parse(code) as { month: string; sales: number }[]}
                  x="month"
                  series={[{ key: "sales", label: "Sales" }]}
                  height={180}
                />
              ),
            }}
          />
        ),
      },
      {
        name: "still being written",
        draw: () => (
          <Message from="assistant" live>
            <Markdown text="Sales nearly **doubled since Ju" live />
          </Message>
        ),
      },
      {
        name: "an answer that broke off",
        draw: () => (
          <Message
            from="assistant"
            error="The connection was lost."
            onRetry={() => toast("Asked again")}
          >
            <Markdown text="Sales nearly **doubled** since" />
          </Message>
        ),
      },
      {
        name: "where to write, with files",
        draw: () => (
          <Composer
            label="Question"
            placeholder="Ask about orders"
            attach={{ accept: ".csv,image/*", maxSize: 5e6 }}
            onSend={(text, files) => toast(files.length ? `${text} (${files.length})` : text)}
          />
        ),
      },
      {
        name: "an answer is on its way",
        draw: () => (
          <Composer label="Question" busy onSend={() => {}} onStop={() => toast("Stopped")} />
        ),
      },
      {
        name: "what it thought",
        draw: () => (
          <div>
            <Thinking text="First I need" live />
            <Thinking text="Late means older than **three days**." seconds={4} open />
          </div>
        ),
      },
      {
        name: "a tool, in every state",
        draw: () => (
          <div>
            <ToolCall label="Write the letter" state="waiting" />
            <ToolCall label="Look up the orders" state="running" input={{ sent: null }} />
            <ToolCall
              label="Add up the sales"
              state="done"
              note="6 months"
              input={{ sum: "total", by: "month" }}
              output={[{ month: "Dec", total: 38600 }]}
              open
            />
            <ToolCall
              label="Look up the stock"
              state="failed"
              error="The warehouse did not answer in time."
            />
            <ToolCall label="Send the emails" state="denied" />
          </div>
        ),
      },
      {
        name: "asks before it does something",
        draw: () => (
          <div class="stack">
            <Approval title="Write to 2 customers?" yes="Send 2 emails" onAnswer={() => {}}>
              Mio Jansen and Omar Diaz are told that their order leaves tomorrow.
            </Approval>
            <Approval title="Refund order 1041?" yes="Refund" danger onAnswer={() => {}}>
              $142.50 goes back to Mio Jansen. This cannot be undone.
            </Approval>
          </div>
        ),
      },
      {
        name: "it was answered",
        draw: () => <Approval title="Write to 2 customers?" answer onAnswer={() => {}} />,
      },
      {
        name: "where it comes from",
        draw: () => <Sources items={FOUND} open />,
      },
    ],
  },
  {
    id: "branch",
    title: "TreeSelect, Cascader, Transfer",
    states: [
      {
        name: "one of a tree",
        draw: () => (
          <TreeSelect
            label="Department"
            value={signal("north")}
            open={["sales"]}
            items={DEPARTMENTS}
          />
        ),
      },
      {
        name: "several of a tree",
        draw: () => (
          <TreeSelect
            many
            label="Departments"
            value={signal<readonly string[]>(["north", "south", "web"])}
            open={["sales"]}
            items={DEPARTMENTS}
          />
        ),
      },
      {
        name: "level by level",
        draw: () => (
          <Cascader
            label="Deliver to"
            value={signal<readonly string[]>(["it", "lazio", "rome"])}
            items={PLACES}
          />
        ),
      },
      {
        name: "from one list to the other",
        wide: true,
        draw: () => (
          <Transfer
            label="Columns in the export"
            value={signal<readonly string[]>(["order", "customer"])}
            items={[
              "Order",
              "Customer",
              "Day",
              "Total",
              "Tax",
              "State",
              "Channel",
              "Country",
              "City",
              "Phone",
              "Note",
            ].map((l) => ({ value: l.toLowerCase(), label: l, disabled: l === "Phone" }))}
          />
        ),
      },
    ],
  },
  {
    id: "edit",
    title: "EditCell",
    states: [
      { name: "cells that are changed where they stand", wide: true, draw: () => <Stock /> },
    ],
  },
  {
    id: "extras",
    title: "columnWidths, csvButton, groupRows, PickedBar",
    states: [
      {
        name: "columns to draw wider, a file to save",
        wide: true,
        draw: () => (
          <Orders
            label="Orders with columns to draw wider"
            options={{ sort: { key: "day", dir: "desc" } }}
            filters="none"
            chooser
            extras={[columnWidths(), csvButton({ name: "orders" })]}
          />
        ),
      },
      {
        name: "rows in groups with their sums",
        wide: true,
        draw: () => (
          <Orders
            label="Orders by state"
            source={localSource(rows.slice(0, 24), columns)}
            options={{
              size: undefined,
              sort: { key: "total", dir: "desc" },
              groupBy: groupRows("status", {
                sums: { total: { of: "sum", show: (v) => money(Number(v)) } },
                order: (a, b) => b.count - a.count,
                whole: true,
              }),
            }}
            filters="none"
          />
        ),
      },
      {
        name: "what to do with the picked rows",
        wide: true,
        draw: () => <Archive />,
      },
    ],
  },
  {
    id: "tags",
    title: "TagsField, ColorField",
    states: [
      {
        name: "words put in",
        draw: () => (
          <TagsField
            label="Labels"
            hint="Enter or a comma after each"
            value={signal(["urgent", "gift"])}
            suggest={["urgent", "gift", "abroad", "paid"]}
          />
        ),
      },
      {
        name: "a colour",
        draw: () => (
          <ColorField
            label="Colour of the shop"
            value={signal("#3a7d44")}
            swatches={["#3a7d44", "#c9a66b", "#5b7b9a", "#a65d57", "#18181b"]}
          />
        ),
      },
    ],
  },
  {
    id: "game",
    title: "GameScreen and the menus of a game",
    states: [
      { name: "a screen with its tabs and its bar", wide: true, draw: () => <Lobby /> },
      { name: "the name of a key", draw: () => <Hint /> },
      { name: "small pictures and the one that is chosen", wide: true, draw: () => <Heroes /> },
      { name: "cards to choose one of", wide: true, draw: () => <Places /> },
      { name: "lines of options", wide: true, draw: () => <Sound /> },
      { name: "one under the other, one pressed twice", wide: true, draw: () => <Paused /> },
      { name: "a question over the screen", wide: true, draw: () => <Leaving /> },
      { name: "keys to change", wide: true, draw: () => <Keys /> },
      { name: "rooms to join", wide: true, draw: () => <Nearby /> },
      { name: "a code to type", wide: true, draw: () => <RoomCode /> },
      { name: "who is in the room", wide: true, draw: () => <Inside /> },
    ],
  },
];

interface Sales {
  id: number;
  shop: string;
  a: number;
  aBack: number;
  b: number;
  bBack: number;
}
function Seasons() {
  const list: Sales[] = ["Berlin", "Lyon", "Osaka", "Porto"].map((shop, id) => ({
      id,
      shop,
      a: 420 + id * 37,
      aBack: 12 + id,
      b: 510 - id * 21,
      bBack: 9 + id * 2,
    })),
    cols: Column<Sales>[] = [
      { key: "shop", label: "Shop" },
      { key: "a", label: "Orders", align: "end", group: ["2026", "Spring"] },
      { key: "aBack", label: "Returns", align: "end", group: ["2026", "Spring"] },
      { key: "b", label: "Orders", align: "end", group: ["2026", "Summer"] },
      { key: "bBack", label: "Returns", align: "end", group: ["2026", "Summer"] },
    ];
  return (
    <DataTable
      label="Orders and returns by season"
      table={createTable({ columns: cols, key: (r) => r.id, source: localSource(list, cols) })}
    />
  );
}
interface Account {
  id: string;
  name: string;
  kind: string;
  sum: number;
  items?: Account[];
}
function Accounts() {
  const list: Account[] = [
      {
        id: "1",
        name: "What the shop has",
        kind: "assets",
        sum: 84200,
        items: [
          {
            id: "11",
            name: "Bank",
            kind: "assets",
            sum: 52100,
            items: [
              { id: "111", name: "Current account", kind: "assets", sum: 12100 },
              { id: "112", name: "Savings", kind: "assets", sum: 40000 },
            ],
          },
          { id: "12", name: "Stock", kind: "assets", sum: 32100 },
        ],
      },
      {
        id: "2",
        name: "What it owes",
        kind: "debts",
        sum: 21400,
        items: [{ id: "21", name: "Suppliers", kind: "debts", sum: 21400 }],
      },
      { id: "3", name: "Paid in by the owner", kind: "own", sum: 62800 },
    ],
    cols: Column<Account>[] = [
      { key: "name", label: "Account", filter: "text", width: "18rem" },
      { key: "kind", label: "Kind", filter: "choice" },
      { key: "sum", label: "Sum", filter: "number", align: "end", cell: (r) => money(r.sum) },
    ];
  return (
    <DataTable
      label="Accounts"
      table={createTable({
        columns: cols,
        key: (r) => r.id,
        source: localSource(list, cols),
        tree: { children: (r) => r.items, value: signal(new Set(["1", "11"])) },
      })}
    />
  );
}
function Archive() {
  const list = signal(rows),
    table = createTable({
      columns,
      key: (r) => r.id,
      source: localSource(() => list.value, columns),
      size: 5,
      select: { value: signal(new Map(rows.slice(0, 2).map((r) => [r.id, r]))) },
    });
  const archive = () => {
    const gone = table.selected.peek();
    list.value = list.value.filter((r) => !gone.has(r.id));
    table.clearSelected();
  };
  return (
    <>
      <DataTable table={table} label="Orders to archive" filters="none" />
      <PickedBar table={table} all>
        <Button onClick={() => saveCsv(table, { name: "orders", picked: true })}>Export</Button>
        <Button onClick={archive}>Archive</Button>
      </PickedBar>
    </>
  );
}
interface Good {
  id: number;
  name: string;
  left: number | null;
  shelf: string;
  since: string;
}
function Stock() {
  const list = signal<Good[]>([
    { id: 1, name: "Green tea", left: 42, shelf: "a", since: "2026-11-02" },
    { id: 2, name: "Teapot, small", left: 7, shelf: "b", since: "2026-12-01" },
    { id: 3, name: "Bamboo whisk", left: null, shelf: "b", since: "" },
  ]);
  const set = (id: number, part: Partial<Good>) => {
    list.value = list.value.map((r) => (r.id === id ? { ...r, ...part } : r));
  };
  const cols: Column<Good>[] = [
    {
      key: "name",
      label: "Name",
      live: (r) => (
        <EditCell
          label="Name"
          required
          value={() => r.value.name}
          save={(name) => set(r.value.id, { name })}
        />
      ),
    },
    {
      key: "left",
      label: "Left",
      align: "end",
      live: (r) => (
        <EditCell
          type="number"
          label="Left"
          min={0}
          step={1}
          value={() => r.value.left}
          // a server that takes its time, and will not have more than 100
          save={async (left) => {
            await new Promise((ok) => setTimeout(ok, 600));
            if ((left ?? 0) > 100) throw new Error("No room for more than 100.");
            set(r.value.id, { left });
          }}
        />
      ),
    },
    {
      key: "shelf",
      label: "Shelf",
      live: (r) => (
        <EditCell
          label="Shelf"
          required
          options={[
            { value: "a", label: "By the door" },
            { value: "b", label: "At the back" },
          ]}
          value={() => r.value.shelf}
          save={(shelf) => set(r.value.id, { shelf })}
        />
      ),
    },
    {
      key: "since",
      label: "Since",
      live: (r) => (
        <EditCell
          type="date"
          label="Since"
          value={() => r.value.since}
          save={(since) => set(r.value.id, { since })}
        />
      ),
    },
  ];
  return (
    <DataTable
      label="Stock"
      table={createTable({
        columns: cols,
        key: (r) => r.id,
        source: localSource(() => list.value, cols),
      })}
    />
  );
}
const PROGRAM = `// Orders that wait for more than three days
export async function late(days = 3): Promise<Order[]> {
  const all = await load<Order[]>("/api/orders");
  return all.filter((o) => !o.sent && daysSince(o.day) > days);
}`;
const QUERY = `select o.no, c.name, current_date - o.day as days
from orders o join customers c on c.no = o.customer
where o.sent is null
  and o.day < current_date - 3   -- three days is a promise
order by o.day
limit 50;`;
const PATCH = `@@ -1,5 +1,5 @@
 {
-  "late": 5,
+  "late": 3,
   "currency": "CNY"
 }`;
const LATE =
  "**7 orders** are paid and still here after three days [2], worth $687.90 together [1]. Three of them go to *Porto*, so it may be one carrier.";
const FOUND = [
  { title: "Orders", url: "/orders", note: "64 rows, read just now" },
  { title: "Delivery promise", url: "/help/delivery", note: "3 working days" },
];
const WRITTEN = `The two oldest [1]:

1. Mio Jansen, **9 days**
2. Omar Diaz, **7 days**

| Order | City | Total |
| --- | --- | ---: |
| 1041 | Utrecht | $142.50 |
| 1036 | Porto | $86.00 |

To see them all:

\`\`\`sql
select * from orders where sent is null
\`\`\``;
const DRAWN = `Sales went up again:

\`\`\`chart
[{"month":"Oct","sales":24800},{"month":"Nov","sales":33900},{"month":"Dec","sales":38600}]
\`\`\`

December is not over yet.`;
const GOODS = Array.from({ length: 48 }, (_, i) => {
  const kind = ["Tea", "Pots", "Cups"][i % 3],
    price = Math.round((i % 3 === 1 ? 28 : 8) + 34 * wave(i * 2, i % 3));
  return {
    name: `${kind === "Tea" ? "Tea" : kind.slice(0, -1)} ${i + 1}`,
    kind,
    price,
    orders: Math.round(Math.max(4, 150 - price * 2.2 + 46 * (wave(i, 5) - 0.5))),
    returns: Math.round(2 + 24 * wave(i, 7) ** 2),
  };
});
const HOURS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].flatMap((day, d) =>
  Array.from({ length: 24 }, (_, h) => ({
    day,
    hour: String(h).padStart(2, "0"),
    orders: Math.max(
      0,
      Math.round(
        (d > 4 ? 26 : 40) * Math.exp(-((h - (d > 4 ? 15 : 12)) ** 2) / 14) +
          22 * Math.exp(-((h - 20) ** 2) / 6) +
          4 * wave(h + d * 7, 3) -
          2,
      ),
    ),
  })),
);
const CHANGE = ["Berlin", "Lyon", "Osaka"].flatMap((shop, s) =>
  ["Jul", "Aug", "Sep", "Oct", "Nov", "Dec"].map((month, m) => ({
    shop,
    month,
    by: s === 1 && m === 2 ? null : Math.round(40 * (wave(m * 3 + s * 5, s) - 0.5)),
  })),
);
const inside = (id: string, label: string, items: TreeItem[]): TreeItem => ({ id, label, items });
const DEPARTMENTS: TreeItem[] = [
  inside("sales", "Sales", [
    { id: "north", label: "North" },
    { id: "south", label: "South" },
  ]),
  inside("shop", "Shop", [
    { id: "web", label: "Web" },
    { id: "store", label: "Store" },
    { id: "fair", label: "Fairs", disabled: true },
  ]),
  { id: "books", label: "Bookkeeping" },
];
const PLACES: CascadeItem[] = [
  {
    value: "it",
    label: "Italy",
    items: [
      {
        value: "lazio",
        label: "Lazio",
        items: [
          { value: "rome", label: "Rome" },
          { value: "viterbo", label: "Viterbo" },
        ],
      },
      { value: "toscana", label: "Tuscany", items: [{ value: "siena", label: "Siena" }] },
    ],
  },
  {
    value: "jp",
    label: "Japan, asked for when opened",
    items: () =>
      new Promise((ok) =>
        setTimeout(
          () =>
            ok([{ value: "kansai", label: "Kansai", items: [{ value: "osaka", label: "Osaka" }] }]),
          700,
        ),
      ),
  },
];
function Rights() {
  return (
    <Tree
      label="What the group may do"
      checks={signal<readonly string[]>(["orders/see", "orders/change", "goods/see"])}
      open={signal<readonly string[]>(["orders", "goods"])}
      items={["Orders", "Goods"].map((label) => ({
        id: label.toLowerCase(),
        label,
        items: ["See", "Change"].map((l) => ({
          id: `${label}/${l}`.toLowerCase(),
          label: l,
        })),
      }))}
    />
  );
}

function OrderMenu() {
  const shown = signal(true),
    sort = signal("day");
  return (
    <Menu
      label="Order 1042"
      button={<Button>More</Button>}
      items={[
        { label: "Open", href: "/menu" },
        { label: "Copy", hint: <Kbd keys="Mod+C" />, run: () => toast("Copied") },
        { label: "Send again", disabled: true },
        "-",
        {
          label: "Show",
          items: [
            {
              label: "Customer",
              on: () => shown.value,
              run: () => {
                shown.value = !shown.value;
              },
            },
            "-",
            { title: "In order of" },
            ...["day", "total"].map((by) => ({
              label: by,
              one: true,
              on: () => sort.value === by,
              run: () => {
                sort.value = by;
              },
            })),
          ],
        },
        "-",
        { label: "Delete", danger: true, run: () => toast("Deleted", { tone: "bad" }) },
      ]}
    />
  );
}

function Row({ children }: { children: Child }) {
  return <div class="row">{children}</div>;
}

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((label) => ({
  value: label.toLowerCase(),
  label,
}));
const count = (n: number, by = 1) =>
  Array.from({ length: n }, (_, i) => {
    const v = String(i * by).padStart(2, "0");
    return { value: v, label: v };
  });
/** What is fixed to an edge hangs on this box, not on the page round it. */
const PHONE =
  "--screen-h:100%;height:420px;max-width:390px;overflow:hidden;transform:translateZ(0);border:var(--ui-rule);border-radius:var(--ui-r-lg)";
function PhoneApp() {
  const path = signal("/orders");
  return (
    <div
      style={PHONE}
      onClick={(e) => {
        const to = (e.target as Element).closest("a")?.getAttribute("href");
        if (!to) return;
        e.preventDefault();
        e.stopPropagation();
        path.value = to;
      }}
    >
      <Screen
        foot={
          <TabBar
            path={() => path.value}
            links={[
              { href: "/", label: "Today", icon: "☀" },
              { href: "/orders", label: "Orders", icon: "▤", badge: 3 },
              { href: "/me", label: "Me", icon: "☺" },
            ]}
          />
        }
      >
        <NavBar title="Orders" back="/" />
        <List>
          {Array.from({ length: 9 }, (_, i) => (
            <Item title={`Order ${1042 - i}`} note="Tea and two more" end={`$${20 + i}`} />
          ))}
        </List>
        <Fab label="New order" icon="+" onClick={() => toast("New order")} />
      </Screen>
    </div>
  );
}
function Sheets() {
  const open = signal(false);
  return (
    <Row>
      <Button
        onClick={() => {
          open.value = true;
        }}
      >
        Filters
      </Button>
      <Sheet
        open={open}
        title="Filters"
        actions={
          <Button
            kind="main"
            onClick={() => {
              open.value = false;
            }}
          >
            Show 24 orders
          </Button>
        }
      >
        {() => (
          <RadioGroup
            label="State"
            value={signal("open")}
            options={[
              { value: "open", label: "Open" },
              { value: "sent", label: "Sent" },
              { value: "back", label: "Sent back" },
            ]}
          />
        )}
      </Sheet>
    </Row>
  );
}
function Sum() {
  const sum = signal("42.5");
  return (
    <>
      <p>
        <b>{() => `$${sum.value || "0"}`}</b>
      </p>
      <Keypad
        label="Sum"
        value={sum}
        decimals={2}
        done="Pay"
        onDone={() => toast(`Paid $${sum.value}`)}
      />
    </>
  );
}
function Mail() {
  const n = signal(8),
    gone = signal<number[]>([]);
  const wait = () => new Promise((ok) => setTimeout(ok, 900));
  return (
    <div style={`${PHONE};overflow-y:auto`}>
      <PullRefresh
        run={async () => {
          await wait();
          gone.value = [];
        }}
      >
        <List>
          {() =>
            Array.from({ length: n.value }, (_, i) => i)
              .filter((i) => !gone.value.includes(i))
              .map((i) => (
                <Item
                  title={`Letter ${i + 1}`}
                  note="Push me to the left"
                  swipe={
                    <SwipeActions
                      items={[
                        { label: "Archive", run: () => toast("Kept") },
                        {
                          label: "Delete",
                          danger: true,
                          run: () => {
                            gone.value = [...gone.value, i];
                          },
                        },
                      ]}
                    />
                  }
                />
              ))
          }
        </List>
        <LoadMore
          more={() => n.value < 24}
          load={async () => {
            await wait();
            n.value += 8;
          }}
        />
      </PullRefresh>
    </div>
  );
}
/** Drawn here, so that the gallery needs no file. */
const PHOTOS = ["#7a9e7e", "#c9a66b", "#5b7b9a", "#a65d57"].map((c, i) => ({
  src: `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="600"><rect width="900" height="600" fill="${c}"/><circle cx="${250 + i * 130}" cy="260" r="120" fill="#fff" opacity=".35"/><path d="M0 600L300 300 520 480 700 340 900 520V600z" opacity=".3"/></svg>`,
  )}`,
  alt: `Hill ${i + 1}`,
}));
function Photos() {
  const at = signal(0);
  return (
    <>
      <Carousel
        label="Hills"
        at={at}
        slides={PHOTOS.map((p) => (
          <Ratio of={3 / 2}>
            <img src={p.src} alt={p.alt} />
          </Ratio>
        ))}
      />
      <Button size="small" onClick={() => viewImages(PHOTOS, at.peek())}>
        Over the whole screen
      </Button>
    </>
  );
}

const CHANNELS = [
  { name: "Shop", value: 620 },
  { name: "Web", value: 380 },
  { name: "Phone", value: 140 },
  { name: "Fair", value: 60 },
];
function Files() {
  return (
    <Tree
      label="Files"
      value={signal("src/tree.tsx")}
      open={signal<readonly string[]>(["src"])}
      items={[
        {
          id: "src",
          label: "src",
          end: 3,
          items: [
            { id: "src/themes", label: "themes", items: [] },
            { id: "src/index.ts", label: "index.ts" },
            { id: "src/tree.tsx", label: "tree.tsx" },
          ],
        },
        {
          id: "docs",
          label: "docs, asked for when opened",
          items: () =>
            new Promise((ok) => setTimeout(() => ok([{ id: "docs/a.md", label: "a.md" }]), 700)),
        },
        { id: "README.md", label: "README.md" },
      ]}
    />
  );
}
function Stops() {
  const stops = signal(["Pick up", "Weigh", "Pack", "Send"].map((title, id) => ({ id, title })));
  return (
    <SortList label="Steps" items={stops} id={(s) => s.id} name={(s) => s.title}>
      {(s) => () => s.value.title}
    </SortList>
  );
}

/** The menus of a game fill the box they stand in: here one on the page, in a game the whole window. */
const Box = ({ h = 360, children }: { h?: number; children: Child }) => (
  <div style={`position:relative;height:${h}px`}>{children}</div>
);
const gameMenu = () =>
  createGameMenu({
    // among other things on a page it waits until the focus is in it
    inPage: true,
    binds: {
      back: { key: "Escape", pad: "east" },
      start: { key: "KeyF", pad: "menu" },
      prev: { key: "KeyQ", pad: "l1" },
      next: { key: "KeyE", pad: "r1" },
      line1: { key: "Digit1", pad: "west" },
      line2: { key: "Digit2", pad: "l2" },
      anew: { key: "KeyR", pad: "west" },
      wipe: { key: "Backspace", pad: "west" },
    },
  });
function Lobby() {
  const page = signal("map"),
    size = signal(5);
  // a button that a library of the game made
  const other = document.createElement("button");
  other.type = "button";
  other.textContent = "Mods";
  other.addEventListener("click", () => toast("Mods"));
  return (
    <Box>
      <GameScreen
        menu={gameMenu()}
        title="Flags"
        ground="plain"
        tabs={
          <GameTabs
            label="Pages"
            before="Page before"
            after="Next page"
            value={page}
            items={[
              { value: "map", label: "Map" },
              { value: "match", label: "Match" },
            ]}
          />
        }
        bar={
          <GameBar sum={() => `${size.value} v ${size.value}`}>
            <BarButton hot="back" kind="back" onClick={() => toast("Back")}>
              Back
            </BarButton>
            <BarGuest>{other}</BarGuest>
            <BarButton hot="start" kind="go" onClick={() => toast("Play")}>
              Play
            </BarButton>
          </GameBar>
        }
      >
        {() =>
          page.value === "match" ? (
            <div class="gm-lines">
              <OptionRow
                hot="line1"
                label="Players"
                value={size}
                options={[5, 10, 16].map((n) => ({ value: n, label: `${n} v ${n}` }))}
              />
            </div>
          ) : (
            <p class="gm-note">The page that the tabs name stands here.</p>
          )
        }
      </GameScreen>
    </Box>
  );
}
const Hint = () => {
  const menu = gameMenu();
  return (
    <p>
      <KeyHint menu={menu} hot="start" /> to begin
    </p>
  );
};
const ANIMALS = ["Fox", "Owl", "Crab", "Bat", "Goat", "Seal"];
const Animal = ({ n }: { n: number }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <circle cx="12" cy="13" r="8" fill={`var(--ui-chart-${n + 1})`} />
    <circle cx="9" cy="12" r="1.5" fill="var(--ui-bg)" />
    <circle cx="15" cy="12" r="1.5" fill="var(--ui-bg)" />
  </svg>
);
function Heroes() {
  const hero = signal("0");
  return (
    <Box>
      <GameScreen menu={gameMenu()} title="Character" ground="plain">
        <div class="gm-pick">
          {() => <PickPreview art={<Animal n={+hero.value} />} name={ANIMALS[+hero.value]} />}
          <PickGrid
            label="Character"
            value={hero}
            columns={6}
            items={ANIMALS.map((label, i) => ({
              value: String(i),
              label,
              art: <Animal n={i} />,
            }))}
          />
        </div>
      </GameScreen>
    </Box>
  );
}
const Place = ({ n }: { n: number }) => (
  <svg viewBox="0 0 40 24" aria-hidden="true">
    <rect width="40" height="24" fill={`var(--ui-chart-${n})`} />
    <path d="M4 20V9h8v5h9V5h15" stroke="var(--ui-bg)" stroke-width="2" fill="none" />
  </svg>
);
function Places() {
  const map = signal("yard");
  return (
    <Box>
      <GameScreen menu={gameMenu()} title="Map" ground="plain">
        <PickCards
          label="Map"
          value={map}
          columns={3}
          items={[
            { value: "yard", label: "Yard", note: "Small, three ways", art: <Place n={1} /> },
            { value: "pier", label: "Pier", note: "Long and narrow", art: <Place n={3} /> },
            { value: "hall", label: "Hall", note: "One room", art: <Place n={5} /> },
          ]}
        />
      </GameScreen>
    </Box>
  );
}
function Sound() {
  return (
    <Box>
      <GameScreen menu={gameMenu()} title="Settings" ground="plain">
        <div class="gm-lines">
          <OptionRow
            hot="line1"
            label="Computer"
            value={signal("normal")}
            options={[
              { value: "easy", label: "Easy" },
              { value: "normal", label: "Normal" },
              { value: "hard", label: "Hard" },
            ]}
          />
          <NumberRow hot="line2" label="Volume" value={signal(80)} text={(v) => `${v}%`} />
          <SwitchRow label="Mute" value={signal(false)} />
        </div>
      </GameScreen>
    </Box>
  );
}
const Paused = () => (
  <Box>
    <GameScreen menu={gameMenu()} title="Paused" ground="plain">
      <div class="gm-split">
        <GameList label="Paused">
          <GameItem hot="back" go onClick={() => toast("On it goes")}>
            Resume
          </GameItem>
          <GameItem hot="anew" sure="Press again" onClick={() => toast("From the beginning")}>
            Restart
          </GameItem>
          <GameItem onClick={() => toast("Left")}>Leave match</GameItem>
        </GameList>
      </div>
    </GameScreen>
  </Box>
);
function Leaving() {
  const menu = gameMenu(),
    asks = signal(true);
  const answer = () => {
    asks.value = false;
  };
  return (
    <Box>
      <GameScreen menu={menu} title="Paused" ground="plain">
        <GameList>
          <GameItem
            onClick={() => {
              asks.value = true;
            }}
          >
            Leave match
          </GameItem>
        </GameList>
      </GameScreen>
      {() =>
        asks.value && (
          <GameAsk
            menu={menu}
            title="Leave this match?"
            buttons={
              <>
                <BarButton hot="back" onClick={answer}>
                  Keep playing
                </BarButton>
                <BarButton kind="go" onClick={answer}>
                  Leave
                </BarButton>
              </>
            }
          >
            Your progress in this match is not saved.
          </GameAsk>
        )
      }
    </Box>
  );
}
function Keys() {
  const waits = signal("");
  return (
    <Box>
      <GameScreen menu={gameMenu()} title="Controls" ground="plain">
        <div class="gm-keys">
          <KeyRow label="Walk and climb" name={["W", "A", "S", "D"]} />
          {[
            ["jump", "Jump", "Space"],
            ["reload", "Reload", "R"],
            ["duck", "Crouch", "C"],
            ["buy", "Buy gear", "B"],
          ].map(([id, label, name]) => (
            <KeyRow
              label={label}
              name={name}
              wait={() => waits.value === id && "Press a key"}
              onClick={() => {
                // a game waits for the key here; this one gives up after a while
                waits.value = id;
                setTimeout(() => {
                  waits.value = "";
                }, 1500);
              }}
            />
          ))}
        </div>
      </GameScreen>
    </Box>
  );
}
const Nearby = () => (
  <Box>
    <GameScreen menu={gameMenu()} title="Rooms nearby" ground="plain">
      <RoomList
        label="Rooms nearby"
        rooms={signal([
          { id: "a", name: "Mara", players: [2, 8] as const, note: "waiting for players" },
          {
            id: "b",
            name: "Jonas",
            players: [3, 8] as const,
            note: "needs the code",
            locked: true,
          },
          { id: "c", name: "Ines", players: [8, 8] as const, note: "full", disabled: true },
        ])}
        onJoin={(r) => toast(r.name)}
      />
    </GameScreen>
  </Box>
);
const RoomCode = () => (
  <Box h={440}>
    <GameScreen menu={gameMenu()} title="Enter a code" ground="plain">
      <CodePad label="Code" value={signal("48")} wipe="Delete a digit" hot="wipe">
        <p>The code has 4 digits. It is on the host's screen.</p>
      </CodePad>
    </GameScreen>
  </Box>
);
const Inside = () => (
  <Box>
    <GameScreen menu={gameMenu()} title="Room" ground="plain">
      <RoomPeople
        label="Room"
        people={signal([
          { id: "1", name: "Mara", art: <Animal n={0} />, end: "host" },
          { id: "2", name: "Jonas", art: <Animal n={2} />, end: "ready" },
        ])}
      />
    </GameScreen>
  </Box>
);
