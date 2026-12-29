/** A page made for a WebView: the frame, a list, a page for one of its rows, a form in a dialog. The app round it is ../native. */
/** @jsxRuntime automatic */
/** @jsxImportSource dicranum */
import {
  action,
  Badge,
  Button,
  Card,
  Dialog,
  Facts,
  Field,
  Form,
  notFound,
  PageHead,
  render,
  Shell,
  signal,
  startRouter,
  watchExternal,
  type Child,
  type PageCtx,
} from "dicranum";
import { startWebview, tellApp } from "dicranum/webview";

interface Order {
  id: number;
  customer: string;
  paid: boolean;
  note: string;
}
const orders = signal<Order[]>(
  ["Ada", "Ben", "Chen", "Dora", "Emil"].map((customer, i) => ({
    id: 1041 + i,
    customer,
    paid: i % 2 === 0,
    note: "",
  })),
);
const path = signal("/");
let outlet!: HTMLElement;
const show = (page: () => Child) => {
  render(outlet, page);
};

const list = () =>
  show(() => (
    <div class="stack">
      <PageHead title="Orders" />
      {() =>
        orders.value.map((o) => (
          <Card title={<a href={`/orders/${o.id}`}>{o.customer}</a>}>
            <Badge tone={o.paid ? "good" : "warn"}>{o.paid ? "Paid" : "Open"}</Badge>
          </Card>
        ))
      }
    </div>
  ));

function order({ params }: PageCtx) {
  const id = Number(params.id),
    now = () => orders.value.find((o) => o.id === id)!;
  if (!now()) notFound();
  show(() => {
    const open = signal(false);
    const save = action(
      async (v: { note?: unknown }) => {
        orders.value = orders.value.map((o) => (o.id === id ? { ...o, note: String(v.note) } : o));
      },
      {
        done: () => {
          open.value = false;
          tellApp("haptic");
        },
      },
    );
    return (
      <div class="stack">
        <PageHead title={now().customer} back={{ href: "/", label: "Orders" }} />
        <Card title="Details">
          {() => (
            <Facts
              items={[
                ["Order", id],
                ["Note", now().note || "None"],
              ]}
            />
          )}
        </Card>
        <div class="row">
          <Button
            kind="main"
            onClick={() => {
              open.value = true;
            }}
          >
            Write a note
          </Button>
          <Button onClick={() => tellApp("share", { message: `Order ${id}` })}>Share</Button>
          <a href="https://github.com/daiyanze/dicranum">About dicranum</a>
        </div>
        <Dialog
          open={open}
          title="Note"
          actions={
            <Button kind="main" type="submit" form="note">
              Save
            </Button>
          }
        >
          {() => (
            <Form id="note" values={now()} action={save} actions="none">
              <Field name="note" label="Note" type="textarea" />
            </Form>
          )}
        </Dialog>
      </div>
    );
  });
}

startWebview(); // before the router: it says where the address lives
watchExternal(); // links to other sites go to the app, which opens them
render(document.body, () => (
  <Shell
    name="Shop"
    path={() => path.value}
    links={[{ href: "/", label: "Orders" }]}
    outlet={(el) => {
      outlet = el;
    }}
  />
));
startRouter({
  outlet,
  before: (ctx) => {
    path.value = ctx.path;
  },
  routes: [
    ["/", list],
    ["/orders/:id", order],
  ],
  notFound: () => show(() => <PageHead title="Not found" back={{ href: "/", label: "Orders" }} />),
});
