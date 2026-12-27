/**
 * Things put in another order, and two parts of a page with a line between them that moves.
 *
 *   <SortList label="Steps" items={steps} id={(s) => s.id} name={(s) => s.title}>{(s) => () => s.value.title}</SortList>       steps = signal([...])
 *   <Split label="List and letter" at={share} start={<Letters />} end={<Letter />} />                                      share = signal(35): per cent
 *
 * Both are moved with the pointer, a finger, and the arrow keys. Rows of a table are sorted by their columns: createTable. Looks: shapes/sort.css.
 */
/** @jsxRuntime automatic */
/** @jsxImportSource dicra */
import type { Child } from "../jsx-runtime";
import { For } from "../list";
import { onCleanup, signal, type ReadSignal, type Signal } from "../reactive";
import { stepKey } from "../ui/dom";
import { TREE_WORDS, type TreeWords } from "../words";

export function SortList<T>({
  label,
  items,
  id,
  name,
  onMove,
  words: said,
  children,
}: {
  label: string;
  /** Set anew when one is moved. */
  items: Signal<readonly T[]> | Signal<T[]>;
  /** What makes a thing the same one in another place. */
  id: (item: T) => string | number;
  /** What it is called, for a screen reader. */
  name: (item: T) => string;
  /** After a move, to send the new order. */
  onMove?: (from: number, to: number) => void;
  words?: Partial<TreeWords>;
  children: (item: ReadSignal<T>) => Child;
}) {
  const words = { ...TREE_WORDS, ...said },
    list = items as Signal<readonly T[]>,
    told = signal("");
  let box!: HTMLElement, drop: ((keep: boolean) => void) | undefined;
  const move = (from: number, to: number) => {
    if (from === to) return;
    const next = [...list.peek()],
      [x] = next.splice(from, 1);
    next.splice(to, 0, x);
    list.value = next;
    told.value = words.moved(name(x), to + 1, next.length);
    onMove?.(from, to);
  };
  const lift = (e: PointerEvent & { currentTarget: HTMLElement }, from: number) => {
    if (e.button || drop) return;
    e.preventDefault();
    const rows = [...box.children] as HTMLElement[],
      row = rows[from],
      at = rows.map((r) => {
        const b = r.getBoundingClientRect();
        return { top: b.top, mid: b.top + b.height / 2, h: b.height };
      }),
      top = box.getBoundingClientRect().top,
      gap = rows.length > 1 ? at[1].top - at[0].top - at[0].h : 0,
      grip = e.currentTarget,
      pointer = e.pointerId;
    let up = box.parentElement,
      y = e.clientY,
      to = from,
      frame = 0;
    const start = y;
    while (up && !/auto|scroll/.test(getComputedStyle(up).overflowY)) up = up.parentElement;
    const scroller = up ?? document.scrollingElement!;
    const place = () => {
      // the list may have been scrolled under the pointer
      const by = y - start + top - box.getBoundingClientRect().top,
        mid = at[from].mid + by;
      to = from;
      at.forEach((r, i) => {
        if (i < from && mid < r.mid) to = Math.min(to, i);
        if (i > from && mid > r.mid) to = i;
      });
      rows.forEach((r, i) => {
        const aside =
          i === from
            ? by
            : i > from && i <= to
              ? -(at[from].h + gap)
              : i < from && i >= to
                ? at[from].h + gap
                : 0;
        r.style.translate = aside ? `0 ${aside}px` : "";
      });
    };
    /** Near the edge of what scrolls it goes on. */
    const edge = () => {
      const b = up?.getBoundingClientRect() ?? { top: 0, bottom: innerHeight },
        by = y < b.top + 40 ? -8 : y > b.bottom - 40 ? 8 : 0;
      if (by) {
        const was = scroller.scrollTop;
        scroller.scrollTop += by;
        if (scroller.scrollTop !== was) place();
      }
      frame = requestAnimationFrame(edge);
    };
    const go = (x: PointerEvent) => {
      if (x.pointerId !== pointer) return;
      y = x.clientY;
      place();
    };
    const end = (x: PointerEvent) => {
      if (x.pointerId === pointer) drop?.(x.type === "pointerup");
    };
    const key = (x: KeyboardEvent) => {
      if (x.key !== "Escape") return;
      x.preventDefault();
      x.stopPropagation();
      drop?.(false);
    };
    row.toggleAttribute("data-lifted", true);
    box.toggleAttribute("data-moving", true);
    grip.setPointerCapture?.(pointer);
    document.addEventListener("pointermove", go);
    document.addEventListener("pointerup", end);
    document.addEventListener("pointercancel", end);
    document.addEventListener("keydown", key, true);
    frame = requestAnimationFrame(edge);
    drop = (keep) => {
      drop = undefined;
      cancelAnimationFrame(frame);
      document.removeEventListener("pointermove", go);
      document.removeEventListener("pointerup", end);
      document.removeEventListener("pointercancel", end);
      document.removeEventListener("keydown", key, true);
      row.removeAttribute("data-lifted");
      box.removeAttribute("data-moving");
      for (const r of rows) r.style.translate = "";
      if (keep) move(from, to);
    };
  };
  onCleanup(() => drop?.(false));
  return (
    <>
      <ol
        class="sort"
        aria-label={label}
        ref={(el) => {
          box = el;
        }}
      >
        <For each={list} key={id}>
          {(item, i) => (
            <li>
              <button
                type="button"
                class="sort-grip"
                aria-label={() => words.move(name(item.value), i.value + 1, list.value.length)}
                onPointerDown={(e) => lift(e, i.peek())}
                onKeyDown={(e) => {
                  const to = stepKey(e.key, i.peek(), list.peek().length);
                  if (to === null) return;
                  e.preventDefault();
                  const at = i.peek();
                  if (Math.abs(to - at) > 1 && e.key.startsWith("Arrow")) return;
                  const grip = e.currentTarget;
                  move(at, to);
                  grip.focus();
                }}
              >
                <i aria-hidden="true" />
              </button>
              <div>{children(item)}</div>
            </li>
          )}
        </For>
      </ol>
      <span class="ui-sr" role="status">
        {told}
      </span>
    </>
  );
}

/** Two parts side by side, or down: one over the other. In a narrow place they stand under one another, and the line is gone. */
export function Split({
  label,
  start,
  end,
  at = signal(50),
  min = 15,
  max = 85,
  down,
}: {
  /** What the line parts, for a screen reader. */
  label: string;
  start: Child;
  end: Child;
  /** How much the first one has, in per cent. Keep it in localStorage or the address, and it is there again next time. */
  at?: Signal<number>;
  min?: number;
  max?: number;
  down?: boolean;
}) {
  const first = at.peek();
  let box!: HTMLElement,
    id = -1;
  const set = (n: number) => {
    at.value = Math.round(Math.max(min, Math.min(max, n)) * 10) / 10;
  };
  return (
    <div
      class="split"
      data-down={down}
      style={() => `--split:${at.value}%`}
      ref={(el) => {
        box = el;
      }}
    >
      <div>{start}</div>
      <div
        class="split-line"
        role="separator"
        tabindex="0"
        aria-label={label}
        aria-orientation={down ? "horizontal" : "vertical"}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={() => Math.round(at.value)}
        onPointerDown={(e) => {
          if (e.button) return;
          id = e.pointerId;
          e.currentTarget.setPointerCapture?.(id);
          e.preventDefault();
          e.currentTarget.focus({ preventScroll: true });
        }}
        onPointerMove={(e) => {
          if (e.pointerId !== id) return;
          const r = box.getBoundingClientRect();
          set(
            down ? ((e.clientY - r.top) / r.height) * 100 : ((e.clientX - r.left) / r.width) * 100,
          );
        }}
        onPointerUp={() => {
          id = -1;
        }}
        onPointerCancel={() => {
          id = -1;
        }}
        // twice pressed: as it was at first
        onDblclick={() => set(first)}
        onKeyDown={(e) => {
          const by = { ArrowLeft: -2, ArrowUp: -2, ArrowRight: 2, ArrowDown: 2 }[e.key];
          if (by) set(at.peek() + by);
          else if (e.key === "Home") set(min);
          else if (e.key === "End") set(max);
          else return;
          e.preventDefault();
        }}
      />
      <div>{end}</div>
    </div>
  );
}
