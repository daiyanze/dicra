/**
 * Only the rows on screen, for a table with tens of thousands of them on one page:
 *
 *   const table = createTable({ ..., source: localSource(rows, columns), size: Infinity });
 *   <DataTable table={table} label="Orders" rows={virtualRows({ rowHeight: 36 })} />
 *
 * Every row is exactly rowHeight px high and its cells stay on one line. The browser's own search on the page finds only what is
 * drawn: give the table a text filter. Pages are the better choice where rows are read one by one.
 */
/** @jsxRuntime automatic */
/** @jsxImportSource dicranum */
import type { Child } from "../jsx-runtime";
import { For } from "../list";
import { computed, onCleanup, onMount, signal, type ReadSignal } from "../reactive";
import type { Table } from "./table";

/** Draws the rows of a table inside its <tbody>. row makes one; place is where it stands among all, from 0. */
export type RowsPart = {
  rowHeight: number;
  draw: <R>(table: Table<R>, row: (r: ReadSignal<R>, place?: () => number) => Child) => Child;
};

export function virtualRows({
  rowHeight,
  over = 8,
}: {
  rowHeight: number;
  /** rows drawn beyond each edge */ over?: number;
}): RowsPart {
  return {
    rowHeight,
    draw(table, row) {
      const first = signal(0),
        count = signal(40);
      const from = computed(() =>
        Math.max(0, Math.min(first.value, table.rows.value.length - count.value)),
      );
      const part = computed(() => table.rows.value.slice(from.value, from.value + count.value));
      const below = () =>
        Math.max(0, table.rows.value.length - from.value - count.value) * rowHeight;
      let top!: HTMLElement;
      onMount(() => {
        const box = top.closest<HTMLElement>("[data-scroll]") ?? document.documentElement,
          target = box === document.documentElement ? document : box;
        const look = () => {
          const above =
            box === document.documentElement ? -top.getBoundingClientRect().top : box.scrollTop;
          count.value = Math.ceil(box.clientHeight / rowHeight) + 2 * over;
          // in steps of a few rows: most scroll events then change nothing
          const to = Math.max(0, Math.floor(above / rowHeight / 4) * 4 - over);
          // a row about to go must not take the keyboard with it
          const held =
            to !== first.peek() && document.activeElement?.closest("tbody") === top.parentElement
              ? document.activeElement
              : null;
          first.value = to;
          if (held && !held.isConnected) box.focus({ preventScroll: true });
        };
        target.addEventListener("scroll", look, { passive: true });
        const sized = new ResizeObserver(look);
        sized.observe(box);
        onCleanup(() => {
          target.removeEventListener("scroll", look);
          sized.disconnect();
        });
      });
      const Gap = ({ h, at }: { h: () => number; at?: true }) => (
        <tr
          aria-hidden="true"
          data-gap
          hidden={() => !h()}
          ref={(el) => {
            if (at) top = el;
          }}
        >
          <td
            colspan={() => table.columns.value.length + Number(!!table.options.select)}
            style={() => ({ height: `${h()}px` })}
          />
        </tr>
      );
      return (
        <>
          <Gap at h={() => from.value * rowHeight} />
          <For each={part} key={table.options.key}>
            {(r, i) => row(r, () => from.value + i.value)}
          </For>
          <Gap h={below} />
        </>
      );
    },
  };
}
