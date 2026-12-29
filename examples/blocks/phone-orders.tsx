/** Orders on a phone: pull to refresh, push a row aside for what can be done, press it for all of it, and more as you scroll. */
import {
  action,
  Avatar,
  Badge,
  Button,
  Empty,
  Facts,
  Item,
  List,
  LoadMore,
  Menu,
  NavBar,
  PullRefresh,
  Screen,
  Segmented,
  Sheet,
  signal,
  SwipeActions,
  TabBar,
  toast,
} from "dicranum";

interface Order {
  id: number;
  customer: string;
  shipped: boolean;
  total: number;
  day: string;
}
const NAMES = [
  "Mio Jansen",
  "Omar Diaz",
  "Lena Frey",
  "Kai Endo",
  "Ines Costa",
  "Nils Berg",
  "Hana Ito",
];
const TOTALS = [86, 142.5, 38, 210, 64.9, 119, 27.5, 73.2, 158, 45.6, 92];
/** Your server's answer goes here: load(`/api/orders?page=${page}`) */
async function read(page: number): Promise<Order[]> {
  await new Promise((ok) => setTimeout(ok, 500));
  return Array.from({ length: 12 }, (_, i) => {
    const n = (page - 1) * 12 + i;
    return {
      id: 1048 - n,
      customer: NAMES[n % NAMES.length],
      shipped: n % 7 > 2,
      total: TOTALS[n % TOTALS.length],
      day: new Date(Date.UTC(2026, 11, 24 - (n >> 2))).toLocaleDateString("en-US", {
        timeZone: "UTC",
        day: "numeric",
        month: "long",
      }),
    };
  });
}
const PAGES = 4;
const Line = ({ d }: { d: string }) => (
  <svg
    viewBox="0 0 24 24"
    width="22"
    height="22"
    fill="none"
    stroke="currentColor"
    stroke-width="1.7"
    stroke-linecap="round"
    stroke-linejoin="round"
  >
    <path d={d} />
  </svg>
);
const PLACES = [
  { href: "/", label: "Orders", icon: <Line d="M4 8l8-4 8 4v8l-8 4-8-4zM4 8l8 4 8-4M12 12v8" /> },
  {
    href: "/products",
    label: "Products",
    icon: <Line d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z" />,
  },
  {
    href: "/me",
    label: "Account",
    icon: <Line d="M12 12a4 4 0 100-8 4 4 0 000 8zM4.5 20a7.5 7.5 0 0115 0" />,
  },
];

export default function PhoneOrders() {
  const orders = signal<Order[]>([]),
    page = signal(0),
    kind = signal("open"),
    open = signal(false),
    at = signal<Order | null>(null);
  const shown = () => orders.value.filter((o) => o.shipped === (kind.value === "shipped"));
  const next = async () => {
    orders.value = [...orders.value, ...(await read(page.value + 1))];
    page.value++;
  };
  const refresh = async () => {
    try {
      orders.value = await read(1);
      page.value = 1;
    } catch {
      toast("Could not refresh. Pull again.", { tone: "bad" });
    }
  };
  const ship = action(
    async (o: Order) => {
      await new Promise((ok) => setTimeout(ok, 400));
      orders.value = orders.value.map((x) => (x.id === o.id ? { ...x, shipped: true } : x));
    },
    {
      done: (_, o) => {
        open.value = false;
        toast(`Order ${o.id} shipped`);
      },
      failed: () => {
        toast("Could not save. Try again.", { tone: "bad" });
      },
    },
  );
  return (
    <Screen foot={<TabBar path={() => "/"} links={PLACES} />}>
      <NavBar
        title="Orders"
        end={
          <Menu
            label="Orders"
            button={<Button kind="quiet" label="More" icon={<span>⋯</span>} />}
            items={[
              { label: "New order", href: "/orders/new" },
              { label: "Refresh", run: () => void refresh() },
            ]}
          />
        }
      />
      <PullRefresh run={refresh}>
        <div class="stack" style="padding:var(--ui-space-4)">
          <Segmented
            label="Which orders"
            hideLabel
            value={kind}
            options={[
              { value: "open", label: "To ship" },
              { value: "shipped", label: "Shipped" },
            ]}
          />
          <List label="Orders">
            {() =>
              shown().map((o) => (
                <Item
                  start={<Avatar quiet name={o.customer} />}
                  title={o.customer}
                  note={o.day}
                  end={`$${o.total.toFixed(2)}`}
                  onClick={() => {
                    at.value = o;
                    open.value = true;
                  }}
                  swipe={
                    !o.shipped && (
                      <SwipeActions items={[{ label: "Ship", run: () => void ship.run(o) }]} />
                    )
                  }
                />
              ))
            }
          </List>
          {() =>
            page.value === PAGES &&
            !shown().length && (
              <Empty title="Nothing to ship">New orders show here once they are paid.</Empty>
            )
          }
          <LoadMore more={() => page.value < PAGES} load={next} />
        </div>
      </PullRefresh>
      <Sheet
        open={open}
        title="Order"
        actions={() =>
          !at.value?.shipped && (
            <Button
              kind="main"
              style="width:100%"
              busy={() => ship.busy.value}
              onClick={() => ship.run(at.value!)}
            >
              Mark as shipped
            </Button>
          )
        }
      >
        {() => (
          <Facts
            items={[
              ["Number", at.value!.id],
              ["Customer", at.value!.customer],
              ["Day", at.value!.day],
              ["Total", `$${at.value!.total.toFixed(2)}`],
              [
                "State",
                at.value!.shipped ? <Badge>Shipped</Badge> : <Badge tone="warn">To ship</Badge>,
              ],
            ]}
          />
        )}
      </Sheet>
    </Screen>
  );
}
