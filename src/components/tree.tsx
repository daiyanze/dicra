/**
 * Things within things: folders and files, places, the parts of a machine.
 *
 *   const at = signal("");
 *   <Tree label="Files" value={at} items={[{ id: "src", label: "src", items: [{ id: "src/a.ts", label: "a.ts" }] }, { id: "docs", label: "docs", items: () => load("docs") }]} />
 *
 * One stop of the Tab key: up and down go along it, right opens and goes in, left closes and goes out, letters find, Enter chooses. Rows with numbers in columns
 * that open are a <DataTable detail>. Looks: shapes/tree.css.
 */
/** @jsxRuntime automatic */
/** @jsxImportSource dicra */
import type { Child } from "../jsx-runtime";
import { effect, onMount, signal, untrack, type Signal } from "../reactive";
import { stepKey } from "../ui/dom";
import { TREE_WORDS, type TreeWords } from "../words";
import { Spinner } from "./notice";

export interface TreeItem {
  /** One of a kind in the whole tree. */
  id: string;
  label: string;
  icon?: Child;
  /** At the end of its row: a count, a <Badge>. */
  end?: Child;
  /** What is in it; a function is asked the first time it is opened, and may answer later. */
  items?: readonly TreeItem[] | (() => readonly TreeItem[] | Promise<readonly TreeItem[]>);
}
export function Tree({
  label,
  items,
  value,
  open = signal<readonly string[]>([]),
  onChoose,
  words: said,
}: {
  label: string;
  items: readonly TreeItem[] | (() => readonly TreeItem[]);
  /** The id of the one that is chosen; "" for none. */
  value?: Signal<string>;
  /** The ids that are open, to keep them or to open some from outside. */
  open?: Signal<readonly string[]>;
  onChoose?: (item: TreeItem) => void;
  words?: Partial<TreeWords>;
}) {
  const words = { ...TREE_WORDS, ...said };
  let box!: HTMLElement,
    typed = "",
    when = 0;
  const rows = () =>
    [...box.querySelectorAll<HTMLElement>("[role=treeitem]")].filter(
      (r) => !r.parentElement!.closest("[hidden]"),
    );
  /** The one the Tab key comes to: the last that had the focus, or else the chosen one, or the first. */
  const stop = (to?: HTMLElement) => {
    const all = rows(),
      on =
        to ??
        all.find((r) => r.tabIndex === 0) ??
        all.find((r) => r.getAttribute("aria-selected") === "true") ??
        all[0];
    for (const r of box.querySelectorAll<HTMLElement>("[role=treeitem]"))
      r.tabIndex = r === on ? 0 : -1;
  };
  const isOpen = (id: string) => open.value.includes(id);
  const flip = (id: string, to = !open.peek().includes(id)) => {
    open.value = to ? [...open.peek(), id] : open.peek().filter((x) => x !== id);
  };
  const Row = ({ item, deep }: { item: TreeItem; deep: number }) => {
    const has = item.items,
      inside = signal<readonly TreeItem[] | "busy" | "failed" | null>(
        typeof has === "function" ? null : (has ?? null),
      );
    const load = async () => {
      if (typeof has !== "function") return;
      try {
        const got = has();
        if (got instanceof Promise) inside.value = "busy";
        inside.value = await got;
      } catch {
        inside.value = "failed";
      }
    };
    if (typeof has === "function")
      onMount(() =>
        effect(() => {
          if (isOpen(item.id) && inside.peek() === null) void untrack(load);
        }),
      );
    const choose = () => {
      if (value) value.value = item.id;
      onChoose?.(item);
    };
    return (
      <li
        role="treeitem"
        tabindex="-1"
        aria-label={item.label}
        aria-expanded={has && (() => (isOpen(item.id) ? "true" : "false"))}
        aria-selected={() => (value?.value === item.id ? "true" : "false")}
        data-id={item.id}
      >
        <div
          class="tree-row"
          style={`--deep:${deep}`}
          onClick={(e) => {
            stop(e.currentTarget.parentElement!);
            e.currentTarget.parentElement!.focus({ preventScroll: true });
            // a folder that cannot be chosen opens wherever it is pressed
            if ((e.target as Element).closest(".tree-turn") || (!value && !onChoose)) {
              if (has) flip(item.id);
            } else choose();
          }}
          onDblclick={(e) => {
            if (has && (value || onChoose) && !(e.target as Element).closest(".tree-turn"))
              flip(item.id);
          }}
        >
          <span class="tree-turn" aria-hidden="true">
            {has && <i />}
          </span>
          {item.icon && (
            <span class="tree-icon" aria-hidden="true">
              {item.icon}
            </span>
          )}
          <span class="tree-text">{item.label}</span>
          {item.end && <span class="tree-end">{item.end}</span>}
        </div>
        {has && (
          <ul role="group" hidden={() => !isOpen(item.id)}>
            {() => {
              // drawn when it is first seen, and then kept
              const l = inside.value;
              if (l === "busy")
                return (
                  <li role="none" class="tree-note">
                    <Spinner size="small" label={words.loading} />
                  </li>
                );
              if (l === "failed")
                return (
                  <li role="none" class="tree-note">
                    {words.failed}{" "}
                    <button type="button" onClick={load}>
                      {words.again}
                    </button>
                  </li>
                );
              if (!l || !seen(item.id)) return null;
              return l.length ? (
                l.map((x) => <Row item={x} deep={deep + 1} />)
              ) : (
                <li role="none" class="tree-note">
                  {words.empty}
                </li>
              );
            }}
          </ul>
        )}
      </li>
    );
  };
  const once = new Map<string, Signal<boolean>>();
  const seen = (id: string) => {
    let s = once.get(id);
    if (!s) once.set(id, (s = signal(untrack(() => isOpen(id)))));
    return s.value;
  };
  onMount(() =>
    effect(() => {
      for (const id of open.value) {
        const s = once.get(id);
        if (s) s.value = true;
        else once.set(id, signal(true));
      }
      queueMicrotask(() => {
        // the one with the focus is in what was closed: its folder takes it
        const at = document.activeElement as HTMLElement | null,
          shut = at && box.contains(at) && at.closest("[role=group][hidden]");
        if (shut) {
          let up = shut.parentElement!;
          for (let x: Element | null = up; (x = x.parentElement!.closest("[role=group][hidden]")); )
            up = x.parentElement!;
          stop(up);
          up.focus();
        } else stop();
      });
    }),
  );
  return (
    <ul
      class="tree"
      role="tree"
      aria-label={label}
      ref={(el) => {
        box = el;
      }}
      onKeyDown={(e) => {
        const at = e.target as HTMLElement;
        if (at.getAttribute("role") !== "treeitem" || e.ctrlKey || e.metaKey || e.altKey) return;
        const all = rows(),
          i = all.indexOf(at),
          id = at.dataset.id!,
          folder = at.hasAttribute("aria-expanded"),
          shown = at.getAttribute("aria-expanded") === "true";
        const go = (to: HTMLElement | null | undefined) => {
          if (!to) return;
          stop(to);
          to.focus();
        };
        if (e.key === "ArrowRight") {
          if (folder && !shown) flip(id, true);
          else if (folder) go(at.querySelector<HTMLElement>("[role=treeitem]"));
        } else if (e.key === "ArrowLeft") {
          if (shown) flip(id, false);
          else go(at.parentElement!.closest<HTMLElement>("[role=treeitem]"));
        } else if (e.key === "Enter" || e.key === " ")
          at.querySelector<HTMLElement>(".tree-row")!.click();
        else if (e.key.length === 1) {
          typed = e.timeStamp - when > 700 ? e.key : typed + e.key;
          when = e.timeStamp;
          const from = typed.length > 1 ? i : i + 1;
          go(
            [...all.slice(from), ...all.slice(0, from)].find((r) =>
              r.getAttribute("aria-label")!.toLowerCase().startsWith(typed.toLowerCase()),
            ),
          );
        } else {
          const to = stepKey(e.key, i, all.length);
          if (to === null) return;
          // it does not go round
          if (Math.abs(to - i) === 1 || e.key === "Home" || e.key === "End") go(all[to]);
        }
        e.preventDefault();
        e.stopPropagation();
      }}
    >
      {() => (typeof items === "function" ? items() : items).map((x) => <Row item={x} deep={0} />)}
    </ul>
  );
}
