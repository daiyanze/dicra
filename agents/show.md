# What a page shows: <PageHead>, <Facts>, <Badge>, <Card>, <StatCard>, <Skeleton>, <Tabs>, <LinkTabs>, <Alert>, <Progress>, <Spinner>, <Empty>, <List>, <Item>, <Avatar>, <Divider>, <Kbd>, <Accordion>, <Breadcrumbs>, <Pagination>, <Steps>, <Prose>, <ScrollArea>, <Ratio>, <Tree>, <SortList>, <Split>, <Timeline>, <QrCode>, <CodeBlock>

Every prop with its type and a comment: `components/page`, `components/card`, `components/tabs`, `components/notice`, `components/item`, `components/fold`, `components/ways`, `components/text`, `components/tree`, `components/sort`, `components/time`. Nothing else of dicranum needs reading to use what is on this page.

```tsx
import { Badge, Button, Card, Facts, PageHead, signal, Skeleton, StatCard, Tabs } from "dicranum";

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

## Messages, lists, parts that open, the way here

```tsx
<Alert tone="warn" title="Your card runs out this month" actions={<Button size="small" href="/billing">Renew</Button>}>Orders stop on 1 January.</Alert>
<Progress label="Uploading" value={() => sent.value} />          // 0 to 1, null while nobody knows; ring: a ring; text={(v) => `${Math.round(v * 8)} of 8`}
<Spinner label="Loading orders" />
<Empty title="No orders yet" actions={<Button kind="main" href="/new">New order</Button>}>They show here as they come in.</Empty>

<List label="People">
  <Item start={<Avatar quiet name="Ada Lovelace" src={ada.photo} />} title="Ada Lovelace" note="Owner" href="/people/1" />
  <Item title="Seats" end="2 of 5" />
</List>
<Divider label="or" />   <Kbd keys="Mod+K" />                    // ⌘K on a Mac, Ctrl K elsewhere

<Accordion one items={[{ title: "Shipping", open: true, panel: () => <Shipping /> }, { title: "Returns", note: "30 days", panel: () => <Returns /> }]} />
<Breadcrumbs items={[{ label: "Orders", href: "/orders" }, { label: "December", href: "/orders?m=12" }, { label: "1042" }]} />
<Pagination page={page} pages={() => Math.ceil(total.value / 20)} />
<Pagination page={() => Number(query.get("page") ?? 1)} pages={12} href={(n) => `/news?page=${n}`} />
<Steps label="Order" now={1} items={[{ title: "Basket", href: "/basket" }, { title: "Address" }, { title: "Pay" }]} />       // now from 0; down: under one another

<CodeBlock lang="ts" code={source} />                            // in colour, with a copy button; code={() => text.value} for one that changes
<CodeBlock name="late.sql" lang="sql" code={query} numbers marks={[3, 4]} />   // lang="diff": lines with + and −; wrap; style="--codebox-h:240px" scrolls
<Prose>{() => <Html html={markdown(post).html} />}</Prose>       // headings, lists, code, tables of plain HTML get their look
<ScrollArea label="Changes" style="max-height:240px">...</ScrollArea>
<Ratio of={16 / 9}><img src="/a.jpg" alt="The shop" /></Ratio>

<Tree label="Files" value={at} items={[{ id: "src", label: "src", items: [...] }, { id: "docs", label: "docs", items: () => load("docs") }]} />     // a function: asked when it is opened
<SortList label="Steps" items={steps} id={(s) => s.id} name={(s) => s.title} onMove={save}>{(s) => () => s.value.title}</SortList>       // steps = signal([...]): set anew
<Split label="List and letter" at={share} start={<Letters />} end={<Letter />} />       // share = signal(35): per cent; in a box with a height
<Timeline label="Order 1042" items={[{ title: "Sent", time: "2 Dec, 09:14", note: "With DHL", tone: "good" }]} />
<QrCode label="Open this page on your phone" text={location.href} />
```

- `tone` of `<Alert>` and `<Progress>`: "good", "warn", "bad". `title` or the text alone will do; "warn" and "bad" are read out at once.
- `now` of `<Steps>` takes a function: `now={() => step.value}`.
- `<Tree>`: `checks` instead of `value` puts a box before each and holds the ids of the checked things with nothing in them. `value` is "" for none, and a folder can be chosen too, so look at what it is. Pressed on its name a folder is chosen; its arrow, or a double press, opens it. **When rows change** (a new name, one less) give `items` a
  function that reads a signal, `items={() => tree(files.value)}`: do not draw a new `<Tree>`, which shuts every folder. A folder that has been read is given its rows as a list then, one that has not a function. `open`, a
  `signal<readonly string[]>([])` of ids, opens some from outside.
- `<SortList>`: `onMove` may be left out, the order is in `items`. `<Split>` fills the height of its box, each part scrolls by itself and brings no padding.
- What stays wrong or must be known is an `<Alert>`; what went well and needs nothing is `toast()`. Without `tone` it is something to know.
- Waiting for rows, cards or a page: `<Skeleton>`, which keeps the place. `<Spinner>` is for a small spot. A button that works: `<Button busy>`.
- `quiet` on an `<Avatar>` when the name stands beside it.
- An `<Item>` with `href` or `onClick` is pressed as a whole: put no button or link in it. Rows to sort, filter or pick are a `<DataTable>`.
- `panel` of `<Accordion>` is a **function**. One level up is enough for most pages: `<PageHead back>`; `<Breadcrumbs>` for three levels or more.
- A `<DataTable>` has its own pages: `<Pagination>` is for cards and lists. With `href` each page has an address, and Back works.
