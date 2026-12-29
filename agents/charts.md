# Charts: <PieChart>, <LineChart>, <AreaChart>, <BarChart>, <ScatterChart>, <Heatmap>, <Gauge>, <Sparkline>

Every prop with its type and a comment: `components/charts`, `components/pie`, `components/scatter`, `components/heat`, `components/gauge`. Nothing else of dicranum needs reading to use what is on this page.

```tsx
import { AreaChart, BarChart, LineChart, Sparkline } from "dicranum";

const days = [{ day: "2026-12-01", orders: 340, returns: 12 }, { day: "2026-12-02", orders: 310, returns: null }];

<LineChart label="Orders a day" data={days} x="day" xName="Day" series={[{ key: "orders", label: "Orders" }, { key: "returns", label: "Returns" }]} />
<AreaChart label="Sales by channel" data={() => rows.value} x="month" stacked series={[...]} />       // a function: drawn again when rows change
<BarChart label="Sales by country" data={countries} x="name" across series={[{ key: "sales", label: "Sales" }]} />
<Sparkline label="Users, last 30 days" values={[3, 5, 4, 8]} />                                       // in a table cell or beside a number
<PieChart label="Sales by channel" data={[{ name: "Shop", value: 620 }, { name: "Web", value: 380 }]} ring />     // two to six parts of one whole; ring: the sum in the middle
<ScatterChart label="Price and orders" data={products} x="price" y="orders" xName="Price" yName="Orders a week" name="title" group="kind" />     // size, sizeName: a third number
<Heatmap label="Orders by hour" data={rows} x="hour" y="day" value="orders" />                        // one row of data for each pair: { hour: "09", day: "Mon", orders: 12 }
<Gauge label="Storage" value={() => used.value} max={500} bands={[{ upTo: 400, tone: "good", label: "Plenty left" }, { upTo: 500, tone: "bad", label: "Nearly full" }]} />
```

- One row for each place along the chart, one entry in `series` for each line. `key` is a field or a function of the row. `label` is always given.
- **Which one**: change over time is `LineChart`; parts of a whole over time `AreaChart stacked`; amounts side by side `BarChart`, with `across` for long names
  and rankings (sort the rows yourself). `PieChart` only for two to six parts of one whole; more parts, or sizes to compare, are bars. One number is no chart: write the number, with a `Sparkline` beside it.
  Whether two numbers of each thing go together: `ScatterChart`. A pattern over two lists (day and hour): `Heatmap`. One number between a lowest and a highest that mean something: `Gauge`, one or two on a page.
- Numbers are numbers, not text. No number is `null`, never 0: a line has a gap there.
- `x` as `2026-12`, `2026-12-05`, `2026-12-05T10:00Z`, a Date or a number stands at its value, so days that are missing leave their room. The rows run from the
  oldest to the newest; an answer that is newest first goes in as `data={rows.toReversed()}`. Bars stand side by side whatever x is.
- One to six series. When a filter takes series away, give each its own `color` (1 to 6), so the rest keep theirs.
- `format={(n, short) => ...}` writes the numbers; `short` is true on the axis. `xLabel` writes the places; dates are written for you in `words.locale`.
- `<ScatterChart>` and `<Heatmap>` have no `series`: `x`, `y`, `value`, `size`, `name` and `group` are each a field or a function of the row. Up to six groups; `groups` keeps their colours when a filter takes some
  away. `xs` and `ys` give the order of a heatmap and the places no row has; two rows for one pair are an error, so add them up first. `most` makes two heatmaps comparable.
- Two measures of different size are two charts, never two axes in one. The axis begins at 0; only `<LineChart fit>` lets it begin higher.
- The pointer, the arrow keys and a table under the chart come with it: add no tooltip of your own and no `data-v`.
- `busy={() => loading.value}` keeps the old drawing, paler, while newer rows are on their way. `height` is in px; the width is that of its place.
- Many thousand rows: add them up on the server first. A line of more points than the screen has px says no more.
- Another kind of chart: `plot()` gives the axes and places as numbers, `createChart()` the pointer and the keys.
