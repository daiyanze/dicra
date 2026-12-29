/** The frame round an app: places at the side, search, the person's menu, and the router that draws the pages. On a phone the side folds away. */
import {
  Avatar,
  Button,
  createPalette,
  Empty,
  filterRanked,
  go,
  Kbd,
  Menu,
  onMount,
  PageHead,
  render,
  Shell,
  signal,
  startKeys,
  startRouter,
  type Child,
} from "dicranum";

const PLACES = [
  { href: "/", label: "Overview" },
  {
    title: "Sales",
    links: [
      { href: "/orders", label: "Orders", badge: "12" },
      { href: "/customers", label: "Customers" },
    ],
  },
  {
    title: "Shop",
    links: [
      { href: "/products", label: "Products" },
      { href: "/settings", label: "Settings" },
    ],
  },
];
const LINKS = PLACES.flatMap((p) => ("links" in p ? p.links! : [p]));
const USER = { name: "Ada Holm", email: "ada@example.com" };

const path = signal("/");
let outlet!: HTMLElement;
const show = (page: () => Child) => {
  render(outlet, page);
};
/** A page of your own goes in the place of this one, in a file of its own. */
const page = (title: string) => () =>
  show(() => (
    <>
      <PageHead title={title} />
      <Empty title="Nothing here yet">This is where {title.toLowerCase()} will be.</Empty>
    </>
  ));

const find = createPalette({
  placeholder: "Go to",
  items: (q) =>
    filterRanked(
      LINKS.map((l) => ({ group: "Pages", label: l.label, run: () => go(l.href) })),
      q,
    ),
});

export default function AppFrame() {
  onMount(() => {
    startRouter({
      outlet,
      before: (ctx) => {
        path.value = ctx.path;
      },
      routes: LINKS.map((l): [string, () => void] => [l.href, page(l.label)]),
      notFound: () =>
        show(() => (
          <PageHead title="Not found" back={{ href: "/", label: "Overview" }}>
            Nothing has this address.
          </PageHead>
        )),
    });
    startKeys({ mod: { k: () => find.toggle() }, paused: () => find.isOpen() });
  });
  return (
    <Shell
      name="Corner shop"
      links={PLACES}
      path={() => path.value}
      outlet={(el) => {
        outlet = el;
      }}
      bar={
        <>
          <span style="flex:1" />
          <Button kind="quiet" onClick={() => find.open()}>
            Search <Kbd keys="Mod+K" />
          </Button>
        </>
      }
      foot={
        <Menu
          label={USER.name}
          button={
            <Button
              kind="quiet"
              style="--btn-pad:0px"
              icon={<Avatar quiet size="small" name={USER.name} />}
            >
              {USER.name}
            </Button>
          }
          items={[
            { title: USER.email },
            { label: "Your settings", href: "/settings" },
            "-",
            { label: "Sign out", run: () => go("/sign-in") },
          ]}
        />
      }
    />
  );
}
