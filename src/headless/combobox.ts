/**
 * Finding one or several of many options by typing, with no looks. The ready-made ones are <MultiSelect> and <Autocomplete>
 * (components/filters.tsx).
 *
 *   createMultiSelect({ id, items, value })       value: a signal of a list. A button opens a search box over the options.
 *   createAutocomplete({ id, items, value })      value: a signal of one value. A text field with suggestions under it.
 *
 * Options at hand: items, an array or a function (a signal read in it). Options on a server: search: (text, signal) => Promise<items>.
 * Both follow the ARIA pattern "combobox with a list": the focus stays in the text field, aria-activedescendant names the option
 * the keys are on. Styles hang on option data-active, data-state="checked|unchecked", data-disabled, and trigger data-state, data-empty.
 */
import { oops } from "../dev";
import type { JSX } from "../jsx-runtime";
import {
  computed,
  effect,
  onCleanup,
  onMount,
  selector,
  signal,
  untrack,
  type ReadSignal,
  type Signal,
} from "../reactive";
import { popover, type Popover } from "../ui/popover";
import type { SelectItem } from "./select";

type Tag<K extends keyof HTMLElementTagNameMap> = Omit<JSX.IntrinsicElements[K], "children">;

export interface FindOptions<T extends SelectItem> {
  /** The ids of the parts start with it. */
  id: string;
  items?: readonly T[] | (() => readonly T[]);
  /** Asked while typing, after a rest of pause ms (200). signal aborts when more is typed. */
  search?: (text: string, signal: AbortSignal) => Promise<readonly T[]>;
  pause?: number;
  /** The most options drawn at once (100): typing finds the others. */
  limit?: number;
}
export type FindState = "ready" | "loading" | "none" | "error";

/** The options under a text field: which are shown, which one the keys are on. */
function options<T extends SelectItem>(
  o: FindOptions<T>,
  x: {
    text: ReadSignal<string>;
    live: () => boolean;
    multiple: boolean;
    picked: (value: string) => boolean;
    pick: (item: T) => void;
  },
) {
  if (!o.items === !o.search)
    throw oops(
      `"${o.id}" needs its options one way: items (an array, or a function that gives one) or search: (text, signal) => a promise of them.`,
    );
  const found = signal<readonly T[]>([]),
    busy = signal(false),
    failed = signal(false),
    active = signal(""),
    seen = new Map<string, T>();
  const all = () => {
    const list = o.search ? found.value : typeof o.items === "function" ? o.items() : o.items!;
    for (const i of list) seen.set(i.value, i);
    return list;
  };
  const match = computed(() => {
    const list = all(),
      word = x.text.value.trim().toLowerCase();
    if (o.search || !word) return list;
    // those that start with it first
    const starts = list.filter((i) => i.label.toLowerCase().startsWith(word)),
      has = list.filter((i) => {
        const at = i.label.toLowerCase().indexOf(word);
        return at > 0;
      });
    return [...starts, ...has];
  });
  const shown = computed(() => match.value.slice(0, o.limit ?? 100)),
    isActive = selector(active);
  const state = computed<FindState>(() =>
    failed.value ? "error" : busy.value ? "loading" : match.value.length ? "ready" : "none",
  );
  const idOf = (value: string) => `${o.id}-o-${encodeURIComponent(value)}`;

  if (o.search)
    effect(() => {
      if (!x.live()) return;
      const text = x.text.value.trim(),
        stop = new AbortController();
      untrack(() => {
        busy.value = true;
        failed.value = false;
      });
      const end = (list: readonly T[] | null) => {
        if (stop.signal.aborted) return;
        if (list) found.value = list;
        failed.value = !list;
        busy.value = false;
      };
      const timer = setTimeout(
        () => {
          o.search!(text, stop.signal).then(end, () => end(null));
        },
        text ? (o.pause ?? 200) : 0,
      );
      onCleanup(() => {
        stop.abort();
        clearTimeout(timer);
      });
    });

  function move(to: T | undefined) {
    active.value = to?.value ?? "";
    if (to) document.getElementById(idOf(to.value))?.scrollIntoView({ block: "nearest" });
  }
  const usable = () => shown.peek().filter((i) => !i.disabled);
  return {
    shown,
    state,
    total: computed(() => match.value.length),
    active,
    move,
    usable,
    idOf,
    seen,
    /** What the keys do to the list. True: the key was for it. */
    onKey(e: KeyboardEvent): boolean {
      const list = usable(),
        at = list.findIndex((i) => i.value === active.peek()),
        last = list.length - 1,
        k = e.key;
      if (k === "ArrowDown") move(list[at < last ? at + 1 : 0]);
      else if (k === "ArrowUp") move(list[at > 0 ? at - 1 : last]);
      else if (k === "PageDown") move(list[Math.min(at + 10, last)]);
      else if (k === "PageUp") move(list[Math.max(at - 10, 0)]);
      else if (k === "Enter" && at >= 0) x.pick(list[at]);
      else return false;
      e.preventDefault();
      return true;
    },
    input: {
      role: "combobox",
      autocomplete: "off",
      spellcheck: "false",
      "aria-autocomplete": "list",
      "aria-controls": `${o.id}-list`,
      "aria-activedescendant": () =>
        x.live() && active.value && shown.value.some((i) => i.value === active.value)
          ? idOf(active.value)
          : null,
    } satisfies Tag<"input">,
    list: {
      id: `${o.id}-list`,
      role: "listbox",
      "aria-multiselectable": x.multiple ? "true" : undefined,
      onMouseDown: (e) => e.preventDefault(),
    } satisfies Tag<"div">,
    option: (i: T): Tag<"div"> => ({
      id: idOf(i.value),
      role: "option",
      "aria-selected": () => x.picked(i.value),
      "aria-disabled": i.disabled ? "true" : null,
      "data-state": () => (x.picked(i.value) ? "checked" : "unchecked"),
      "data-active": () => isActive(i.value),
      "data-disabled": !!i.disabled,
      onPointerMove: () => {
        if (!i.disabled) active.value = i.value;
      },
      onClick: () => {
        if (!i.disabled) x.pick(i);
      },
    }),
  };
}

interface Found<T extends SelectItem> {
  open: ReadSignal<boolean>;
  /** What is typed. */
  text: Signal<string>;
  /** The options to draw, and how many match in all. */
  shown: ReadSignal<readonly T[]>;
  total: ReadSignal<number>;
  state: ReadSignal<FindState>;
  label: Tag<"label">;
  input: Tag<"input">;
  list: Tag<"div">;
  option(item: T): Tag<"div">;
}

export interface MultiSelect<T extends SelectItem> extends Found<T> {
  /** The options chosen; one that has not been seen yet has its value for a label. */
  selected: ReadSignal<readonly SelectItem[]>;
  trigger: Tag<"button">;
  /** Around the text field and the list. */
  panel: Tag<"div">;
  clear(): void;
}

export function createMultiSelect<T extends SelectItem>(
  o: FindOptions<T> & {
    value: Signal<readonly string[]>;
    /** one at a time: another takes its place, and the list closes */ one?: boolean;
  },
): MultiSelect<T> {
  const open = signal(false),
    text = signal(""),
    chosen = computed(() => new Set(o.value.value));
  let button!: HTMLButtonElement,
    panel!: HTMLElement,
    field!: HTMLInputElement,
    box: Popover | undefined;
  const list = options(o, {
    text,
    live: () => open.value,
    multiple: !o.one,
    picked: (v) => chosen.value.has(v),
    pick: (i) => {
      list.active.value = i.value;
      const now = o.value.peek();
      o.value.value = now.includes(i.value)
        ? now.filter((v) => v !== i.value)
        : o.one
          ? [i.value]
          : [...now, i.value];
      if (o.one) box?.close(true);
    },
  });
  // typing puts the keys on the first match, so that Enter takes it
  effect(() => {
    if (!open.value || !text.value) return;
    const shown = list.shown.value;
    untrack(() => {
      if (!shown.some((i) => i.value === list.active.peek())) list.move(list.usable()[0]);
    });
  });
  onMount(() => {
    box = popover({
      button,
      panel,
      fixed: true,
      onOpen() {
        text.value = "";
        open.value = true;
        box!.place();
        field.focus({ preventScroll: true });
      },
      onClose() {
        open.value = false;
        list.active.value = "";
      },
    });
    onCleanup(() => box!.close());
  });
  return {
    ...list,
    open,
    text,
    selected: computed(() => {
      const now = o.value.value;
      // their names are among the options, which nobody needs before that
      if (now.length) void list.shown.value;
      return now.map((value) => list.seen.get(value) ?? { value, label: value });
    }),
    clear: () => {
      o.value.value = [];
      field.focus();
    },
    label: { id: `${o.id}-label`, for: o.id },
    trigger: {
      id: o.id,
      type: "button",
      "aria-haspopup": "dialog",
      "aria-expanded": "false",
      "aria-controls": `${o.id}-panel`,
      "data-state": () => (open.value ? "open" : "closed"),
      "data-empty": () => !o.value.value.length,
      ref: (el) => {
        button = el;
      },
      onKeyDown: (e) => {
        if (e.key === "ArrowDown" || e.key === "ArrowUp") {
          e.preventDefault();
          box!.open();
        }
      },
    },
    panel: {
      id: `${o.id}-panel`,
      role: "dialog",
      "aria-labelledby": `${o.id}-label`,
      hidden: true,
      ref: (el) => {
        panel = el;
      },
      // Tab out of the last thing in it closes it
      onFocusOut: (e) => {
        const to = e.relatedTarget as Node | null;
        if (to && !panel.contains(to) && to !== button) box!.close();
      },
    },
    input: {
      ...list.input,
      type: "text",
      "aria-expanded": "true",
      value: text,
      ref: (el) => {
        field = el;
      },
      onInput: (e) => {
        text.value = e.currentTarget.value;
      },
      onKeyDown: (e) => {
        if (!e.isComposing) list.onKey(e);
      },
    },
    list: { ...list.list, "aria-labelledby": `${o.id}-label` },
  };
}

export interface Autocomplete<T extends SelectItem> extends Found<T> {
  /** Around the list and what is said when it is empty. */
  panel: Tag<"div">;
  close(): void;
}

export function createAutocomplete<T extends SelectItem>(
  o: FindOptions<T> & {
    /** The value chosen, "" for none. */
    value: Signal<string>;
    /** Any text will do, the options are only suggestions: value is what is typed. */
    free?: boolean;
  },
): Autocomplete<T> {
  const open = signal(false);
  let field!: HTMLInputElement, panel!: HTMLElement, box: Popover | undefined;
  const text = signal("");
  /** What is searched for: nothing while the text is only the name of what is chosen. */
  const asked = signal("");
  const nameOf = (v: string) => (o.free ? v : (list.seen.get(v)?.label ?? v));
  const list = options(o, {
    text: asked,
    live: () => open.value,
    multiple: false,
    picked: (v) => o.value.value === v,
    pick(i) {
      list.seen.set(i.value, i);
      const v = o.free ? i.label : i.value;
      o.value.value = v;
      text.value = i.label;
      asked.value = o.free ? v : "";
      box!.close();
    },
  });
  // chosen elsewhere, or its name came later: the text follows, unless somebody is typing
  effect(() => {
    const v = o.value.value;
    if (v) void list.shown.value;
    untrack(() => {
      if (!open.peek() || !v) text.value = nameOf(v);
    });
  });
  onMount(() => {
    box = popover({
      button: field,
      panel,
      fixed: true,
      manual: true,
      onOpen() {
        open.value = true;
        box!.place();
      },
      onClose() {
        open.value = false;
        list.active.value = "";
      },
    });
    onCleanup(() => box!.close());
  });
  return {
    ...list,
    open,
    text,
    close: () => box?.close(),
    label: { id: `${o.id}-label`, for: o.id },
    input: {
      ...list.input,
      id: o.id,
      type: "text",
      "aria-expanded": () => open.value,
      value: text,
      ref: (el) => {
        field = el;
      },
      onInput: (e) => {
        const t = e.currentTarget.value;
        text.value = asked.value = t;
        list.active.value = "";
        if (o.free || !t) o.value.value = t;
        box!.open();
      },
      onClick: () => box!.open(),
      onKeyDown: (e) => {
        if (e.isComposing) return;
        if (e.key === "ArrowDown" || e.key === "ArrowUp") {
          if (!open.peek()) {
            e.preventDefault();
            box!.open();
            list.move(list.usable().at(e.key === "ArrowDown" ? 0 : -1));
            return;
          }
        }
        if (open.peek()) list.onKey(e);
      },
      onBlur: () => {
        box?.close();
        asked.value = "";
        if (!o.free) text.value = nameOf(o.value.peek());
      },
    },
    list: { ...list.list, "aria-labelledby": `${o.id}-label` },
    // a press in it leaves the focus in the text field
    panel: {
      hidden: true,
      ref: (el) => {
        panel = el;
      },
      onMouseDown: (e) => e.preventDefault(),
    },
  };
}
