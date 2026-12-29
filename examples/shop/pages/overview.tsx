import {
  addDays,
  AreaChart,
  BarChart,
  Button,
  Card,
  DateRange,
  liveData,
  PageHead,
  setQuery,
  signal,
  StatCard,
  type Filter,
  type PageCtx,
} from "dicranum";
import { FIRST, LAST, money, type Overview } from "../data";
import { load, show } from "../site";

export default async function overview({ query }: PageCtx) {
  const span = signal<Filter>({
    from: query.get("from") || addDays(LAST, -89),
    to: query.get("to") || LAST,
  });
  // an end that is left open, or typed as a month, is the first or the last day there is
  const day = (s: string | undefined, or: string) => (s?.length === 10 ? s : or);
  const address = () =>
    `/api/overview?from=${day(span.value.from, FIRST)}&to=${day(span.value.to, LAST)}`;
  const first = await load<Overview>(address());

  show(() => {
    const live = liveData<Overview>(load, address, first),
      now = () => live.data.value!,
      busy = () => live.busy.value,
      note = "from the days before";
    span.subscribe((v) => setQuery({ from: v.from, to: v.to }));
    return (
      <div class="stack">
        <PageHead
          title="Overview"
          actions={<DateRange label="Days" hideLabel value={span} max={LAST} />}
        />
        {() =>
          live.error.value && (
            <div class="form-error" role="alert">
              {live.error.value.message}{" "}
              <Button size="small" onClick={live.reload}>
                Try again
              </Button>
            </div>
          )
        }
        <div class="cards">
          <StatCard
            label="Revenue"
            value={() => money(now().revenue, true)}
            change={() => now().change.revenue}
            note={note}
          />
          <StatCard
            label="Orders"
            value={() => now().orders.toLocaleString("en-US")}
            change={() => now().change.orders}
            note={note}
            href="/orders"
          />
          <StatCard
            label="Average order"
            value={() => money(now().average)}
            change={() => now().change.average}
            note={note}
          />
          <StatCard
            label="Refunds"
            value={() => now().refunded.toLocaleString("en-US")}
            change={() => now().change.refunded}
            good="down"
            note={note}
            href="/orders?f.status=refunded"
          />
        </div>
        <Card title="Revenue">
          <AreaChart
            label="Revenue a day"
            hideLabel
            data={() => now().days}
            x="day"
            xName="Day"
            series={[{ key: "revenue", label: "Revenue" }]}
            format={money}
            busy={busy}
          />
        </Card>
        <div class="cards" style="--card-min:340px">
          <Card title="Orders by state">
            <BarChart
              label="Orders a month by state"
              hideLabel
              data={() => now().months}
              x="month"
              xName="Month"
              stacked
              busy={busy}
              series={[
                { key: "paid", label: "Paid" },
                { key: "shipped", label: "Shipped" },
                { key: "open", label: "Open" },
                { key: "refunded", label: "Refunded" },
              ]}
            />
          </Card>
          <Card title="Revenue by country">
            <BarChart
              label="Revenue by country"
              hideLabel
              data={() => now().countries}
              x="country"
              xName="Country"
              across
              format={money}
              busy={busy}
              series={[{ key: "revenue", label: "Revenue" }]}
            />
          </Card>
        </div>
      </div>
    );
  });
}
