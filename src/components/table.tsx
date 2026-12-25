/**
 * <DataTable>: createTable() drawn, with shapes/table.css. Sort buttons, a filter under each column that has one, picking, the
 * states (loading, refreshing, empty, error) and the bar with the pages are in it.
 *
 *   const table = createTable({ columns, key: (r) => r.id, source: localSource(rows, columns), url: true });
 *   <DataTable table={table} label="Orders" />
 *
 * The header and the first column stay in view while the box scrolls (--tbl-max-h sets its height).
 */
import { cellOf, type Column, type Table } from "../headless/table";
import { popover } from "../ui/popover";
import type { RowsPart } from "../headless/virtual";
import { For } from "../list";
import type { Child } from "../jsx-runtime";
import { pageOf } from "../data/view";
import { effect, onCleanup, onMount, type ReadSignal } from "../reactive";

export interface DataTableProps<R> {
  table: Table<R>;
  /** What the table lists, for screen readers: "Orders" */
  label: string;
  /** Beside the Columns menu, over the table: buttons for the picked rows, a search. */
  tools?: Child;
  /** A menu to choose the columns from. */
  chooser?: boolean;
  /** What to say when there are no rows at all. */
  empty?: Child;
  /** The first column goes along when the box is scrolled sideways (true). */
  pinFirst?: boolean;
  /** "cards": in a narrow place each row becomes a card. Without it the table scrolls sideways there. */
  narrow?: "cards";
  /** virtualRows({ rowHeight }), for thousands of rows on one page. */
  rows?: RowsPart;
}

let made = 0;

export function DataTable<R>({ table, label, tools, chooser, empty, pinFirst = true, narrow, rows }: DataTableProps<R>) {
  const { status, columns, words, view, matched, options: { select, key, sizes } } = table, cards = narrow === "cards";
  const filters = table.all.some((c) => c.filter);
  let box!: HTMLDivElement;
  /** A row laid out as a card is no table row to a screen reader unless it says so. */
  const role = (name: string) => (cards ? { role: name } : {});

  let page = view.peek().page;
  onMount(() => { effect(() => { const to = view.value.page; if (to !== page) { page = to; box.scrollTop = 0; } }); });

  const Head = ({ c }: { c: Column<R> }) => <th {...table.head(c)} {...role("columnheader")}>{c.sort === false ? c.label : <button {...table.sortButton(c)}>{c.label}</button>}</th>;
  const Field = ({ c }: { c: Column<R> }) => {
    if (c.filter === "text") return <input {...table.field(c, "text")} placeholder={cards ? c.label : undefined} />;
    if (c.filter === "choice") return (
      <select {...table.choiceField(c)}>{() => {
        const now = view.value.filter[c.key]?.in?.[0] ?? "", list = table.choices(c.key), name = c.choice ?? ((v: string) => v);
        // the one in the address is there before the list is
        return [<option value="">{cards ? `${c.label}: ${words.all}` : words.all}</option>, ...(now && !list.some(([v]) => v === now) ? [[now, 0] as const, ...list] : list).map(([v, k]) => <option value={v} selected={v === now}>{name(v)}{k ? ` (${k.toLocaleString("en-US")})` : ""}</option>)];
      }}</select>
    );
    const [a, b] = c.filter === "number" ? (["min", "max"] as const) : (["from", "to"] as const);
    return <span class="tbl-range"><input {...table.field(c, a)} /><input {...table.field(c, b)} /></span>;
  };
  const row = (r: ReadSignal<R>, place?: () => number) => (
    <tr {...table.row(r.value)} {...role("row")} aria-rowindex={place && (() => place() + 2 + Number(filters))}>
      {select ? <td class="tbl-pick" {...role("cell")}><input {...table.pick(r.value)} /></td> : null}
      {() => { const x = r.value; return columns.value.map((c, i) => i
        ? <td {...table.cell(c)} {...role("cell")} data-label={cards ? c.label : undefined}>{cellOf(c, x)}</td>
        : <th scope="row" {...table.cell(c)} {...role("rowheader")}>{cellOf(c, x)}</th>); }}
    </tr>
  );
  const Skeleton = () => <>{Array.from({ length: Math.min(view.peek().size, 8) }, () => <tr aria-hidden="true" class="tbl-wait">{select ? <td class="tbl-pick" /> : null}{columns.peek().map(() => <td><span /></td>)}</tr>)}</>;

  const Chooser = () => {
    const id = `tbl-cols-${++made}`;
    let button!: HTMLButtonElement, panel!: HTMLDivElement;
    onMount(() => { const p = popover({ button, panel, fixed: true }); onCleanup(() => p.close()); });
    return <>
      <button type="button" aria-haspopup="true" aria-controls={id} ref={(el) => { button = el; }}>{words.columns}</button>
      <div id={id} class="tbl-cols" role="group" aria-label={words.columns} hidden ref={(el) => { panel = el; }}>
        {table.all.map((c) => { const on = () => columns.value.includes(c); return <label><input type="checkbox" checked={on} disabled={() => on() && columns.value.length === 1} onChange={(e) => table.showColumn(c.key, e.currentTarget.checked)} />{c.label || c.key}</label>; })}
      </div>
    </>;
  };

  const says = () => {
    if (status.value === "loading") return words.loading;
    if (status.value === "error" && !table.rows.value.length) return "";
    const p = pageOf(matched.value, view.value.page, view.value.size), k = table.selected.value.size;
    return words.rows(p.from + 1, p.to, matched.value) + (k ? ` · ${words.selected(k)}` : "");
  };
  return (
    <div class="tbl" data-status={status} data-narrow={narrow} data-pin={pinFirst}>
      {tools || chooser ? <div class="tbl-tools"><div>{tools}</div>{chooser ? <Chooser /> : null}</div> : null}
      {() => table.error.value && <div class="tbl-error" role="alert"><span>{words.failed} {table.error.value.message}</span><button type="button" onClick={table.retry}>{words.retry}</button></div>}
      <div class="tbl-box" data-scroll role="region" aria-label={label} tabindex="0" ref={(el) => { box = el; }}>
        <table {...role("table")} aria-label={label} aria-busy={() => status.value === "loading" || status.value === "refreshing"} data-virtual={!!rows} data-select={!!select}
          aria-rowcount={rows && (() => matched.value + 1 + Number(filters))} style={rows && { "--tbl-row-px": `${rows.rowHeight}px` }}>
          <thead {...role("rowgroup")}>
            <tr {...role("row")}>{select ? <th class="tbl-pick" scope="col" {...role("columnheader")}><input {...table.pickPage} /></th> : null}{() => columns.value.map((c) => <Head c={c} />)}</tr>
            {filters ? <tr class="tbl-filters" {...role("row")}>{select ? <td class="tbl-pick" {...role("cell")} /> : null}{() => columns.value.map((c) => <td {...table.cell(c)} {...role("cell")}>{c.filter ? <Field c={c} /> : null}</td>)}</tr> : null}
          </thead>
          <tbody {...role("rowgroup")}>
            {() => (status.value === "loading" ? <Skeleton /> : null)}
            {rows ? rows.draw(table, row) : <For each={table.rows} key={key}>{(r) => row(r)}</For>}
          </tbody>
        </table>
        {() => status.value === "empty" && <div class="tbl-none">{table.filtered.value ? <>{words.none} <button type="button" onClick={table.clearFilters}>{words.clear}</button></> : empty ?? words.empty}</div>}
      </div>
      <div class="tbl-bar">
        <span role="status">{says}</span>
        {sizes ? <label>{words.size} <select onChange={(e) => table.setSize(Number(e.currentTarget.value))}>{() => [...new Set([...sizes, view.value.size])].sort((a, b) => a - b).map((k) => <option value={k} selected={k === view.value.size}>{k}</option>)}</select></label> : null}
        <span class="tbl-turn" hidden={() => table.pages.value < 2}>
          <button {...table.turn("first")} aria-label={words.first}>«</button>
          <button {...table.turn("previous")}>{words.previous}</button>
          <span>{() => words.page(view.value.page, table.pages.value)}</span>
          <button {...table.turn("next")}>{words.next}</button>
          <button {...table.turn("last")} aria-label={words.last}>»</button>
        </span>
      </div>
    </div>
  );
}
