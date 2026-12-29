import {
  action,
  ask,
  Badge,
  Button,
  Card,
  createTable,
  DataTable,
  Facts,
  HttpError,
  localSource,
  notFound,
  PageHead,
  signal,
  toast,
  type Column,
  type PageCtx,
} from "dicranum";
import { money, STATUS, type Order } from "../data";
import { clear, load, send, show } from "../site";

const State = ({ of }: { of: string }) => <Badge tone={STATUS[of].tone}>{STATUS[of].label}</Badge>;
const columns: Column<Order>[] = [
  { key: "id", label: "Order", align: "end", cell: (r) => <a href={`/orders/${r.id}`}>{r.id}</a> },
  { key: "day", label: "Day" },
  { key: "status", label: "State", cell: (r) => <State of={r.status} /> },
  { key: "total", label: "Total", align: "end", cell: (r) => money(r.total) },
];

export default async function order({ params }: PageCtx) {
  const first = await load<Order>(`/api/orders/${params.id}`).catch((e: unknown) =>
    e instanceof HttpError && e.status === 404 ? notFound() : Promise.reject(e),
  );
  const others = (
    await load<Order[]>(`/api/customers/${encodeURIComponent(first.customer)}`)
  ).filter((r) => r.id !== first.id);

  show(() => {
    const now = signal(first);
    const mark = action((status: string) => send("/api/orders", { ids: [first.id], status }), {
      done: (_, status) => {
        clear();
        now.value = { ...now.value, status };
        toast("Saved");
      },
    });
    const refund = async () => {
      if (
        await ask({
          title: `Refund ${money(first.total)}?`,
          text: `${first.customer} gets the money back at once.`,
          yes: "Refund",
          danger: true,
        })
      )
        await mark.run("refunded");
    };
    const table = createTable({
      columns,
      key: (r) => r.id,
      source: localSource(others, columns),
      sort: { key: "day", dir: "desc" },
      size: 10,
    });
    return (
      <div class="stack">
        <PageHead
          title={`Order ${first.id}`}
          back={{ href: "/orders", label: "Orders" }}
          actions={
            <>
              <Button
                busy={() => mark.busy.value}
                disabled={() => now.value.status === "shipped"}
                onClick={() => mark.run("shipped")}
              >
                Mark as shipped
              </Button>
              <Button
                kind="danger"
                disabled={() => now.value.status === "refunded"}
                onClick={refund}
              >
                Refund
              </Button>
            </>
          }
        />
        {() =>
          mark.error.value && (
            <div class="form-error" role="alert">
              {mark.error.value}
            </div>
          )
        }
        <Card title="Details">
          {() => (
            <Facts
              items={[
                ["Customer", now.value.customer],
                ["Country", now.value.country],
                ["State", <State of={now.value.status} />],
                ["Day", now.value.day],
                ["Items", now.value.items],
                ["Total", money(now.value.total)],
                ["Note", now.value.note],
              ]}
            />
          )}
        </Card>
        <Card title={`Other orders of ${first.customer}`}>
          <DataTable table={table} label={`Other orders of ${first.customer}`} />
        </Card>
      </div>
    );
  });
}
