/**
 * A page that is in use, made again with dicranum: the list of extensions of nichedawn (web/pages/items.tsx, MIT), over made-up data.
 * bun run dev examples/extensions. What it needed and dicranum did not have went into dicranum, not in here.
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

render(document.body, () => (
  <Shell
    name="Extensions"
    links={[
      { href: "/items", label: "Extensions" },
      { href: "/compare", label: "Compare" },
    ]}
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
      <Button href="/items">To the list</Button>
    </Card>
  </>
);
const items = pageRoute(() => import("./pages/items"));
frame.router = startRouter({
  outlet: frame.outlet!,
  before: (ctx) => {
    path.value = ctx.path;
  },
  routes: [
    ["/", items],
    ["/items", items],
    ["/item/:id", pageRoute(() => import("./pages/item"))],
    ["/compare", pageRoute(() => import("./pages/compare"))],
  ],
  notFound: () => show(() => <Lost title="Not found" text="Nothing has this address." />),
  onError: (e) => {
    if (!isNotFound(e))
      show(() => (
        <Lost title="That did not work" text={e instanceof Error ? e.message : String(e)} />
      ));
  },
});
