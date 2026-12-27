import { For } from "../../../src/list";
import { computed, members, signal } from "../../../src/reactive";
import { render } from "../../../src/render";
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

const rows = signal<readonly Order[]>(first),
  word = signal(""),
  sort = signal<Sort>(""),
  page = signal(1),
  picked = signal<ReadonlySet<number>>(new Set()),
  isPicked = members(picked);
const found = computed(() => look(rows.value, word.value, sort.value)),
  shown = computed(() => cut(found.value, page.value));

const App = () => (
  <div>
    <input
      id="word"
      aria-label="Customer"
      onInput={(e) => {
        page.value = 1;
        word.value = e.currentTarget.value;
      }}
    />
    <button id="next" onClick={() => page.value++}>
      Next
    </button>
    <button id="tick" onClick={() => (rows.value = ticked(rows.value))}>
      Tick
    </button>
    <button id="refetch" onClick={() => (rows.value = refetched())}>
      Refetch
    </button>
    <p id="count">
      {() => found.value.length} orders, {() => picked.value.size} picked
    </p>
    <table>
      <thead>
        <tr>
          <th />
          {COLUMNS.map((c) => (
            <th>
              <button
                id={`by-${c.key}`}
                onClick={() => {
                  page.value = 1;
                  sort.value = c.key;
                }}
              >
                {c.label}
              </button>
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        <For each={shown} key={(r) => r.id}>
          {(row) => {
            const id = row.value.id;
            return (
              <tr class={() => (isPicked(id) ? "danger" : "")}>
                <td>
                  <input
                    type="checkbox"
                    aria-label="Pick"
                    checked={() => isPicked(id)}
                    onChange={() => (picked.value = toggled(picked.value, id))}
                  />
                </td>
                <td class="n">{id}</td>
                <td>{() => row.value.customer}</td>
                <td>{() => row.value.country}</td>
                <td>
                  <span class={() => `tag ${row.value.status}`}>{() => row.value.status}</span>
                </td>
                <td class="n">{() => money(row.value.total)}</td>
                <td class="n">{() => row.value.items}</td>
                <td>{() => row.value.day}</td>
              </tr>
            );
          }}
        </For>
      </tbody>
    </table>
  </div>
);
render(document.getElementById("main")!, App);
