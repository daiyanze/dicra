/**
 * The fields a list is filtered with, ready made. Each takes a label and a value: a signal it reads and writes.
 *
 *   const kind = signal<Filter>({});
 *   <MultiSelect label="Status" value={kind} items={[{ value: "paid", label: "Paid" }]} />      kind.value is { in: ["paid"] }
 *
 * TextFilter { text }, NumberRange { min, max }, DateRange { from, to } and MultiSelect { in } hold a Filter, so one of a table goes straight in:
 * value={table.filter("status")}, or shorter <TableFilter table={table} column="status" />. Autocomplete holds a string.
 * Looks: shapes/field.css, combo.css, date.css, chips.css.
 */
/** @jsxRuntime automatic */
/** @jsxImportSource dicra */
import type { Filter } from "../data/view";
import {
  createAutocomplete,
  createMultiSelect,
  type FindOptions,
  type FindState,
} from "../headless/combobox";
import { createDateRange, spanText } from "../headless/daterange";
import { createNumberRange } from "../headless/numberrange";
import type { SelectItem } from "../headless/select";
import type { Column, Table } from "../headless/table";
import type { Child } from "../jsx-runtime";
import { computed, effect, untrack, type ReadSignal, type Signal } from "../reactive";
import { FILTER_WORDS, type FilterWords } from "../words";

let made = 0;
interface FieldProps {
  label: string;
  /** The label is only for screen readers. */
  hideLabel?: boolean;
  /** One of a kind on the page. Give it when the page is drawn on a server first; else it is made up. */
  id?: string;
  /** Words in another language. */
  words?: Partial<FilterWords>;
}
const idFor = (p: FieldProps) => p.id ?? `fld-${++made}`;
const Name = ({
  p,
  children,
  ...set
}: { p: FieldProps; children?: Child } & Record<string, unknown>) => (
  <label {...set} class={{ "ui-sr": p.hideLabel }}>
    {p.label}
  </label>
);

export function TextFilter(p: FieldProps & { value: Signal<Filter>; placeholder?: string }) {
  const id = idFor(p);
  return (
    <div class="fld">
      <Name p={p} for={id} />
      <input
        id={id}
        type="search"
        autocomplete="off"
        placeholder={p.placeholder}
        onInput={(e) => {
          const text = e.currentTarget.value;
          p.value.value = text ? { text } : {};
        }}
        ref={(el) => {
          effect(() => {
            const t = p.value.value.text ?? "";
            if (el.value !== t) el.value = t;
          });
        }}
      />
    </div>
  );
}

export function NumberRange(p: FieldProps & { value: Signal<Filter> }) {
  const r = createNumberRange(p),
    id = idFor(p);
  return (
    <div class="fld" role="group" aria-labelledby={id}>
      <span id={id} class={{ "fld-label": true, "ui-sr": p.hideLabel }}>
        {p.label}
      </span>
      <span class="fld-pair">
        <input {...r.input("min")} />
        <input {...r.input("max")} />
      </span>
    </div>
  );
}

/** What is in a panel, drawn when it opens for the first time: a table has one for each column, and most stay closed. */
const Inside = ({ open, children }: { open: ReadSignal<boolean>; children: () => Child }) => {
  let seen = false;
  const on = computed(() => (seen ||= open.value));
  return <>{() => on.value && untrack(children)}</>;
};

const Says = ({
  state,
  words,
  shown,
  total,
}: {
  state: ReadSignal<FindState>;
  words: FilterWords;
  shown: ReadSignal<readonly unknown[]>;
  total: ReadSignal<number>;
}) => (
  <div class="cmb-says" role="status">
    {() => {
      if (state.value === "loading") return words.loading;
      if (state.value === "error") return words.searchFailed;
      if (state.value === "none") return words.noMatch;
      return total.value > shown.value.length ? words.more(shown.value.length, total.value) : null;
    }}
  </div>
);

type Choices<T extends SelectItem> = Omit<FindOptions<T>, "id"> & {
  /** What an option shows: its label. */
  option?: (item: T) => Child;
};

export function MultiSelect<T extends SelectItem>(
  p: FieldProps &
    Choices<T> & {
      value: Signal<Filter>;
      placeholder?: string;
      /** one at a time */ one?: boolean;
    },
) {
  const words = { ...FILTER_WORDS, ...p.words },
    now = computed(() => p.value.value.in ?? []);
  const set = (list: readonly string[]) => {
    p.value.value = list.length ? { in: list } : {};
  };
  const value: Signal<readonly string[]> = {
    get value() {
      return now.value;
    },
    set value(v) {
      set(v);
    },
    peek: () => p.value.peek().in ?? [],
    subscribe: now.subscribe.bind(now),
  };
  const m = createMultiSelect({ ...p, id: idFor(p), value });
  return (
    <div class="fld">
      <Name p={p} {...m.label} />
      <button {...m.trigger} class="fld-btn" aria-labelledby={`${m.label.id} ${m.trigger.id}`}>
        <span>
          {() => {
            const s = m.selected.value;
            return s.length
              ? s[0].label + (s.length > 1 ? ` +${s.length - 1}` : "")
              : (p.placeholder ?? words.all);
          }}
        </span>
      </button>
      <div {...m.panel} class="cmb">
        <Inside open={m.open}>
          {() => (
            <>
              <input
                {...m.input}
                placeholder={words.search}
                aria-label={`${p.label}, ${words.search}`}
              />
              <div {...m.list}>
                {() =>
                  m.shown.value.map((i) => <div {...m.option(i)}>{p.option?.(i) ?? i.label}</div>)
                }
              </div>
              <Says {...m} words={words} />
              <button
                type="button"
                class="cmb-clear"
                hidden={() => !now.value.length}
                onClick={m.clear}
              >
                {words.clear}
              </button>
            </>
          )}
        </Inside>
      </div>
    </div>
  );
}

export function Autocomplete<T extends SelectItem>(
  p: FieldProps &
    Choices<T> & {
      value: Signal<string>;
      placeholder?: string;
      /** any text will do: the options are suggestions */ free?: boolean;
    },
) {
  const words = { ...FILTER_WORDS, ...p.words },
    a = createAutocomplete({ ...p, id: idFor(p) });
  return (
    <div class="fld">
      <Name p={p} {...a.label} />
      <input {...a.input} placeholder={p.placeholder} />
      <div {...a.panel} class="cmb">
        <Inside open={a.open}>
          {() => (
            <>
              <div {...a.list}>
                {() =>
                  a.shown.value.map((i) => <div {...a.option(i)}>{p.option?.(i) ?? i.label}</div>)
                }
              </div>
              <Says {...a} words={words} />
            </>
          )}
        </Inside>
      </div>
    </div>
  );
}

export function DateRange(
  p: FieldProps & {
    value: Signal<Filter>;
    /** The first and the last day that can be picked. */ min?: string;
    max?: string;
  },
) {
  const words = { ...FILTER_WORDS, ...p.words },
    d = createDateRange({ ...p, id: idFor(p) });
  return (
    <div class="fld">
      <Name p={p} {...d.label} />
      <button {...d.trigger} class="fld-btn" aria-labelledby={`${d.label.id} ${d.trigger.id}`}>
        <span>{() => spanText(p.value.value) || words.anyDate}</span>
      </button>
      <div {...d.panel} class="date">
        <Inside open={d.open}>
          {() => (
            <>
              <div class="date-side">
                {words.spans.map(([name, n]) => (
                  <button {...d.shortcut(n)}>{name}</button>
                ))}
                <button {...d.shortcut(null)}>{words.anyDate}</button>
              </div>
              <div>
                <div class="fld-pair">
                  <input {...d.input("from")} />
                  <input {...d.input("to")} />
                </div>
                <div class="date-head">
                  <button {...d.turn(-12)}>«</button>
                  <button {...d.turn(-1)}>‹</button>
                  <b aria-live="polite">{d.title}</b>
                  <button {...d.turn(1)}>›</button>
                  <button {...d.turn(12)}>»</button>
                </div>
                <table {...d.grid}>
                  <thead>
                    <tr>
                      {d.weekdays.map(([short, long]) => (
                        <th scope="col" abbr={long}>
                          {short}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {() =>
                      d.weeks.value.map((w) => (
                        <tr>
                          {w.map((x) => (
                            <td {...d.cell(x)}>
                              <button {...d.day(x)}>{Number(x.slice(8))}</button>
                            </td>
                          ))}
                        </tr>
                      ))
                    }
                  </tbody>
                </table>
              </div>
            </>
          )}
        </Inside>
      </div>
    </div>
  );
}

/** The filter of a table's column, wherever it stands: the field that suits what the column filters on. */
export function TableFilter<R>({
  table,
  column,
  hideLabel,
  id,
  placeholder,
}: {
  table: Table<R>;
  column: string;
  hideLabel?: boolean;
  id?: string;
  placeholder?: string;
}) {
  const value = table.filter(column),
    c = table.all.find((x) => x.key === column)!,
    words = { ...FILTER_WORDS, ...table.words };
  const p = {
    value,
    id,
    words,
    hideLabel,
    label: hideLabel ? words.filter(c.label || c.key) : c.label || c.key,
  };
  if (c.filter === "number") return <NumberRange {...p} />;
  if (c.filter === "date") return <DateRange {...p} />;
  if (c.filter === "text") return <TextFilter {...p} placeholder={placeholder} />;
  type Item = SelectItem & { count: number };
  const name = (v: string) => c.choice?.(v) ?? v;
  const items = computed(() => {
    const list = table.choices(column),
      now = value.value.in ?? [];
    // one in the address may not be among them, or they are not there yet
    return [
      ...list,
      ...now.filter((v) => !list.some(([x]) => x === v)).map((v) => [v, 0] as const),
    ].map(([v, count]): Item => ({ value: v, label: name(v), count }));
  });
  return (
    <MultiSelect
      {...p}
      one={c.one}
      placeholder={placeholder}
      items={() => items.value}
      option={(i: Item) => (
        <>
          <span>{i.label}</span>
          {i.count ? <small>{i.count.toLocaleString(words.locale)}</small> : null}
        </>
      )}
    />
  );
}

/** What a filter asks for, in a few words. */
export function filterText<R>(c: Column<R>, f: Filter): string {
  if (f.in) return f.in.map((v) => c.choice?.(v) ?? v).join(", ");
  if (f.text !== undefined) return f.text;
  if (f.from || f.to) return spanText(f);
  if (f.max === undefined) return `≥ ${f.min}`;
  return f.min === undefined ? `≤ ${f.max}` : `${f.min} – ${f.max}`;
}

/** Things somebody chose, each with a button that takes it out: picked rows, tags, the filters that are on. */
export function Chips({
  label,
  items,
  remove,
  clear,
  words: own,
}: {
  /** What they are, for screen readers: "Extensions to compare" */
  label?: string;
  items: () => readonly { value: string | number; label: string }[];
  remove: (value: string | number) => void;
  /** Takes all of them out: a button, once there are two. */
  clear?: () => void;
  words?: Partial<FilterWords>;
}) {
  const words = { ...FILTER_WORDS, ...own },
    on = computed(items);
  let box!: HTMLElement;
  /** Takes one out and puts the focus on the one that takes its place. */
  const off = (value: string | number) => {
    const i = on.peek().findIndex((x) => x.value === value);
    remove(value);
    const left = box.querySelectorAll<HTMLElement>("button");
    (left[Math.min(i, left.length - 1)] ?? box).focus();
  };
  return (
    <div
      class="chips"
      role="group"
      aria-label={label}
      tabindex="-1"
      hidden={() => !on.value.length}
      ref={(el) => {
        box = el;
      }}
    >
      {() => [
        ...on.value.map((x) => (
          <span class="chip">
            <span>{x.label}</span>
            <button type="button" aria-label={words.remove(x.label)} onClick={() => off(x.value)}>
              ×
            </button>
          </span>
        )),
        clear && on.value.length > 1 ? (
          <button
            type="button"
            class="chips-all"
            onClick={() => {
              clear();
              box.focus();
            }}
          >
            {words.clearAll}
          </button>
        ) : null,
      ]}
    </div>
  );
}

/** The filters that are on, each with a button that takes it off. */
export const FilterChips = <R,>({ table }: { table: Table<R> }) => (
  <Chips
    words={table.words}
    clear={table.clearFilters}
    remove={(k) => table.setFilter(String(k), null)}
    items={() => {
      const { filter } = table.view.value;
      return table.all
        .filter((c) => filter[c.key])
        .map((c) => ({
          value: c.key,
          label: `${c.label || c.key}: ${filterText(c, filter[c.key])}`,
        }));
    }}
  />
);
