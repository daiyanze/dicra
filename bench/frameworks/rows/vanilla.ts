/** By hand, as fast as it goes: a cloned template and one listener for all rows. */
import { build, type Row } from "../shared";

const main = document.getElementById("main")!;
main.innerHTML = `<div><button id="run">Create 1,000</button><button id="runlots">Create 10,000</button><button id="add">Append 1,000</button><button id="update">Update every 10th</button><button id="swap">Swap</button><button id="clear">Clear</button><table><tbody></tbody></table></div>`;
const body = main.querySelector("tbody")!,
  template = document.createElement("template");
template.innerHTML = `<tr class=""><td class="n"> </td><td><a> </a></td><td><a><span class="x" aria-hidden="true"></span></a></td><td class="rest"></td></tr>`;
const shape = template.content.firstElementChild!;

interface Line {
  row: Row;
  tr: Element;
  text: ChildNode;
}
let lines: Line[] = [],
  picked: Element | null = null;
const add = (rows: Row[]) => {
  const f = document.createDocumentFragment();
  for (const row of rows) {
    const tr = shape.cloneNode(true) as Element,
      id = tr.firstChild!,
      text = id.nextSibling!.firstChild!.firstChild!;
    id.firstChild!.nodeValue = String(row.id);
    text.nodeValue = row.label;
    lines.push({ row, tr, text });
    f.appendChild(tr);
  }
  body.appendChild(f);
};
const clear = () => {
  body.textContent = "";
  lines = [];
  picked = null;
};
const on = (id: string, fn: () => void) =>
  document.getElementById(id)!.addEventListener("click", fn);
on("run", () => {
  clear();
  add(build(1000));
});
on("runlots", () => {
  clear();
  add(build(10_000));
});
on("add", () => add(build(1000)));
on("update", () => {
  for (let i = 0; i < lines.length; i += 10) lines[i].text.nodeValue = lines[i].row.label += " !!!";
});
on("swap", () => {
  if (lines.length < 999) return;
  const [a, b] = [lines[1], lines[998]],
    after = b.tr.nextSibling;
  body.insertBefore(b.tr, a.tr);
  body.insertBefore(a.tr, after);
  lines[1] = b;
  lines[998] = a;
});
on("clear", clear);
body.addEventListener("click", (e) => {
  const cell = (e.target as Element).closest("td"),
    tr = cell?.parentElement;
  if (cell?.cellIndex === 1) {
    if (picked) picked.className = "";
    picked = tr!;
    picked.className = "danger";
  } else if (cell?.cellIndex === 2) {
    lines = lines.filter((l) => l.tr !== tr);
    tr!.remove();
  }
});
