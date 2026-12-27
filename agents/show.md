# What a page shows: <PageHead>, <Facts>, <Badge>, <Card>, <StatCard>, <Skeleton>, <Tabs>, <LinkTabs>

Every prop with its type and a comment: `components/page`, `components/card`, `components/tabs`. Nothing else of dicra needs reading to use what is on this page.

```tsx
import { Badge, Button, Card, Facts, PageHead, signal, Skeleton, StatCard, Tabs } from "dicra";

show(() => <div class="stack">                                                         // .stack: one under another; .row: small things side by side; .cards: cards in columns
  <PageHead title="Order 1042" back={{ href: "/orders", label: "Orders" }} actions={<Button>Refund</Button>} />
  <Card title="Details"><Facts items={[["Customer", order.customer], ["State", <Badge tone="good">Paid</Badge>], ["Note", order.note]]} /></Card>
</div>);

const tab = signal("sales");
<Tabs label="Reports" value={tab} items={[{ value: "sales", label: "Sales", panel: () => <Sales /> }, { value: "users", label: "Users", panel: () => <Users /> }]} />

<div class="cards">
  <StatCard label="Revenue" value="$12.4K" change={0.12} note="than last month" trend={[3, 5, 4, 8]} />
  <StatCard label="Refunds" value={() => fmt(refunds.value)} change={0.04} good="down" loading={() => busy.value} />
</div>
<Card title="Orders" actions={<Button size="small">Export</Button>}><LineChart ... /></Card>
<Wait for={load("/api/day")} fallback={<Skeleton lines={3} label="Loading" />}>{(day) => <Day day={day} />}</Wait>
```

- `<PageHead>` names the browser's tab too, "Order 1042 · Shop", from the page's `<title>`. `tabTitle` gives another name, `false` leaves it alone. Do not set `document.title`.
- A `back` link goes to the address you give it; the browser's Back brings the list as it was left.
- `<Badge>`: `tone` is "good", "warn", "bad", or left out.
- Each `panel` of `<Tabs>` is a **function**: it is made once and kept.
- A tab with an address of its own is a link: `<LinkTabs label="Lists" now={kind} items={[{ value: "all", label: "All", href: "/items" }, { value: "new", label: "New", href: "/items?b=new" }]} />`. The
  router draws the page again for each. `kind="group"` for a choice within a tab. An `href` that takes the table's filters along is a function:
  `() => `/items?${viewToUrl({ ...table.view.value, page: 1 }, new URLSearchParams({ b: "new" }), { sort, size })}``, with the table's own `sort` and `size`. To keep the tab of `<Tabs>` in the address, `effect(() => setParam("tab", tab.value))`.
- `change` is a part of 1: `0.12` is 12%. `good="down"` where less is better, `"none"` where neither is.
- A component's body runs once and follows nothing. What changes is a function where it is drawn: `<Facts>` of a signal is `{() => <Facts items={[["State", now.value.state]]} />}`.
