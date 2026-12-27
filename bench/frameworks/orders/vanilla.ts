/** By hand: rows are cloned from a template, kept by id while they stay, and written only where their order is another object. */
import {
  COLUMNS,
  cut,
  first,
  look,
  money,
  type Order,
  refetched,
  type Sort,
  ticked,
  toggled,
} from "../shared";

const main = document.getElementById("main")!;
main.innerHTML = `<div><input id="word" aria-label="Customer"><button id="next">Next</button><button id="tick">Tick</button><button id="refetch">Refetch</button><p id="count"></p><table><thead><tr><th></th>${COLUMNS.map((c) => `<th><button id="by-${c.key}">${c.label}</button></th>`).join("")}</tr></thead><tbody></tbody></table></div>`;
const body = main.querySelector("tbody")!,
  count = document.getElementById("count")!,
  template = document.createElement("template");
template.innerHTML = `<tr class=""><td><input type="checkbox" aria-label="Pick"></td><td class="n"> </td><td> </td><td> </td><td><span> </span></td><td class="n"> </td><td class="n"> </td><td> </td></tr>`;
const shape = template.content.firstElementChild!;

interface Line {
  row: Order;
  tr: HTMLTableRowElement;
}
let rows: readonly Order[] = first,
  found = rows,
  word = "",
  sort: Sort = "",
  page = 1,
  picked: ReadonlySet<number> = new Set(),
  lines = new Map<number, Line>();
const ids = new WeakMap<Element, number>();

const text = (cell: Element, v: string | number) => {
  const t = cell.firstChild!,
    s = String(v);
  if (t.nodeValue !== s) t.nodeValue = s;
};
const write = (tr: HTMLTableRowElement, r: Order) => {
  const c = tr.children,
    tag = c[4].firstElementChild!;
  text(c[1], r.id);
  text(c[2], r.customer);
  text(c[3], r.country);
  tag.className = `tag ${r.status}`;
  text(tag, r.status);
  text(c[5], money(r.total));
  text(c[6], r.items);
  text(c[7], r.day);
};
const mark = (tr: Element, on: boolean) => {
  tr.className = on ? "danger" : "";
  (tr.firstElementChild!.firstElementChild as HTMLInputElement).checked = on;
};
const tell = () => (count.textContent = `${found.length} orders, ${picked.size} picked`);
const draw = () => {
  const next = new Map<number, Line>();
  let at = body.firstChild,
    fresh: DocumentFragment | null = null;
  const shown = cut(found, page);
  if (!shown.some((r) => lines.has(r.id))) {
    body.textContent = "";
    at = null;
    fresh = document.createDocumentFragment();
  }
  for (const row of shown) {
    let line = lines.get(row.id);
    if (!line) {
      line = { row, tr: shape.cloneNode(true) as HTMLTableRowElement };
      ids.set(line.tr, row.id);
      write(line.tr, row);
      if (picked.has(row.id)) mark(line.tr, true);
    } else if (line.row !== row) {
      write(line.tr, row);
      line.row = row;
    }
    next.set(row.id, line);
    if (line.tr === at) at = at.nextSibling;
    else (fresh ?? body).insertBefore(line.tr, at);
  }
  while (at) {
    const gone = at;
    at = at.nextSibling;
    gone.remove();
  }
  if (fresh) body.appendChild(fresh);
  lines = next;
  tell();
};
const work = () => {
  found = look(rows, word, sort);
  draw();
};
const on = (id: string, type: string, fn: () => void) =>
  document.getElementById(id)!.addEventListener(type, fn);
on("word", "input", () => {
  word = (document.getElementById("word") as HTMLInputElement).value;
  page = 1;
  work();
});
on("next", "click", () => {
  page++;
  draw();
});
on("tick", "click", () => {
  rows = ticked(rows);
  work();
});
on("refetch", "click", () => {
  rows = refetched();
  work();
});
for (const c of COLUMNS)
  on(`by-${c.key}`, "click", () => {
    sort = c.key;
    page = 1;
    work();
  });
body.addEventListener("change", (e) => {
  const tr = (e.target as Element).closest("tr")!,
    id = ids.get(tr)!;
  picked = toggled(picked, id);
  mark(tr, picked.has(id));
  tell();
});
draw();
