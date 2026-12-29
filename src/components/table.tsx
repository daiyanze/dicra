/**
 * <DataTable>: createTable() drawn, with shapes/table.css. Sort buttons, a filter under each column that has one, picking, the
 * states (loading, refreshing, empty, error) and the bar with the pages are in it.
 *
 *   const table = createTable({ columns, key: (r) => r.id, source: localSource(rows, columns), url: true });
 *   <DataTable table={table} label="Orders" />
 *
 * A row that opens: detail draws what is under it, and each row gets a button.
 *
 *   <DataTable table={table} label="Orders" detail={(row) => <Lines of={() => row.value.lines} />} />
 *
 * Rows under rows (tree of createTable) are drawn in the first column, each deeper than the one it belongs to. Names over several columns are their group.
 *
 * The header and the first column stay in view while the box scrolls (--tbl-max-h sets its height).
 */
/** @jsxRuntime automatic */
/** @jsxImportSource dicranum */
import { cellOf, nameOf, type Column, type Table, type TableExtra } from "../headless/table";
import { popover } from "../ui/popover";
import type { FilterChips, TableFilter } from "./filters";
import type { RowsPart } from "../headless/virtual";
import { For } from "../list";
import { type Child, nodes, plan } from "../jsx-runtime";
import { pageOf } from "../data/view";
import { oops } from "../dev";
import { computed, effect, fx, onCleanup, onMount, untrack, type ReadSignal } from "../reactive";

export interface DataTableProps<R> {
  table: Table<R>;
  /** What the table lists, for screen readers: "Orders" */
  label: string;
  /** Beside the Columns menu, over the table: buttons for the picked rows, a search. */
  tools?: Child;
  /** A menu to choose the columns from. */
  chooser?: boolean;
  /** The filters that are on, over the table, each with a button that takes it off. */
  chips?: boolean;
  /** "head": a field under each column's name. "none": the page has its own, <TableFilter>. */
  filters?: "head" | "none";
  /** A row over the others that is none of them: a sponsor, a notice, the sums. Not sorted, filtered or counted; a function that gives null shows none. */
  banner?: Child;
  /**
   * What is under a row once its button is pressed. It is made when the row opens and stays when the row changes; row is a signal. How rows open is expand in
   * createTable: one at a time, not all of them, some open at first. Not together with virtualRows().
   */
  detail?: (row: ReadSignal<R>) => Child;
  /** What to say when there are no rows at all. */
  empty?: Child;
  /** The first column goes along when the box is scrolled sideways (true). */
  pinFirst?: boolean;
  /** "cards": in a narrow place each row becomes a card. Without it the table scrolls sideways there. */
  narrow?: "cards";
  /** virtualRows({ rowHeight }), for thousands of rows on one page. */
  rows?: RowsPart;
  /** What else it has: [columnWidths({ keep: "orders" }), csvButton({ name: "orders" })] of components/extras.tsx. */
  extras?: readonly TableExtra[];
  /** For the layers over other frameworks: what live draws begins anew by itself when its row becomes another (<Slot who>), so another page is written into the rows there too. */
  anew?: boolean;
}

/** What import "dicranum/filters" brings. A table without filters does not carry the calendar and the lists. */
interface Fields {
  FilterChips: typeof FilterChips;
  TableFilter: typeof TableFilter;
}
let fields: Fields;
export const setFields = (f: Fields) => {
  fields = f;
};

let made = 0;

export function DataTable<R>({
  table,
  label,
  tools,
  chooser,
  chips,
  filters: where = "head",
  banner,
  detail,
  empty,
  pinFirst = true,
  narrow,
  rows,
  extras = [],
  anew,
}: DataTableProps<R>) {
  const {
      status,
      columns,
      words,
      view,
      matched,
      groups,
      options: { select, key, sizes, at, tree, groupBy },
    } = table,
    more = extras.map((x) => x(table)),
    cards = narrow === "cards",
    max = typeof select === "object" ? select.max : undefined;
  if (groupBy && rows)
    throw oops(
      "createTable({ groupBy }) does not go with rows={virtualRows()}: those are all of one height, and a group's row is none of them.",
    );
  if (detail && rows)
    throw oops(
      "<DataTable detail> does not go with rows={virtualRows()}: those are all of one height. Show the rows in pages: createTable({ size: 50 }).",
    );
  const lead = Number(!!select) + Number(!!detail),
    all = () => columns.value.length + lead,
    // rows that keep nothing of the reader's: another page is written into those that are there
    reuse = anew || !table.all.some((c) => c.live);
  const filters = where === "head" && table.all.some((c) => c.filter);
  if ((filters || chips) && !fields)
    throw oops(
      'this table has filters, and the fields for them are not in the page. Add one line where the page starts: import "dicranum/filters"; or leave them out with filters="none".',
    );
  /** The first row's place among all of the table's, after those of the header. */
  const over = () => 2 + Number(filters) + groups.value.length;
  let box!: HTMLDivElement;
  /** A row laid out as a card is no table row to a screen reader unless it says so. */
  const role = (name: string) => (cards ? { role: name } : {});

  let page = view.peek().page;
  onMount(() => {
    effect(() => {
      const to = view.value.page;
      if (to !== page) {
        page = to;
        box.scrollTop = 0;
      }
    });
  });

  // the row a link came for: once, with the first rows
  if (at)
    onMount(() => {
      let found = false;
      effect(() => {
        const i = table.rows.value.findIndex((r) => key(r) === at.key);
        if (found || !table.answer.value) return;
        found = true;
        if (i >= 0)
          queueMicrotask(() => {
            if (rows) box.scrollTop = i * rows.rowHeight - box.clientHeight / 2;
            else box.querySelector("tr[aria-current]")?.scrollIntoView({ block: "center" });
          });
      });
    });

  const Head = ({ c }: { c: Column<R> }) => (
    <th {...table.head(c)} {...role("columnheader")}>
      {c.sort === false ? c.label : <button {...table.sortButton(c)}>{c.label}</button>}
      {more.map((x) => x.head?.(c))}
    </th>
  );
  /** The first cell of a row in a tree: the button for the rows under it, and what it says. */
  const Twig = ({ r, children }: { r: ReadSignal<R>; children?: Child }) => {
    const level = computed(() => table.levelOf(r.value)),
      // another row, or it has rows under it now: another button
      has = computed(() => (table.brancher(r.value) ? key(r.value) : undefined));
    return (
      <div class="tbl-twig" style={() => `--deep:${level.value}`}>
        <span>
          {() => has.value !== undefined && <button {...untrack(() => table.brancher(r.peek()))} />}
        </span>
        {() => level.value > 0 && <span class="ui-sr">{words.level(level.value + 1)}</span>}
        <div>{children}</div>
      </div>
    );
  };
  const cell = (c: Column<R>, i: number, shows?: Child) =>
    i ? (
      <td
        {...table.cell(c)}
        {...role("cell")}
        data-label={cards ? (c.group ? nameOf(c) : c.label) : undefined}
      >
        {shows}
      </td>
    ) : (
      <th scope="row" {...table.cell(c)} {...role("rowheader")}>
        {shows}
      </th>
    );
  // empty cells, copied for each row: a copy costs the browser far less than making them one by one
  const blank = computed(() => {
    const f = document.createDocumentFragment();
    f.append(...columns.value.map((c, i) => cell(c, i) as Element));
    return f;
  });
  /** Fills a row, and again when the row or the columns change: a cell whose text is the same is left alone. */
  const fill = (tr: Element, r: ReadSignal<R>) => {
    let cells: Element[] = [];
    let had: Element[] = [];
    let shown: Child[] = [];
    fx(() => {
      const list = columns.value,
        f = blank.value.cloneNode(true);
      for (const x of had) x.remove();
      cells = [...f.childNodes] as Element[];
      had = [...cells];
      if (tree) {
        cells[0].append(...untrack(() => nodes(<Twig r={r} />)));
        cells[0] = cells[0].firstElementChild!.lastElementChild!;
      }
      list.forEach((c, i) => {
        if (c.live) cells[i].append(...untrack(() => nodes(c.live!(r))));
      });
      tr.append(f);
      shown = [];
      fx(() => {
        const row = r.value;
        list.forEach((c, i) => {
          if (c.live) return;
          const v = cellOf(c, row);
          if (typeof v !== "string") cells[i].replaceChildren(...untrack(() => nodes(v)));
          else if (v !== shown[i]) cells[i].textContent = v;
          shown[i] = v;
        });
      });
    });
  };
  const line = (r: ReadSignal<R>, place?: () => number, opens?: ReadSignal<unknown>) => (
    <tr
      {...table.row(r)}
      {...(detail ? {} : { "data-open": undefined })}
      {...role("row")}
      ref={plan.make ? undefined : (tr) => fill(tr, r)}
      aria-rowindex={place && (() => place() + over())}
    >
      {detail ? (
        <td class="tbl-more" {...role("cell")}>
          {() =>
            opens!.value !== undefined && <button {...untrack(() => table.expander(r.peek()))} />
          }
        </td>
      ) : null}
      {select ? (
        <td class="tbl-pick" {...role("cell")}>
          <input {...table.pick(r)} />
        </td>
      ) : null}
      {plan.make &&
        (() => {
          // on a server, and where its HTML is taken over: one part for all the cells of a row, unless some of them stay when it changes
          const list = columns.value,
            stay = list.some((c) => c.live),
            x = stay ? null : r.value;
          const shows = (c: Column<R>) =>
            stay ? (c.live ? c.live(r) : () => cellOf(c, r.value)) : cellOf(c, x!);
          return list.map((c, i) =>
            cell(c, i, tree && !i ? <Twig r={r}>{shows(c)}</Twig> : shows(c)),
          );
        })}
    </tr>
  );
  // the row and what is under it are two rows of the table, and one of the list
  const row = !detail
    ? line
    : (r: ReadSignal<R>) => {
        // worked out as words, so that a row that changes keeps its button and what is open. When it becomes another row, both are made anew
        const opens = computed(() => (table.expander(r.value) ? key(r.value) : undefined)),
          id = computed(() =>
            (
              table.expander(r.value)?.["aria-controls"] as (() => string | undefined) | undefined
            )?.(),
          );
        return (
          <>
            {line(r, undefined, opens)}
            {() =>
              id.value && (
                <tr class="tbl-detail" id={id.value} {...role("row")}>
                  <td colspan={all} {...role("cell")}>
                    <div>{untrack(() => detail(r))}</div>
                  </td>
                </tr>
              )
            }
          </>
        );
      };
  const Skeleton = () => (
    <>
      {Array.from({ length: Math.min(view.peek().size, 8) }, () => (
        <tr aria-hidden="true" class="tbl-wait">
          {detail ? <td class="tbl-more" /> : null}
          {select ? <td class="tbl-pick" /> : null}
          {columns.peek().map(() => (
            <td>
              <span />
            </td>
          ))}
        </tr>
      ))}
    </>
  );

  const Chooser = () => {
    const id = `tbl-cols-${++made}`;
    let button!: HTMLButtonElement, panel!: HTMLDivElement;
    onMount(() => {
      const p = popover({ button, panel, fixed: true });
      onCleanup(() => p.close());
    });
    return (
      <>
        <button
          type="button"
          aria-haspopup="true"
          aria-controls={id}
          ref={(el) => {
            button = el;
          }}
        >
          {words.columns}
        </button>
        <div
          id={id}
          class="tbl-cols"
          role="group"
          aria-label={words.columns}
          hidden
          ref={(el) => {
            panel = el;
          }}
        >
          {table.all.map((c) => {
            const on = () => columns.value.includes(c);
            return (
              <label>
                <input
                  type="checkbox"
                  checked={on}
                  disabled={() => on() && columns.value.length === 1}
                  onChange={(e) => table.showColumn(c.key, e.currentTarget.checked)}
                />
                {nameOf(c)}
              </label>
            );
          })}
        </div>
      </>
    );
  };

  const says = () => {
    if (status.value === "loading") return words.loading;
    if (status.value === "error" && !table.rows.value.length) return "";
    const p = pageOf(matched.value, view.value.page, view.value.size),
      k = table.selected.value.size;
    return words.rows(p.from + 1, p.to, matched.value) + (k ? ` · ${words.selected(k, max)}` : "");
  };
  return (
    <div class="tbl" data-status={status} data-narrow={narrow} data-pin={pinFirst}>
      {tools || chooser || more.some((x) => x.tools) ? (
        <div class="tbl-tools">
          <div>{tools}</div>
          {more.map((x) => x.tools)}
          {chooser ? <Chooser /> : null}
        </div>
      ) : null}
      {chips ? <fields.FilterChips table={table} /> : null}
      {() =>
        table.error.value && (
          <div class="tbl-error" role="alert">
            <span>
              {words.failed} {table.error.value.message}
            </span>
            <button type="button" onClick={table.retry}>
              {words.retry}
            </button>
          </div>
        )
      }
      <div
        class="tbl-box"
        data-scroll
        role="region"
        aria-label={label}
        tabindex="0"
        ref={(el) => {
          box = el;
        }}
      >
        <table
          {...role("table")}
          aria-label={label}
          aria-busy={() => status.value === "loading" || status.value === "refreshing"}
          data-virtual={!!rows}
          data-lead={lead || undefined}
          aria-rowcount={
            rows && (() => (tree ? table.rows.value.length : matched.value) + over() - 1)
          }
          style={rows && { "--tbl-row-px": `${rows.rowHeight}px` }}
        >
          {more.map((x) => x.start)}
          <thead {...role("rowgroup")}>
            {() =>
              groups.value.map((g) => (
                <tr class="tbl-groups" {...role("row")}>
                  {detail ? <td class="tbl-more" {...role("cell")} /> : null}
                  {select ? <td class="tbl-pick" {...role("cell")} /> : null}
                  {g.map((x) =>
                    x.label ? (
                      <th scope="colgroup" colspan={x.span > 1 && x.span} {...role("columnheader")}>
                        {x.label}
                      </th>
                    ) : (
                      <td colspan={x.span > 1 && x.span} {...role("cell")} />
                    ),
                  )}
                </tr>
              ))
            }
            <tr {...role("row")}>
              {detail ? (
                <th class="tbl-more" scope="col" {...role("columnheader")}>
                  <span class="ui-sr">{words.details}</span>
                </th>
              ) : null}
              {select ? (
                <th class="tbl-pick" scope="col" {...role("columnheader")}>
                  {max ? <span class="ui-sr">{words.pick}</span> : <input {...table.pickPage} />}
                </th>
              ) : null}
              {() => columns.value.map((c) => <Head c={c} />)}
            </tr>
            {filters ? (
              <tr class="tbl-filters" {...role("row")}>
                {detail ? <td class="tbl-more" {...role("cell")} /> : null}
                {select ? <td class="tbl-pick" {...role("cell")} /> : null}
                {() =>
                  columns.value.map((c) => (
                    <td {...table.cell(c)} {...role("cell")}>
                      {c.filter ? (
                        <fields.TableFilter
                          table={table}
                          column={c.key}
                          hideLabel
                          placeholder={cards ? c.label : undefined}
                        />
                      ) : null}
                    </td>
                  ))
                }
              </tr>
            ) : null}
          </thead>
          {banner ? (
            <tbody class="tbl-banner" {...role("rowgroup")}>
              {() => {
                const b = typeof banner === "function" ? banner() : banner;
                return b ? (
                  <tr {...role("row")}>
                    <td colspan={all()} {...role("cell")}>
                      {b}
                    </td>
                  </tr>
                ) : null;
              }}
            </tbody>
          ) : null}
          <tbody {...role("rowgroup")}>
            {() => (status.value === "loading" ? <Skeleton /> : null)}
            {rows ? (
              rows.draw(table, row)
            ) : groupBy ? (
              groupBy.draw(table, row, lead)
            ) : (
              <For each={table.rows} key={key} reuse={reuse}>
                {(r) => row(r)}
              </For>
            )}
          </tbody>
        </table>
        {() =>
          status.value === "empty" && (
            <div class="tbl-none">
              {table.filtered.value ? (
                <>
                  {words.none}{" "}
                  <button type="button" onClick={table.clearFilters}>
                    {words.clearFilters}
                  </button>
                </>
              ) : (
                (empty ?? words.empty)
              )}
            </div>
          )
        }
      </div>
      <div class="tbl-bar">
        <span role="status">{says}</span>
        {sizes ? (
          <label>
            {words.size}{" "}
            <select onChange={(e) => table.setSize(Number(e.currentTarget.value))}>
              {() =>
                [...new Set([...sizes, view.value.size])]
                  .sort((a, b) => a - b)
                  .map((k) => (
                    <option value={k} selected={k === view.value.size}>
                      {k}
                    </option>
                  ))
              }
            </select>
          </label>
        ) : null}
        <span class="tbl-turn" hidden={() => table.pages.value < 2}>
          <button {...table.turn("first")} aria-label={words.first}>
            «
          </button>
          <button {...table.turn("previous")}>{words.previous}</button>
          <span>{() => words.page(view.value.page, table.pages.value)}</span>
          <button {...table.turn("next")}>{words.next}</button>
          <button {...table.turn("last")} aria-label={words.last}>
            »
          </button>
        </span>
      </div>
    </div>
  );
}
