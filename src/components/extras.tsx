/**
 * What a table can have beside the rest, each only in the page that names it: a table without them does not carry their code.
 *
 *   const table = createTable({ columns, key: (r) => r.id, source, select: true, groupBy: groupRows("status", { sums: { total: "sum" } }) });
 *   <DataTable table={table} label="Orders" extras={[columnWidths({ keep: "orders" }), csvButton({ name: "orders" })]} />
 *   <PickedBar table={table}><button type="button" onClick={archive}>Archive</button></PickedBar>
 *
 * columnWidths() lets the reader draw the columns wider, csvButton() saves the rows as a file, groupRows() puts them in groups with their sums, and <PickedBar> comes
 * up when rows are picked. Looks: shapes/extras.css.
 */
/** @jsxRuntime automatic */
/** @jsxImportSource dicranum */
import { csvOf } from "../data/csv";
import {
  groupedSource,
  groupNamer,
  type GroupedPage,
  type GroupKey,
  type GroupRules,
  type RowGroup,
  type SumKind,
  type SumValue,
} from "../data/group";
import type { Source } from "../data/view";
import { oops } from "../dev";
import {
  nameOf,
  type Column,
  type GroupPart,
  type Table,
  type TableExtra,
} from "../headless/table";
import type { Child } from "../jsx-runtime";
import { For } from "../list";
import { store } from "../platform";
import { computed, effect, onCleanup, onMount, signal, untrack, type Signal } from "../reactive";
import { EXTRA_WORDS, type ExtraWords } from "../words";

// ---------------------------------------------------------------- the width of a column

export interface WidthOptions {
  /** Keeps the widths for the next visit, under this name in the browser's store. */
  keep?: string;
  /** No column is narrower than this, in px (56). */
  min?: number;
  words?: Partial<ExtraWords>;
}
const WIDEST = 1200,
  /** a checkbox, the button that opens a row: as in shapes/table.css */ LEAD = 36,
  /** a column that came when the others had their widths */ NEW = 160;

/** What was kept, when it is what this writes. */
const kept = (name: string | undefined): Record<string, number> | null => {
  try {
    const o: unknown = JSON.parse((name && store.get(name)) || "null");
    return o && typeof o === "object" && Object.values(o).every((x) => Number.isFinite(x))
      ? (o as Record<string, number>)
      : null;
  } catch {
    return null;
  }
};

/**
 * A grip at the end of each column's name: dragged, or with the arrow keys, it makes the column wider or narrower. Enter or a double click fits it to what is in it. The table
 * is laid out by itself until the first drag; from then on each column has its width and the last one takes what is left. Text that has no room ends in "…".
 */
export const columnWidths =
  ({ keep, min = 56, words }: WidthOptions = {}): TableExtra =>
  (table) => {
    const say = { ...EXTRA_WORDS, ...words },
      widths = signal<Record<string, number> | null>(null),
      // what a screen reader is told before there are any
      seen = signal(0),
      sized = computed(() => !!widths.value),
      grips = new Map<string, HTMLElement>();
    let box!: HTMLTableElement;
    const lead = () => Number(box.dataset.lead ?? 0) * LEAD;
    const wide = (key: string) => grips.get(key)!.parentElement!.getBoundingClientRect().width;
    const put = (key: string, to: number) => {
      // the others stay as they are now, laid out by the browser until here
      const now =
        widths.peek() ?? Object.fromEntries(table.columns.peek().map((c) => [c.key, wide(c.key)]));
      widths.value = { ...now, [key]: Math.round(Math.max(min, Math.min(WIDEST, to))) };
    };
    const save = () => {
      if (keep) store.set(keep, JSON.stringify(widths.peek()));
    };
    /** As wide as the longest text in it, on one line. */
    const fit = (key: string) => {
      const was = box.style.width;
      box.dataset.fit = "";
      box.style.width = "max-content";
      const to = Math.min(480, Math.ceil(wide(key)) + 1);
      box.style.width = was;
      delete box.dataset.fit;
      put(key, to);
      save();
    };
    return {
      start: (
        <colgroup
          class="tbl-widths"
          ref={(el) => {
            onMount(() => {
              box = el.parentElement as HTMLTableElement;
              widths.value = kept(keep);
              effect(() => {
                const w = widths.value;
                box.toggleAttribute("data-sized", !!w);
                if (w)
                  box.style.setProperty(
                    "--tbl-wide",
                    `${table.columns.value.reduce((n, c) => n + (w[c.key] ?? NEW), lead())}px`,
                  );
              });
            });
          }}
        >
          {() =>
            sized.value && [
              ...Array.from({ length: lead() / LEAD }, () => <col style={`width:${LEAD}px`} />),
              // the last one takes what is left
              ...table.columns.value
                .slice(0, -1)
                .map((c) => <col style={() => ({ width: `${widths.value?.[c.key] ?? NEW}px` })} />),
              <col />,
            ]
          }
        </colgroup>
      ),
      head: (c) => {
        let from: { x: number; w: number } | null = null;
        const end = () => {
          if (from) save();
          from = null;
        };
        return (
          <span
            class="tbl-grip"
            role="separator"
            tabindex="0"
            aria-orientation="vertical"
            aria-label={say.width(nameOf(c))}
            aria-valuemin={min}
            aria-valuemax={WIDEST}
            aria-valuenow={() => Math.round(widths.value?.[c.key] ?? seen.value)}
            ref={(el) => {
              grips.set(c.key, el);
            }}
            onFocus={() => {
              seen.value = wide(c.key);
            }}
            // a double click would mark the word beside it
            onMouseDown={(e) => e.preventDefault()}
            onPointerDown={(e) => {
              if (e.button) return;
              e.preventDefault();
              e.currentTarget.setPointerCapture(e.pointerId);
              from = { x: e.clientX, w: wide(c.key) };
            }}
            onPointerMove={(e) => {
              if (from && e.clientX !== from.x) put(c.key, from.w + e.clientX - from.x);
            }}
            onLostpointercapture={end}
            onDblclick={() => fit(c.key)}
            onKeyDown={(e) => {
              const step = { ArrowLeft: -16, ArrowRight: 16 }[e.key];
              if (step) {
                put(c.key, wide(c.key) + step * (e.shiftKey ? 4 : 1));
                save();
              } else if (e.key === "Enter") fit(c.key);
              else return;
              e.preventDefault();
              e.stopPropagation();
            }}
          />
        );
      },
    };
  };

// ---------------------------------------------------------------- the rows as a file

/**
 * All rows of a table that pass its filters, in its order, not only those on screen; of a tree those under them too, as far as they are at hand. Rows on a server are asked
 * for a page after another, size at a time (200). For very many rows let the server write the file.
 */
export async function allRows<R>(
  table: Pick<Table<R>, "view" | "options">,
  { size = 200, signal: stop }: { size?: number; signal?: AbortSignal } = {},
): Promise<readonly R[]> {
  const { source: given, tree, groupBy, columns, key } = table.options,
    under = tree?.children && given.under?.(tree.children),
    source = (groupBy ? groupBy.source(given, columns) : (under ?? given)) as Source<R>,
    view = table.view.peek(),
    quiet = stop ?? new AbortController().signal,
    ask = (page: number, size: number) => untrack(() => source({ ...view, page, size }, quiet));
  if (source.atHand) {
    const a = await ask(1, Infinity),
      out: R[] = [];
    const lay = (rows: readonly R[]) => {
      for (const r of rows) {
        out.push(r);
        if (tree?.children) lay(a.under?.(r) ?? tree.children(r) ?? []);
      }
    };
    lay(a.rows);
    return out;
  }
  // by key: a row that moved to the next page while this one was read is not written twice
  const out = new Map<string | number, R>();
  for (let page = 1, seen = 0; ; page++) {
    const a = await ask(page, size);
    quiet.throwIfAborted();
    for (const r of a.rows) out.set(key(r), r);
    seen += a.rows.length;
    // a server may give fewer than it was asked for: its pages are of that size then
    if (page === 1 && a.rows.length) size = Math.min(size, a.rows.length);
    if (!a.rows.length || seen >= a.matched) return [...out.values()];
  }
}

/** Gives the reader a file with this text. */
export function saveFile(name: string, text: string, type = "text/plain") {
  const url = URL.createObjectURL(new Blob([text], { type: `${type};charset=utf-8` })),
    a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  // Safari reads it after the click
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

export interface CsvOptions {
  /** The file's name, without .csv: "orders". */
  name?: string;
  /** Rows on a server: how many to ask for at once (200). */
  size?: number;
}
/** Saves a table's rows as a CSV file: those that pass the filters, on all pages, with the columns on screen. picked: only the picked ones. */
export async function saveCsv<R>(
  table: Table<R>,
  { name = "table", picked, ...o }: CsvOptions & { picked?: boolean; signal?: AbortSignal } = {},
): Promise<void> {
  const rows = picked ? [...table.selected.peek().values()] : await allRows(table, o);
  // the mark at the start tells Excel that it is UTF-8
  saveFile(`${name}.csv`, `\uFEFF${csvOf(rows, table.columns.peek())}`, "text/csv");
}

/** A button over the table that saves its rows with saveCsv(). It says when it is at it, and when that failed. */
export const csvButton =
  ({ words, ...o }: CsvOptions & { words?: Partial<ExtraWords> } = {}): TableExtra =>
  (table) => {
    const say = { ...EXTRA_WORDS, ...words },
      state = signal<"csv" | "csvBusy" | "csvFailed">("csv"),
      gone = new AbortController();
    onCleanup(() => gone.abort());
    return {
      tools: (
        <button
          type="button"
          class="tbl-csv"
          aria-busy={() => (state.value === "csvBusy" ? "true" : undefined)}
          onClick={async () => {
            if (state.peek() === "csvBusy") return;
            state.value = "csvBusy";
            try {
              await saveCsv(table, { ...o, signal: gone.signal });
              state.value = "csv";
            } catch {
              state.value = "csvFailed";
            }
          }}
        >
          {() => say[state.value]}
          <span class="ui-sr" role="status">
            {() => state.value !== "csv" && say[state.value]}
          </span>
        </button>
      ),
    };
  };

// ---------------------------------------------------------------- rows in groups

export interface GroupOptions<R> extends Omit<GroupRules<R>, "sums"> {
  /** What stands in a group's own row, by the key of a column: { total: "sum" }, or with how it is written: { total: { of: "sum", show: money } }. */
  sums?: Record<string, SumKind<R> | { of: SumKind<R>; show?: (value: SumValue) => Child }>;
  /** What a group is called. Left out: the words the column's choice() has for it, or its value. */
  name?: (value: string) => Child;
  /** true: closed at first. Or the names of the closed ones in a signal of yours, to close all or open all. */
  closed?: boolean | Signal<ReadonlySet<string>>;
  /** A last row with the sums of all groups. */
  whole?: boolean;
  words?: Partial<ExtraWords>;
}
const NONE: readonly never[] = [],
  plainly = (v: SumValue) => (typeof v === "number" ? v.toLocaleString("en-US") : v);

/**
 * For groupBy of createTable: the rows stand group by group, each under a row of its own that closes it and has its sums. The sums are of all rows that pass the filters, also
 * those on other pages. Rows at hand stand on one page unless createTable has a size. Not with a tree or virtualRows().
 */
export function groupRows<R>(by: GroupKey<R>, o: GroupOptions<R> = {}): GroupPart<R> {
  return {
    source: (source, columns) => groupedSource(source, columns, by, o),
    draw(table, row, lead) {
      const { all, columns, options } = table;
      if (options.tree)
        throw oops(
          "createTable({ groupBy }) does not go with tree: both say what a row stands under. Leave one of them out.",
        );
      const nameIt = groupNamer(by, all),
        say = { ...EXTRA_WORDS, ...o.words },
        closed = typeof o.closed === "object" ? o.closed : signal<ReadonlySet<string>>(new Set()),
        // with closed: true the set holds those the reader opened
        open = (v: string) => (o.closed === true) === closed.value.has(v);
      const title = (v: string): Child =>
        o.name?.(v) ??
        ((v && typeof by === "string" && all.find((c) => c.key === by)?.choice?.(v)) || v || "–");
      const parts = computed(() => {
        const a = table.answer.value as GroupedPage<R> | null,
          about = new Map(a?.groups.map((g) => [g.value, g])),
          out = new Map<string, RowGroup & { rows: R[] }>();
        for (const r of table.rows.value) {
          const value = nameIt(r),
            had = out.get(value);
          if (had) had.rows.push(r);
          else out.set(value, { value, count: 0, sums: {}, ...about.get(value), rows: [r] });
        }
        return [...out.values()];
      });
      /** A group's row, and the last one: its name as far as the first sum, then the sums. */
      const line = (g: () => RowGroup, kind: string, name: () => Child) => (
        <tr class={kind} role="row">
          {() => {
            const list = columns.value,
              first = list.findIndex((c, i) => i > 0 && o.sums?.[c.key]),
              wide = first < 0 ? list.length : first;
            return [
              <th scope="row" role="rowheader" colspan={wide + lead}>
                <div>{name()}</div>
              </th>,
              ...list.slice(wide).map((c: Column<R>) => (
                <td {...table.cell(c)} role="cell" data-label={nameOf(c)}>
                  {() => {
                    const how = o.sums?.[c.key],
                      v = g().sums[c.key];
                    if (!how || v === null || v === undefined) return null;
                    return typeof how === "object" && how.show ? how.show(v) : plainly(v);
                  }}
                </td>
              )),
            ];
          }}
        </tr>
      );
      return (
        <>
          <For each={parts} key={(g) => g.value}>
            {(g) => {
              const v = g.value.value;
              return (
                <>
                  {line(
                    () => g.value,
                    "tbl-group",
                    () => (
                      <button
                        type="button"
                        aria-expanded={() => String(open(v)) as "true"}
                        onClick={() => {
                          const next = new Set(closed.peek());
                          if (!next.delete(v)) next.add(v);
                          closed.value = next;
                        }}
                      >
                        <span>{title(v)}</span>{" "}
                        <small>
                          {() => plainly(g.value.count)}
                          <span class="ui-sr"> {say.rows}</span>
                        </small>
                      </button>
                    ),
                  )}
                  <For each={() => (open(v) ? g.value.rows : NONE)} key={options.key}>
                    {(r) => row(r)}
                  </For>
                </>
              );
            }}
          </For>
          {() =>
            o.whole &&
            parts.value.length > 0 &&
            line(
              () => (table.answer.value as GroupedPage<R>).whole,
              "tbl-whole",
              () => say.whole,
            )
          }
        </>
      );
    },
  };
}

// ---------------------------------------------------------------- what to do with the picked rows

export interface PickedBarProps<R> {
  /** The table whose rows are picked: select: true in createTable. */
  table?: Table<R>;
  /** Without a table: how many things are picked, and what lets go of them. */
  count?: () => number;
  clear?: () => void;
  /** Another button: it picks all rows that pass the filters, on every page. Rows on a server are all read for that. */
  all?: boolean;
  words?: Partial<ExtraWords>;
  /** The buttons. */
  children: Child;
}
/** Comes up at the foot of the screen while rows are picked: how many, what can be done with them, and a button that lets go of them. It goes after the table. */
export function PickedBar<R>({ table, all, words, children, ...o }: PickedBarProps<R>) {
  if (!table && !(o.count && o.clear))
    throw oops("<PickedBar> needs the table whose rows are picked, or count and clear.");
  const say = { ...EXTRA_WORDS, ...words },
    count = o.count ?? (() => table!.selected.value.size),
    some = computed(() => count() > 0),
    busy = signal(false),
    failed = signal(false),
    gone = new AbortController();
  onCleanup(() => gone.abort());
  let bar: HTMLElement | undefined;
  const clear = () => {
    // the bar goes, and must not take the keyboard with it
    const next =
      bar!.contains(document.activeElement) &&
      [...document.querySelectorAll<HTMLElement>(".tbl-box")]
        .filter((x) => x.compareDocumentPosition(bar!) & Node.DOCUMENT_POSITION_FOLLOWING)
        .at(-1);
    (o.clear ?? table!.clearSelected)();
    if (next) next.focus({ preventScroll: true });
  };
  const pickAll = async () => {
    if (busy.peek()) return;
    busy.value = true;
    failed.value = false;
    try {
      const rows = await allRows(table!, { signal: gone.signal }),
        key = table!.options.key,
        picked = table!.selected as Signal<ReadonlyMap<string | number, R>>;
      picked.value = new Map([...picked.peek(), ...rows.map((r) => [key(r), r] as const)]);
    } catch {
      failed.value = true;
    }
    busy.value = false;
  };
  const max = typeof table?.options.select === "object" && table.options.select.max;
  return (
    <>
      {() =>
        some.value && (
          <div
            class="picked-bar"
            role="group"
            aria-label={say.picked}
            ref={(el) => {
              bar = el;
            }}
          >
            <span>{() => say.count(count())}</span>
            {all && table && !max ? (
              <button
                type="button"
                hidden={() => count() >= table.matched.value}
                aria-busy={() => (busy.value ? "true" : undefined)}
                onClick={pickAll}
              >
                {() => (failed.value ? say.allFailed : say.all(table.matched.value))}
              </button>
            ) : null}
            <div>{children}</div>
            <button type="button" class="picked-clear" onClick={() => untrack(clear)}>
              {say.clear}
            </button>
          </div>
        )
      }
    </>
  );
}
