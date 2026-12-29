import { For } from "../../../src/list";
import { batch, type Signal, selector, signal } from "../../../src/reactive";
import { render } from "../../../src/render";
import * as shared from "../shared";

interface Row {
  id: number;
  label: Signal<string>;
}
const build = (n: number): Row[] =>
  shared.build(n).map((r) => ({ id: r.id, label: signal(r.label) }));
const rows = signal<Row[]>([]),
  picked = signal(0),
  isPicked = selector(picked);
const update = () =>
  batch(() => {
    const d = rows.value;
    for (let i = 0; i < d.length; i += 10) d[i].label.value += " !!!";
  });

const App = () => (
  <div>
    <button id="run" onClick={() => (rows.value = build(1000))}>
      Create 1,000
    </button>
    <button id="runlots" onClick={() => (rows.value = build(10_000))}>
      Create 10,000
    </button>
    <button id="add" onClick={() => (rows.value = [...rows.value, ...build(1000)])}>
      Append 1,000
    </button>
    <button id="update" onClick={update}>
      Update every 10th
    </button>
    <button id="swap" onClick={() => (rows.value = shared.swapped(rows.value))}>
      Swap
    </button>
    <button id="clear" onClick={() => (rows.value = [])}>
      Clear
    </button>
    <table>
      <tbody>
        <For each={rows} key={(r) => r.id}>
          {(row) => {
            const { id, label } = row.value;
            return (
              <tr class={() => (isPicked(id) ? "danger" : "")}>
                <td class="n">{id}</td>
                <td>
                  <a onClick={() => (picked.value = id)}>{label}</a>
                </td>
                <td>
                  <a onClick={() => (rows.value = rows.value.filter((x) => x.id !== id))}>
                    <span class="x" aria-hidden="true" />
                  </a>
                </td>
                <td class="rest" />
              </tr>
            );
          }}
        </For>
      </tbody>
    </table>
  </div>
);
render(document.getElementById("main")!, App);
