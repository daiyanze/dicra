/**
 * Fields for one or several of things that lie within things: a department, a place, a category.
 *
 *   <TreeSelect label="Department" value={at} items={[{ id: "sales", label: "Sales", items: [{ id: "north", label: "North" }] }]} />      at = signal("")
 *   <TreeSelect many label="Departments" value={several} items={departments} />                                                 several = signal<readonly string[]>([])
 *   <Cascader label="Place" value={way} items={[{ value: "it", label: "Italy", items: [{ value: "rome", label: "Rome" }] }]} />       way = signal<readonly string[]>([])
 *
 * <TreeSelect> shows all of it as a <Tree>, with a search. <Cascader> shows a list for each level side by side, for a choice that goes step by step and
 * always as deep: country, city, district. A list with no levels is <MultiSelect> or <Field options>. Looks: shapes/branch.css over field.css, combo.css and tree.css.
 */
/** @jsxRuntime automatic */
/** @jsxImportSource dicranum */
import type { Child } from "../jsx-runtime";
import { For } from "../list";
import {
  computed,
  effect,
  onCleanup,
  onMount,
  signal,
  untrack,
  type ReadSignal,
  type Signal,
} from "../reactive";
import { stepKey } from "../ui/dom";
import { popover, type Popover } from "../ui/popover";
import { BRANCH_WORDS, type BranchWords } from "../words";
import { Spinner } from "./notice";
import { Tree, type TreeItem } from "./tree";

let made = 0;
interface FieldProps {
  label: string;
  /** The label is only for screen readers. */
  hideLabel?: boolean;
  /** Its name in the values of a <Form>. */
  name?: string;
  hint?: Child;
  placeholder?: string;
  disabled?: boolean;
  /** One of a kind on the page. Give it when the page is drawn on a server first. */
  id?: string;
  words?: Partial<BranchWords>;
}

/** The label, the button that says what is chosen, the panel under it, and what a form is sent. */
function Box({
  p,
  words,
  open,
  text,
  sent,
  fill,
  clear,
  kind,
  begin,
  panel: hand,
  children,
}: {
  p: FieldProps;
  words: BranchWords;
  open: Signal<boolean>;
  text: () => string;
  /** The values of the hidden fields; [""] for a single one that is empty. */
  sent: () => readonly string[];
  fill: (value: string) => void;
  clear: () => void;
  kind: string;
  /** Where the focus goes when it opens. */
  begin: (panel: HTMLElement) => HTMLElement | null | undefined;
  panel: (p: Popover) => void;
  children: () => Child;
}) {
  const id = p.id ?? `branch-${++made}`;
  let button!: HTMLButtonElement, panel!: HTMLElement, box: Popover | undefined, root!: HTMLElement;
  // drawn when it opens for the first time, and then kept
  let seen = false;
  const drawn = computed(() => (seen ||= open.value));
  onMount(() => {
    box = popover({
      button,
      panel,
      fixed: true,
      onOpen() {
        open.value = true;
        box!.place();
        begin(panel)?.focus({ preventScroll: true });
      },
      onClose() {
        open.value = false;
      },
    });
    hand(box);
    onCleanup(() => box!.close());
    // a form hears of it as of any field
    let last = JSON.stringify(sent());
    effect(() => {
      const next = JSON.stringify(sent());
      if (next !== last) {
        last = next;
        queueMicrotask(() => root.dispatchEvent(new Event("input", { bubbles: true })));
      }
    });
    const first = sent()[0] ?? "",
      form = button.form,
      reset = () => fill(first);
    form?.addEventListener("reset", reset);
    onCleanup(() => form?.removeEventListener("reset", reset));
  });
  return (
    <div
      class="fld"
      ref={(el) => {
        root = el;
      }}
    >
      <label id={`${id}-label`} for={id} class={{ "ui-sr": p.hideLabel }}>
        {p.label}
      </label>
      <button
        type="button"
        id={id}
        class="fld-btn"
        aria-haspopup="dialog"
        aria-expanded="false"
        aria-controls={`${id}-panel`}
        aria-labelledby={`${id}-label ${id}`}
        aria-describedby={p.hint ? `${id}-hint` : undefined}
        data-state={() => (open.value ? "open" : "closed")}
        data-empty={() => !text()}
        disabled={p.disabled}
        ref={(el) => {
          button = el;
        }}
        onKeyDown={(e) => {
          if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
          e.preventDefault();
          box!.open();
        }}
      >
        <span>{() => text() || (p.placeholder ?? words.choose)}</span>
      </button>
      {p.name &&
        (() =>
          sent().map((v) => (
            <input
              type="hidden"
              name={p.name}
              value={v}
              ref={(el) => {
                el.addEventListener("filled", () => fill(el.value));
              }}
            />
          )))}
      <div
        id={`${id}-panel`}
        class="cmb branch"
        data-kind={kind}
        role="dialog"
        aria-labelledby={`${id}-label`}
        hidden
        ref={(el) => {
          panel = el;
        }}
        onFocusOut={(e) => {
          const to = e.relatedTarget as Node | null;
          if (to && !panel.contains(to) && to !== button) box!.close();
        }}
      >
        {() => drawn.value && untrack(children)}
        <button
          type="button"
          class="cmb-clear"
          hidden={() => !text()}
          onClick={() => {
            clear();
            if (open.peek()) begin(panel)?.focus();
          }}
        >
          {words.clear}
        </button>
      </div>
      {p.name && <small class="ui-error" data-error-for={p.name} />}
      {p.hint && (
        <span class="form-hint" id={`${id}-hint`}>
          {p.hint}
        </span>
      )}
    </div>
  );
}

// ---------------------------------------------------------------- a tree in a field

interface TreeSelectBase extends FieldProps {
  items: readonly TreeItem[] | (() => readonly TreeItem[]);
  /** Only things with nothing in them can be chosen: a folder opens wherever it is pressed. */
  leaves?: boolean;
  /** false: no field to search in, for a short tree. */
  search?: boolean;
  /** The ids that are open at first. */
  open?: readonly string[];
  /** The name of one that is chosen and lies in a part that has not been read yet. */
  nameOf?: (id: string) => string;
}
export type TreeSelectProps = TreeSelectBase &
  (
    | {
        many?: false;
        /** The id of the one that is chosen, "" for none. */
        value?: Signal<string>;
      }
    | {
        /** Several, with a box before each. Checking a folder checks all in it. */
        many: true;
        /** The ids of those that are checked: of the things with nothing in them, not of the folders. */
        value?: Signal<readonly string[]>;
      }
  );
export function TreeSelect(p: TreeSelectProps) {
  const words = { ...BRANCH_WORDS, ...p.words },
    one = p.many ? undefined : (p.value ?? signal("")),
    many = p.many ? (p.value ?? signal<readonly string[]>([])) : undefined,
    shown = signal(false),
    open = signal<readonly string[]>(p.open ?? []),
    typed = signal(""),
    // what was asked for when a folder opened: the search and the names know it too
    read = signal<ReadonlyMap<string, readonly TreeItem[]>>(new Map());
  let box: Popover;
  const known = (item: TreeItem): readonly TreeItem[] =>
    read.value.get(item.id) ?? (typeof item.items === "function" ? [] : (item.items ?? []));
  const all = () => (typeof p.items === "function" ? p.items() : p.items);
  /** The tree as <Tree> gets it: what is read is kept in read. */
  const kept = (list: readonly TreeItem[]): TreeItem[] =>
    list.map((item) => {
      const { items } = item,
        had = read.peek().get(item.id);
      if (!items) return item;
      if (typeof items !== "function") return { ...item, items: kept(items) };
      if (had) return { ...item, items: kept(had) };
      return {
        ...item,
        items: async () => {
          const got = await items();
          read.value = new Map([...read.peek(), [item.id, got]]);
          return kept(got);
        },
      };
    });
  const text = () => {
    const want = new Set(one ? [one.value].filter(Boolean) : many!.value),
      names: string[] = [];
    /** Whether all in it is chosen; the names of the highest that are go in. */
    const walk = (list: readonly TreeItem[], to: string[]): boolean => {
      let whole = list.length > 0;
      for (const item of list) {
        const inner = known(item);
        if (item.disabled && !inner.length && !want.has(item.id)) continue;
        if (want.delete(item.id)) {
          to.push(item.label);
          continue;
        }
        const some: string[] = [];
        if (many && inner.length && walk(inner, some)) to.push(item.label);
        else {
          if (!many && inner.length) walk(inner, some);
          to.push(...some);
          whole = false;
        }
      }
      return whole;
    };
    walk(all(), names);
    for (const id of want) names.push(p.nameOf?.(id) ?? id);
    return names.length > 1 ? `${names[0]} +${names.length - 1}` : (names[0] ?? "");
  };
  const word = computed(() => typed.value.trim().toLowerCase());
  const found = computed(() => {
    const ids: string[] = [];
    const keep = (list: readonly TreeItem[]): TreeItem[] =>
      list.flatMap((item) => {
        if (item.label.toLowerCase().includes(word.value)) return kept([item]);
        const some = keep(known(item));
        if (!some.length) return [];
        ids.push(item.id);
        return [{ ...item, items: some }];
      });
    const items = word.value ? keep(all()) : [];
    return { items, ids };
  });
  const props = {
    label: p.label,
    value: one,
    checks: many,
    leaves: p.leaves,
    words: { loading: words.loading, failed: words.failed, again: words.again },
    onChoose: one && (() => box.close(true)),
  };
  return (
    <Box
      p={p}
      words={words}
      kind="tree"
      open={shown}
      text={text}
      sent={() => (one ? [one.value] : many!.value)}
      fill={(v) => {
        if (one) one.value = v;
      }}
      clear={() => {
        if (one) {
          one.value = "";
          box.close(true);
        } else many!.value = [];
      }}
      begin={(panel) => {
        typed.value = "";
        return panel.querySelector<HTMLElement>("input,[role=treeitem][tabindex='0']");
      }}
      panel={(b) => {
        box = b;
      }}
    >
      {() => (
        <>
          {p.search !== false && (
            <input
              type="text"
              autocomplete="off"
              spellcheck="false"
              value={typed}
              placeholder={words.search}
              aria-label={`${p.label}, ${words.search}`}
              onInput={(e) => {
                // it searches the panel, and is no field of the form round it
                e.stopPropagation();
                typed.value = e.currentTarget.value;
              }}
              onKeyDown={(e) => {
                if (e.isComposing || (e.key !== "ArrowDown" && e.key !== "Enter")) return;
                e.preventDefault();
                e.currentTarget
                  .parentElement!.querySelector<HTMLElement>("[role=treeitem][tabindex='0']")
                  ?.focus();
              }}
            />
          )}
          <div class="branch-tree">
            {() => {
              if (!word.value) return <Tree {...props} open={open} items={() => kept(all())} />;
              const { items, ids } = found.value;
              return items.length ? (
                <Tree {...props} open={signal<readonly string[]>(ids)} items={items} />
              ) : (
                <p class="cmb-says" role="status">
                  {words.noMatch}
                </p>
              );
            }}
          </div>
        </>
      )}
    </Box>
  );
}

// ---------------------------------------------------------------- a list for each level

export interface CascadeItem {
  /** One of a kind in its list. */
  value: string;
  label: string;
  disabled?: boolean;
  /** What comes after it; a function is asked the first time it is opened, and may answer later. */
  items?: readonly CascadeItem[] | (() => readonly CascadeItem[] | Promise<readonly CascadeItem[]>);
}
export interface CascaderProps extends FieldProps {
  items: readonly CascadeItem[];
  /** The values from the first level to the last, [] for none. In a form it is the last one alone. */
  value?: Signal<readonly string[]>;
  /** It may end at any level, not only at the last. */
  any?: boolean;
  /** What the field says for a choice that lies in a part that has not been read yet. */
  nameOf?: (way: readonly string[]) => string;
}
type Inside = readonly CascadeItem[] | "busy" | "failed" | null;
interface Level {
  id: string;
  /** The values that lead to it. */
  way: readonly string[];
  list: ReadSignal<Inside>;
}
export function Cascader({
  items,
  value = signal<readonly string[]>([]),
  any,
  nameOf,
  ...p
}: CascaderProps) {
  const words = { ...BRANCH_WORDS, ...p.words },
    shown = signal(false),
    /** What is open, from the first list on. */ way = signal<readonly string[]>([]),
    insides = new Map<CascadeItem, Signal<Inside>>(),
    levels = new Map<string, Level>(),
    first = signal<Inside>(items),
    /** The one the Tab key comes to. */ stop = signal("");
  let box: Popover, root: HTMLElement;
  const insideOf = (item: CascadeItem) => {
    let s = insides.get(item);
    if (!s)
      insides.set(
        item,
        (s = signal<Inside>(typeof item.items === "function" ? null : (item.items ?? null))),
      );
    return s;
  };
  const idOf = (w: readonly string[]) => JSON.stringify(w);
  /** The things on a way, as far as they are known. */
  const along = (w: readonly string[]) => {
    const out: CascadeItem[] = [];
    let list: Inside = first.value;
    for (const v of w) {
      const item: CascadeItem | undefined = Array.isArray(list)
        ? (list as readonly CascadeItem[]).find((x) => x.value === v)
        : undefined;
      if (!item) break;
      out.push(item);
      list = insideOf(item).value;
    }
    return out;
  };
  const load = async (item: CascadeItem) => {
    const s = insideOf(item);
    if (typeof item.items !== "function" || s.peek() === "busy") return;
    try {
      const got = item.items();
      if (got instanceof Promise) s.value = "busy";
      s.value = await got;
    } catch {
      s.value = "failed";
    }
  };
  const columns = computed(() => {
    const now = along(way.value).filter((x) => x.items);
    return [first as ReadSignal<Inside>, ...now.map(insideOf)].map((list, i) => {
      const w = way.value.slice(0, i),
        id = idOf(w);
      let l = levels.get(id);
      if (!l) levels.set(id, (l = { id, way: w, list }));
      return l;
    });
  });
  effect(() => {
    if (!shown.value) return;
    for (const item of along(way.value))
      if (typeof item.items === "function" && insideOf(item).value === null)
        untrack(() => load(item));
  });
  // a new list may stand outside
  onMount(() =>
    effect(() => {
      void columns.value.length;
      if (shown.value)
        queueMicrotask(() => {
          if (!root) return;
          box.place();
          root.scrollLeft = root.scrollWidth;
        });
    }),
  );
  const text = () => {
    const v = value.value,
      now = along(v);
    if (!v.length) return "";
    return now.length === v.length
      ? now.map((x) => x.label).join(words.way)
      : (nameOf?.(v) ?? v.join(words.way));
  };
  /** The way to a value that a form was filled with. */
  const find = (v: string, list: Inside = items): string[] | null => {
    if (Array.isArray(list))
      for (const x of list as readonly CascadeItem[]) {
        if (x.value === v) return [v];
        const rest = find(v, insideOf(x).peek());
        if (rest) return [x.value, ...rest];
      }
    return null;
  };
  const rowAt = (w: readonly string[]) =>
    [...(root?.querySelectorAll<HTMLElement>("[role=treeitem]") ?? [])].find(
      (r) => r.dataset.id === idOf(w),
    );
  const go = (to: HTMLElement | null | undefined) => {
    if (!to) return;
    stop.value = to.dataset.id!;
    to.focus({ preventScroll: true });
    to.scrollIntoView({ block: "nearest", inline: "nearest" });
  };
  const press = (item: CascadeItem, w: readonly string[]) => {
    if (item.disabled) return;
    way.value = w;
    if (!item.items || any) value.value = w;
    if (!item.items) box.close(true);
  };
  let typed = "",
    when = 0;
  const key = async (e: KeyboardEvent, item: CascadeItem, w: readonly string[]) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const at = e.currentTarget as HTMLElement,
      all = [...at.parentElement!.children] as HTMLElement[],
      i = all.indexOf(at),
      step = stepKey(e.key, i, all.length);
    if (e.key === "ArrowRight") {
      if (item.items && !item.disabled) {
        e.preventDefault();
        way.value = w;
        const s = insideOf(item);
        if (s.peek() === "busy" || s.peek() === null)
          await new Promise<void>((ok) => {
            const off = s.subscribe(() => {
              if (s.peek() === "busy" || s.peek() === null) return;
              queueMicrotask(() => off());
              ok();
            });
          });
        const [next] = Array.isArray(s.peek()) ? (s.peek() as CascadeItem[]) : [];
        if (next && document.activeElement === at) go(rowAt([...w, next.value]));
      }
      return;
    }
    if (e.key === "ArrowLeft") go(rowAt(w.slice(0, -1)));
    else if (e.key === "Enter" || e.key === " ") press(item, w);
    // it does not go round
    else if (step !== null) go(Math.abs(step - i) === 1 || /Home|End/.test(e.key) ? all[step] : at);
    else if (e.key.length === 1) {
      typed = e.timeStamp - when > 700 ? e.key : typed + e.key;
      when = e.timeStamp;
      const from = typed.length > 1 ? i : i + 1;
      go(
        [...all.slice(from), ...all.slice(0, from)].find((r) =>
          r.textContent!.toLowerCase().startsWith(typed.toLowerCase()),
        ),
      );
    } else return;
    e.preventDefault();
  };
  return (
    <Box
      p={p}
      words={words}
      kind="levels"
      open={shown}
      text={text}
      sent={() => [value.value.at(-1) ?? ""]}
      fill={(v) => {
        if (v !== (value.peek().at(-1) ?? "")) value.value = find(v) ?? [];
      }}
      clear={() => {
        value.value = [];
        box.close(true);
      }}
      begin={() => {
        const v = value.peek();
        way.value = v;
        const now = v.length ? along(v) : [];
        const w = now.length ? v.slice(0, now.length) : items.slice(0, 1).map((x) => x.value);
        stop.value = idOf(w);
        return rowAt(w);
      }}
      panel={(b) => {
        box = b;
      }}
    >
      {() => (
        <div
          class="levels"
          role="tree"
          aria-label={p.label}
          ref={(el) => {
            root = el;
          }}
        >
          <For each={columns} key={(l) => l.id}>
            {(l) => {
              const { way: up, list } = l.peek();
              return (
                <div role="group">
                  {() => {
                    const all = list.value;
                    if (all === "busy" || all === null)
                      return (
                        <div class="cmb-says">
                          <Spinner size="small" label={words.loading} />
                        </div>
                      );
                    if (all === "failed")
                      return (
                        <div class="cmb-says">
                          {words.failed}{" "}
                          <button
                            type="button"
                            onClick={() => void load(untrack(() => along(up)).at(-1)!)}
                          >
                            {words.again}
                          </button>
                        </div>
                      );
                    if (!all.length) return <div class="cmb-says">{words.nothing}</div>;
                    return (all as readonly CascadeItem[]).map((x, i) => {
                      const w = [...up, x.value],
                        id = idOf(w),
                        on = (of: readonly string[]) => idOf(of.slice(0, w.length)) === id;
                      return (
                        <div
                          role="treeitem"
                          data-id={id}
                          tabindex={() => (stop.value === id ? 0 : -1)}
                          aria-level={w.length}
                          aria-posinset={i + 1}
                          aria-setsize={all.length}
                          aria-expanded={x.items && (() => (on(way.value) ? "true" : "false"))}
                          aria-selected={() => (on(value.value) ? "true" : "false")}
                          aria-disabled={x.disabled ? "true" : undefined}
                          onClick={() => {
                            stop.value = id;
                            press(x, w);
                          }}
                          onKeyDown={(e) => void key(e, x, w)}
                        >
                          {x.label}
                        </div>
                      );
                    });
                  }}
                </div>
              );
            }}
          </For>
        </div>
      )}
    </Box>
  );
}
