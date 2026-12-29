/**
 * One block at a time: bun run dev examples/blocks, then http://localhost:3000/?block=settings. ui, theme and density in the address choose the look.
 * The documentation shows them in a frame of this page. A block is a file of its own that imports from "dicranum" alone, so it can be copied as it is.
 */
import "dicranum/filters";
import { hashAddress, render, setPlatform, startRouter, toast } from "dicranum";

/** whole: it is the whole page, with a <main> of its own. The others go where an app draws its pages. */
const BLOCKS: Record<string, { whole?: true; load: () => Promise<{ default: () => Node }> }> = {
  "app-frame": { whole: true, load: () => import("./app-frame") },
  "sign-in": { whole: true, load: () => import("./sign-in") },
  "sign-up": { whole: true, load: () => import("./sign-up") },
  dashboard: { load: () => import("./dashboard") },
  "order-list": { load: () => import("./order-list") },
  "order-detail": { load: () => import("./order-detail") },
  "new-product": { load: () => import("./new-product") },
  "ask-data": { whole: true, load: () => import("./ask-data") },
  settings: { load: () => import("./settings") },
  members: { load: () => import("./members") },
  billing: { load: () => import("./billing") },
  "phone-orders": { whole: true, load: () => import("./phone-orders") },
};

const asked = new URLSearchParams(location.search),
  id = asked.get("block") ?? "",
  block = BLOCKS[id] ?? BLOCKS["app-frame"];
for (const k of ["ui", "theme", "density"]) {
  const v = asked.get(k);
  if (v) document.documentElement.dataset[k] = v;
}
// no server answers here: the address of a page is kept after the #
setPlatform({ address: hashAddress() });
const { default: Block } = await block.load();
if (block === BLOCKS["app-frame"]) render(document.body, () => <Block />);
else {
  const place = document.createElement(block.whole ? "div" : "main");
  if (!block.whole) place.id = "page";
  document.body.append(place);
  render(place, () => <Block />);
  // there is one page only: a link says where it would lead
  startRouter({
    outlet: document.createElement("div"),
    routes: [["/", () => {}]],
    notFound: (ctx) => {
      toast(`This leads to ${ctx.path}`);
    },
  });
}
