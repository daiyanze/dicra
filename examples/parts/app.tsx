/** Buttons, tabs, dialogs, cards and what waits, in two themes, light and dark. ?theme=quiet-light shows one of them, ?shell the frame of an app. */
import {
  appUrl,
  ask,
  Button,
  Card,
  Dialog,
  render,
  Shell,
  signal,
  Skeleton,
  StatCard,
  Tabs,
  Tip,
  toast,
} from "dicranum";

const Dots = () => (
  <svg viewBox="0 0 16 16" fill="currentColor">
    <circle cx="3" cy="8" r="1.5" />
    <circle cx="8" cy="8" r="1.5" />
    <circle cx="13" cy="8" r="1.5" />
  </svg>
);
const trend = [5, 6, 4, 7, 8, 6, 9, 11, 10, 12];

function Panel({ ui, theme }: { ui: string; theme: string }) {
  const rename = signal(false),
    details = signal(false),
    tab = signal("sales"),
    busy = signal(false),
    name = signal("Corner shop");
  return (
    <section class="ui-page" data-ui={ui} data-theme={theme}>
      <b>
        {ui}, {theme}
      </b>
      <div class="row">
        <Button
          kind="main"
          onClick={() => {
            rename.value = true;
          }}
        >
          Rename
        </Button>
        <Button
          onClick={() => {
            details.value = true;
          }}
        >
          Details
        </Button>
        <Button
          kind="danger"
          onClick={async () => {
            if (
              await ask({
                title: "Delete 3 orders?",
                text: "They cannot be brought back.",
                yes: "Delete",
                danger: true,
              })
            )
              toast("Deleted");
          }}
        >
          Delete
        </Button>
        <Button kind="quiet">Skip</Button>
        <Button disabled>Off</Button>
        <Button
          busy={() => busy.value}
          onClick={() => {
            busy.value = true;
            setTimeout(() => {
              busy.value = false;
            }, 1500);
          }}
        >
          Refresh
        </Button>
        <Button size="small" busy={() => true}>
          Saving
        </Button>
        <Tip text="More to do with this shop">
          <Button label="More" icon={<Dots />} />
        </Tip>
        <Button href="?shell">The frame</Button>
      </div>
      <div class="cards">
        <StatCard
          label="Revenue"
          value="$12.4K"
          change={0.12}
          note="than last month"
          trend={trend}
          href="?"
        />
        <StatCard label="Refunds" value="38" change={0.041} good="down" note="than last month" />
        <StatCard label="Visitors" value="1,284" change={-0.2} good="none" note="than last month" />
        <StatCard label="Orders" value="0" change={0} note="than last month" loading={() => true} />
      </div>
      <Card title="Reports" actions={<Button size="small">Export</Button>}>
        <Tabs
          label="Reports"
          value={tab}
          items={[
            { value: "sales", label: "Sales", panel: () => <p>Sales go here.</p> },
            { value: "users", label: "Users", panel: () => <Skeleton lines={3} label="Loading" /> },
            { value: "none", label: "Nothing yet", disabled: true, panel: () => null },
          ]}
        />
      </Card>
      <Dialog
        open={rename}
        title="Rename the shop"
        actions={
          <>
            <Button
              onClick={() => {
                rename.value = false;
              }}
            >
              Cancel
            </Button>
            <Button
              kind="main"
              onClick={() => {
                rename.value = false;
                toast("Saved");
              }}
            >
              Save
            </Button>
          </>
        }
      >
        {() => (
          <div class="fld" style="--fld-w:100%;display:flex">
            <label for={`${ui}-${theme}-name`}>Name</label>
            <input
              id={`${ui}-${theme}-name`}
              value={name.value}
              onInput={(e) => {
                name.value = e.currentTarget.value;
              }}
            />
          </div>
        )}
      </Dialog>
      <Dialog open={details} title="Order 1042" side="right">
        {() => <p>What a row holds, without leaving the list.</p>}
      </Dialog>
    </section>
  );
}

const at = appUrl().searchParams,
  only = at.get("theme"),
  path = signal("/orders/1042");
const Frame = () => (
  <Shell
    name="Corner shop"
    path={() => path.value}
    bar={
      <>
        <span style="flex:1">Orders</span>
        <Button size="small">New order</Button>
      </>
    }
    foot="Signed in as Ada"
    links={[
      { href: "/", label: "Overview", icon: <Dots /> },
      {
        title: "Sales",
        links: [
          { href: "/orders", label: "Orders", icon: <Dots />, badge: "12" },
          { href: "/customers", label: "Customers", icon: <Dots /> },
        ],
      },
    ]}
  >
    <div class="cards">
      <StatCard label="Revenue" value="$12.4K" change={0.12} note="than last month" trend={trend} />
      <StatCard label="Refunds" value="38" change={0.041} good="down" />
    </div>
  </Shell>
);
if (at.get("ui")) document.documentElement.dataset.ui = at.get("ui")!;
const all = ["quiet", "ticket"].flatMap((ui) => ["light", "dark"].map((theme) => ({ ui, theme })));
render(at.has("shell") ? document.body : document.getElementById("app")!, () =>
  at.has("shell") ? (
    <Frame />
  ) : (
    <>
      {all
        .filter((t) => !only || only === `${t.ui}-${t.theme}`)
        .map((t) => (
          <Panel {...t} />
        ))}
    </>
  ),
);
