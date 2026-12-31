/**
 * One version's components, in a page of their own: the build bundles this file once for each version, with that version's dicranum and gallery.
 *
 *   index.html#ui=quiet&theme=dark&part=button&state=kinds    one state, and its height told to the page around it
 *   index.html#ui=quiet&all=1                                  every state, and a print of each told: two versions with the same prints look the same
 */
import { render } from "dicranum";
import { PARTS } from "../examples/gallery/parts";

export interface Print {
  part: string;
  title: string;
  state: string;
  wide: boolean;
  /** elements and text; places and sizes; colours and type */ is: [string, string, string];
}
export type FrameSays = { from: "dicranum-frame"; prints?: Print[]; height?: number };

const ask = new URLSearchParams(location.hash.slice(1)),
  root = document.documentElement;
for (const k of ["ui", "theme", "density"]) {
  const v = ask.get(k);
  if (v) root.dataset[k] = v;
}
const tell = (m: Omit<FrameSays, "from">) =>
  parent.postMessage({ from: "dicranum-frame", ...m } satisfies FrameSays, "*");
// a link in a state leads to a page of the gallery, which is not here
document.addEventListener("click", (e) => {
  if ((e.target as Element).closest("a")) e.preventDefault();
});

// two versions are compared: a list that loads more as its end comes into view would be drawn now with more rows, now with fewer. Without this it waits for its button
if (ask.has("all"))
  (globalThis as { IntersectionObserver?: unknown }).IntersectionObserver = undefined;

const list = PARTS.flatMap((p) => p.states.map((s) => ({ p, s }))).filter(
  ({ p, s }) => ask.has("all") || (p.id === ask.get("part") && s.name === ask.get("state")),
);
const box = document.createElement("div");
box.className = "states";
document.body.append(box);
const figures = list.map(({ s }) => {
  const f = document.createElement("figure"),
    place = document.createElement("div");
  f.className = "state";
  if (s.wide || !ask.has("all")) f.dataset.wide = "";
  f.append(place);
  box.append(f);
  render(place, () => s.draw());
  return f;
});

// not how text is wrapped or lined up: where that shows, the places differ
const LOOK = [
  "color",
  "background-color",
  "background-image",
  "border-top",
  "border-right",
  "border-bottom",
  "border-left",
  "border-top-left-radius",
  "border-bottom-right-radius",
  "box-shadow",
  "outline",
  "opacity",
  "font-family",
  "font-size",
  "font-weight",
  "font-style",
  "text-transform",
  "text-decoration-line",
  "cursor",
  "fill",
  "stroke",
  "stroke-width",
  "stroke-dasharray",
  "transform",
  "visibility",
];
const hash = (s: string) => {
  let h = 5381,
    g = 52711;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    h = (Math.imul(h, 33) ^ c) | 0;
    g = (Math.imul(g, 31) + c) | 0;
  }
  return `${(h >>> 0).toString(36)}${(g >>> 0).toString(36)}`;
};
function print(f: HTMLElement): Print["is"] {
  const at = f.getBoundingClientRect(),
    what: string[] = [],
    where: string[] = [],
    look: string[] = [];
  for (const e of f.querySelectorAll("*")) {
    const own = [...e.childNodes]
        .filter((n) => n.nodeType === 3)
        .map((n) => n.textContent)
        .join("|"),
      value =
        e instanceof HTMLInputElement ||
        e instanceof HTMLSelectElement ||
        e instanceof HTMLTextAreaElement
          ? e.value
          : "";
    // attributes that name an id are left out: ids are counted up or drawn by lot, and differ between two drawings of one version
    what.push(
      e.localName,
      own,
      value,
      ...[...e.attributes]
        .filter((a) =>
          /^(aria-(?!activedescendant|controls|describedby|labelledby|owns)|role$|type$|href$|disabled$|hidden$|placeholder$|data-(state|kind|tone|size)$)/.test(
            a.name,
          ),
        )
        .map((a) => `${a.name}=${a.value}`)
        .sort(),
    );
    const r = e.getBoundingClientRect();
    if (!r.width && !r.height) continue;
    where.push([r.x - at.x, r.y - at.y, r.width, r.height].map((n) => Math.round(n)).join());
    for (const part of [undefined, "::before", "::after"]) {
      const c = getComputedStyle(e, part);
      if (!part || c.content !== "none")
        look.push(part ? c.content : "", ...LOOK.map((k) => c.getPropertyValue(k)));
    }
  }
  return [hash(what.join("\n")), hash(where.join("\n")), hash(look.join("\n"))];
}

if (ask.has("all")) {
  root.dataset.still = "";
  // tables, forms and charts draw in a few steps: wait until two looks in a row are the same
  let was = "";
  for (let i = 0; i < 20; i++) {
    await new Promise((r) => setTimeout(r, 300));
    const prints = list.map(
        ({ p, s }, i): Print => ({
          part: p.id,
          title: p.title,
          state: s.name,
          wide: !!s.wide,
          is: print(figures[i]),
        }),
      ),
      now = JSON.stringify(prints);
    if (now === was || i === 19) {
      tell({ prints });
      break;
    }
    was = now;
  }
} else
  new ResizeObserver(() =>
    tell({ height: Math.ceil(document.body.getBoundingClientRect().height) }),
  ).observe(document.body);
