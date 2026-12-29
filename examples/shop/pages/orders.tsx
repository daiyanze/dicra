import "dicranum/filters";
import {
  action,
  ask,
  Badge,
  Button,
  createTable,
  DataTable,
  PageHead,
  remoteSource,
  toast,
  type Column,
} from "dicranum";
import { FIELDS, money, STATUS, type Order } from "../data";
import { clear, load, send, show } from "../site";

const LOOKS: Record<string, Partial<Column<Order>>> = {
  id: { label: "Order", align: "end", cell: (r) => <a href={`/orders/${r.id}`}>{r.id}</a> },
  customer: { label: "Customer", width: "12rem" },
  status: {
    label: "State",
    cell: (r) => <Badge tone={STATUS[r.status].tone}>{STATUS[r.status].label}</Badge>,
    choice: (v) => STATUS[v]?.label ?? v,
  },
  country: { label: "Country" },
  total: { label: "Total", align: "end", cell: (r) => money(r.total) },
  items: { label: "Items", align: "end", hidden: true },
  day: { label: "Day" },
};
const columns = FIELDS.map((f): Column<Order> => ({ ...f, label: f.key, ...LOOKS[f.key] }));

export default function orders() {
  show(() => {
    const table = createTable({
      columns,
      key: (r) => r.id,
      source: remoteSource<Order>("/api/orders", load),
      sort: { key: "day", dir: "desc" },
      url: true,
      select: true,
      sizes: [25, 50, 100],
    });
    const mark = action(
      (ids: number[], status: string) => send<{ changed: number }>("/api/orders", { ids, status }),
      {
        done: ({ changed }) => {
          clear();
          table.clearSelected();
          table.reload();
          toast(`${changed} changed`);
        },
        failed: (e) => {
          toast(e instanceof Error ? e.message : String(e));
        },
      },
    );
    const picked = () => [...table.selected.value.keys()] as number[],
      none = () => !table.selected.value.size;
    const refund = async () => {
      const ids = picked();
      if (
        await ask({
          title: `Refund ${ids.length} orders?`,
          text: "The customers get their money back at once.",
          yes: "Refund",
          danger: true,
        })
      )
        await mark.run(ids, "refunded");
    };
    return (
      <>
        <PageHead title="Orders" />
        <DataTable
          table={table}
          label="Orders"
          chooser
          chips
          narrow="cards"
          tools={
            <>
              <Button
                disabled={none}
                busy={() => mark.busy.value}
                onClick={() => mark.run(picked(), "shipped")}
              >
                Mark as shipped
              </Button>
              <Button kind="danger" disabled={none} onClick={refund}>
                Refund
              </Button>
            </>
          }
        />
      </>
    );
  });
}
