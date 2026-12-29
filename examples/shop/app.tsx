/**
 * An admin site over 100,000 orders, made only of dicranum's parts: an overview, a list, a detail page, a form.
 * bun run dev examples/shop. Look and Theme in the bar change the theme: no page knows of it.
 */
import {
  appUrl,
  Button,
  Card,
  isNotFound,
  PageHead,
  pageRoute,
  render,
  setPlatform,
  Shell,
  signal,
  startRouter,
  store,
  themeButton,
  type ShellProps,
} from "dicranum";
import { server } from "./server";
import { frame, show } from "./site";

setPlatform({ net: server });
const path = signal(appUrl().pathname),
  root = document.documentElement;
root.dataset.ui = store.get("ui") ?? "soft";
const look = () => {
  store.set("ui", (root.dataset.ui = root.dataset.ui === "ticket" ? "soft" : "ticket"));
};

const LINKS: ShellProps["links"] = [
  { href: "/", label: "Overview" },
  { title: "Sales", links: [{ href: "/orders", label: "Orders" }] },
  { title: "Shop", links: [{ href: "/settings", label: "Settings" }] },
];
render(document.body, () => (
  <Shell
    name="Corner shop"
    links={LINKS}
    path={() => path.value}
    outlet={(el) => {
      frame.outlet = el;
    }}
    bar={
      <>
        <span style="flex:1" />
        <Button kind="quiet" size="small" onClick={look}>
          Look
        </Button>
        <Button
          kind="quiet"
          size="small"
          ref={(b) => {
            themeButton(b);
          }}
        >
          Theme
        </Button>
      </>
    }
  />
));

const Lost = ({ title, text }: { title: string; text: string }) => (
  <>
    <PageHead title={title} />
    <Card title="What now?">
      <p>{text}</p>
      <Button href="/">To the overview</Button>
    </Card>
  </>
);
startRouter({
  outlet: frame.outlet!,
  before: (ctx) => {
    path.value = ctx.path;
  },
  routes: [
    ["/", pageRoute(() => import("./pages/overview"))],
    ["/orders", pageRoute(() => import("./pages/orders"))],
    ["/orders/:id", pageRoute(() => import("./pages/order"))],
    ["/settings", pageRoute(() => import("./pages/settings"))],
  ],
  notFound: () => show(() => <Lost title="Not found" text="Nothing has this address." />),
  onError: (e) => {
    if (!isNotFound(e))
      show(() => (
        <Lost title="That did not work" text={e instanceof Error ? e.message : String(e)} />
      ));
  },
});
