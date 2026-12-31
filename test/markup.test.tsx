/**
 * The components write the HTML that rotalacss tells its readers to write (HTML.md there): the same tags, classes, data-* and roles, in the same order. When this
 * fails, one of the two changed alone: change the other too, and a page without dicranum keeps its look.
 */
import { expect, test } from "bun:test";
import { join } from "node:path";
import { Button } from "../src/components/button";
import { Card, Skeleton, StatCard } from "../src/components/card";
import { RadioGroup, Segmented } from "../src/components/choice";
import { Accordion } from "../src/components/fold";
import { Check, Field } from "../src/components/form";
import { Avatar, Divider, Item, Kbd, List } from "../src/components/item";
import { Alert, Empty, Progress, Spinner } from "../src/components/notice";
import { Badge, Facts, PageHead } from "../src/components/page";
import { Prose } from "../src/components/text";
import { Timeline } from "../src/components/time";
import { Breadcrumbs, Pagination, Steps } from "../src/components/ways";
import type { Child } from "../src/jsx-runtime";
import { renderToString } from "../src/server";

const span = [
  { value: "day", label: "Day" },
  { value: "week", label: "Week" },
];
const SAME: Record<string, () => Child> = {
  Button: () => [
    <Button kind="main">New order</Button>,
    <Button>Export</Button>,
    <Button kind="danger" size="small">
      Delete
    </Button>,
  ],
  "Page title": () => (
    <PageHead title="Orders" tabTitle={false} actions={<Button>Export</Button>}>
      128 today
    </PageHead>
  ),
  Facts: () => (
    <Facts
      items={[
        ["Customer", "Ana Ruiz"],
        ["Paid", "$42.00"],
      ]}
    />
  ),
  Badge: () => <Badge tone="good">Paid</Badge>,
  Card: () => (
    <Card title="Recent orders" id="recent">
      <p>…</p>
    </Card>
  ),
  Number: () => <StatCard label="Revenue" value="$12.4K" change={0.12} note="than last month" />,
  "What waits": () => <Skeleton lines={2} />,
  List: () => (
    <List label="Orders">
      <Item title="#1042" note="Two things" href="/orders/1042" end="$42.00" />
    </List>
  ),
  Face: () => <Avatar name="Ana Ruiz" />,
  "Line, keys": () => [<Divider />, <Kbd keys="Ctrl+K" />],
  Message: () => (
    <Alert tone="warn" title="Stock is low">
      Three left.
    </Alert>
  ),
  Progress: () => <Progress label="Upload" value={0.4} />,
  Spinner: () => <Spinner label="Loading" />,
  "Nothing yet": () => (
    <Empty title="No orders yet" actions={<Button kind="main">New order</Button>}>
      They show here.
    </Empty>
  ),
  "Parts that open": () => (
    <Accordion items={[{ title: "Delivery", panel: () => <p>Two days.</p>, open: true }]} />
  ),
  Breadcrumbs: () => (
    <Breadcrumbs items={[{ label: "Orders", href: "/orders" }, { label: "#1042" }]} />
  ),
  Pages: () => <Pagination page={() => 2} pages={3} href={(n) => `?page=${n}`} />,
  Steps: () => (
    <Steps
      label="Order"
      now={1}
      items={[{ title: "Cart" }, { title: "Payment" }, { title: "Done" }]}
    />
  ),
  Field: () => <Field name="email" id="email" label="Email" type="email" hint="For the receipt." />,
  "Checkbox, switch": () => [
    <Check name="news" id="news" label="News" />,
    <Check name="on" id="on" label="On" toggle />,
  ],
  "One of a few": () => <RadioGroup label="Step" name="step" id="step" options={span} />,
  "One of a few, in one box": () => (
    <Segmented label="Span" name="span" id="span" hideLabel options={span} />
  ),
  "One after another": () => (
    <Timeline
      label="Order"
      items={[
        { title: "Paid", time: "14:20", tone: "good" },
        { title: "Placed", time: "14:18" },
      ]}
    />
  ),
  Text: () => (
    <Prose>
      <h2>Returns</h2>
      <p>Within 30 days.</p>
    </Prose>
  ),
};
/** One tag to a line. Left out: dicranum's own marks, and what says no more than leaving it out does. */
const tags = (html: string) =>
  html
    .replace(/<!--.*?-->/g, "")
    .replace(/ (data-error-for="[^"]*"|aria-busy="false")/g, "")
    .split(/(<[^>]+>)/)
    .map((s) => s.trim())
    .filter(Boolean);
const kit = await Bun.file(join(import.meta.dir, "../node_modules/rotalacss/HTML.md")).text(),
  said = Object.fromEntries(
    kit
      .split(/^## /m)
      .slice(1)
      .map((p) => [p.slice(0, p.indexOf("\n")), p.split("```html\n")[1].split("```")[0]]),
  );

test("every part of rotalacss's HTML.md is compared", () => {
  expect(Object.keys(said).sort()).toEqual(Object.keys(SAME).sort());
});
test.each(Object.keys(SAME))("%s is written as rotalacss says", (name) => {
  expect(tags(renderToString(SAME[name]))).toEqual(tags(said[name]));
});
