/**
 * Two lists side by side, and things that go from one to the other: who is in a group, which columns are exported.
 *
 *   <Transfer label="Members" value={members} items={people.map((p) => ({ value: p.id, label: p.name }))} />        members = signal<readonly string[]>([])
 *
 * For many things of which many are chosen, when both what is chosen and what is left are to be seen. A few of a list: <MultiSelect>. Each list is one stop of the
 * Tab key: up and down go along it, Space marks, Shift marks all on the way, Ctrl+A all, Enter moves what is marked. Looks: shapes/transfer.css over combo.css.
 */
/** @jsxRuntime automatic */
/** @jsxImportSource dicranum */
import type { SelectItem } from "../headless/select";
import type { Child } from "../jsx-runtime";
import { batch, computed, signal, type Signal } from "../reactive";
import { stepKey } from "../ui/dom";
import { BRANCH_WORDS, type BranchWords } from "../words";
import { Button } from "./button";

let made = 0;
export interface TransferProps<T extends SelectItem> {
  label: string;
  /** The label is only for screen readers. */
  hideLabel?: boolean;
  items: readonly T[] | (() => readonly T[]);
  /** The values of the chosen ones, in the order they were chosen. */
  value?: Signal<readonly string[]>;
  /** The names of the two lists: ["Available", "Chosen"]. */
  titles?: readonly [from: string, to: string];
  /** A field over each list to search it: with more than ten things, unless told. */
  search?: boolean;
  /** What an option shows: its label. */
  option?: (item: T) => Child;
  /** The most that can be chosen. */
  max?: number;
  /** The most drawn at once in a list (200): typing finds the others. */
  limit?: number;
  /** Its name in the values of a <Form>: a list. */
  name?: string;
  disabled?: boolean;
  id?: string;
  words?: Partial<BranchWords>;
}
export function Transfer<T extends SelectItem>({
  label,
  hideLabel,
  items,
  value = signal<readonly string[]>([]),
  titles,
  search,
  option,
  max = Infinity,
  limit = 200,
  name,
  disabled,
  id = `transfer-${++made}`,
  words: said,
}: TransferProps<T>) {
  const words = { ...BRANCH_WORDS, ...said },
    names = titles ?? [words.there, words.chosen],
    told = signal("");
  let root!: HTMLElement;
  const all = computed(() => (typeof items === "function" ? items() : items)),
    byValue = computed(() => new Map(all.value.map((x) => [x.value, x]))),
    taken = computed(() => new Set(value.value));
  const side = (list: () => readonly T[]) => {
    const typed = signal(""),
      marked = signal<ReadonlySet<string>>(new Set()),
      at = signal(""),
      whole = computed(list);
    return {
      typed,
      marked,
      at,
      whole,
      found: computed(() => {
        const w = typed.value.trim().toLowerCase();
        return w ? whole.value.filter((x) => x.label.toLowerCase().includes(w)) : whole.value;
      }),
      // one that left the list from outside is marked no more
      ready: computed(() => whole.value.filter((x) => marked.value.has(x.value) && !x.disabled)),
    };
  };
  const from = side(() => all.value.filter((x) => !taken.value.has(x.value))),
    to = side(() => value.value.map((v) => byValue.value.get(v) ?? ({ value: v, label: v } as T))),
    sides = [from, to];
  type Side = typeof from;
  const room = () => max - value.value.length;
  const cannot = (s: Side) =>
    !!disabled || !s.ready.value.length || (s === from && s.ready.value.length > room());
  const move = (s: Side) => {
    if (cannot(s)) return;
    const go = s.ready.peek().map((x) => x.value),
      gone = new Set(go);
    batch(() => {
      value.value =
        s === from ? [...value.peek(), ...go] : value.peek().filter((v) => !gone.has(v));
      s.marked.value = new Set();
      s.at.value = "";
      told.value = words.moved(go.length, names[s === from ? 1 : 0]);
    });
    root.dispatchEvent(new Event("input", { bubbles: true }));
  };
  const mark = (s: Side, list: readonly T[], on: boolean) => {
    const next = new Set(s.marked.peek());
    for (const x of list)
      if (on && !x.disabled) next.add(x.value);
      else next.delete(x.value);
    s.marked.value = next;
  };
  const List = ({ s, i }: { s: Side; i: number }) => {
    const list = `${id}-${i}`,
      shown = computed(() => s.found.value.slice(0, limit)),
      // where the keys are: the last one, while it is there
      now = computed(() => shown.value.find((x) => x.value === s.at.value) ?? shown.value[0]),
      idOf = (x: T) => `${list}-${encodeURIComponent(x.value)}`,
      open = computed(() => s.found.value.filter((x) => !x.disabled)),
      picked = computed(() => open.value.filter((x) => s.marked.value.has(x.value)).length);
    const press = (x: T, shift: boolean) => {
      if (disabled || x.disabled) return;
      const l = shown.peek(),
        a = l.findIndex((y) => y.value === s.at.peek()),
        b = l.indexOf(x);
      if (shift && a >= 0) mark(s, l.slice(Math.min(a, b), Math.max(a, b) + 1), true);
      else mark(s, [x], !s.marked.peek().has(x.value));
      s.at.value = x.value;
    };
    return (
      <div class="transfer-list">
        <label class="transfer-head">
          <input
            type="checkbox"
            disabled={() => !!disabled || !open.value.length}
            checked={() => picked.value > 0 && picked.value === open.value.length}
            indeterminate={() => picked.value > 0 && picked.value < open.value.length}
            onChange={(e) => {
              e.stopPropagation();
              mark(s, open.peek(), e.currentTarget.checked);
            }}
            onInput={(e) => e.stopPropagation()}
          />
          <span id={`${list}-name`}>{names[i]}</span>
          <small>{() => words.count(s.ready.value.length, s.whole.value.length)}</small>
        </label>
        {() =>
          (search ?? all.value.length > 10) && (
            <input
              type="search"
              class="transfer-find"
              autocomplete="off"
              placeholder={words.search}
              aria-label={`${names[i]}, ${words.search}`}
              disabled={disabled}
              value={() => s.typed.value}
              onInput={(e) => {
                e.stopPropagation();
                s.typed.value = e.currentTarget.value;
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.isComposing) e.preventDefault();
              }}
            />
          )
        }
        <div
          class="transfer-box"
          role="listbox"
          aria-multiselectable="true"
          aria-labelledby={`${id}-label ${list}-name`}
          aria-disabled={disabled ? "true" : undefined}
          aria-activedescendant={() => now.value && idOf(now.value)}
          tabindex="0"
          onKeyDown={(e) => {
            const l = shown.peek(),
              x = now.peek();
            if (e.altKey || !x) return;
            const at = l.indexOf(x);
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "a")
              mark(s, open.peek(), picked.peek() < open.peek().length);
            else if (e.ctrlKey || e.metaKey) return;
            else if (e.key === " ") press(x, e.shiftKey);
            else if (e.key === "Enter") {
              if (disabled) return;
              if (!s.ready.peek().length) mark(s, [x], true);
              move(s);
            } else {
              const k = stepKey(e.key, at, l.length);
              if (k === null) return;
              // it does not go round
              const next = Math.abs(k - at) <= 1 || /Home|End/.test(e.key) ? l[k] : x;
              if (e.shiftKey) mark(s, [x, next], true);
              s.at.value = next.value;
              document.getElementById(idOf(next))?.scrollIntoView({ block: "nearest" });
            }
            e.preventDefault();
          }}
        >
          {() =>
            shown.value.map((x) => (
              <div
                role="option"
                id={idOf(x)}
                aria-selected={() => (s.marked.value.has(x.value) ? "true" : "false")}
                aria-disabled={disabled || x.disabled ? "true" : undefined}
                data-active={() => now.value === x}
                onClick={(e) => press(x, e.shiftKey)}
                onDblclick={() => {
                  if (disabled || x.disabled) return;
                  mark(s, [x], true);
                  move(s);
                }}
              >
                {option?.(x) ?? x.label}
              </div>
            ))
          }
        </div>
        <div class="cmb-says">
          {() => {
            const n = s.found.value.length;
            if (!n) return s.typed.value ? words.noMatch : words.nothing;
            return n > limit ? words.more(limit, n) : null;
          }}
        </div>
      </div>
    );
  };
  return (
    <div
      class="transfer"
      role="group"
      aria-labelledby={`${id}-label`}
      ref={(el) => {
        root = el;
      }}
    >
      <div id={`${id}-label`} class={{ "transfer-label": true, "ui-sr": hideLabel }}>
        {label}
      </div>
      <div class="transfer-both">
        <List s={from} i={0} />
        <div class="transfer-go">
          {sides.map((s, i) => (
            <Button
              size="small"
              disabled={() => cannot(s)}
              onClick={() => {
                move(s);
                // the button rests now, and would drop the focus
                root.querySelectorAll<HTMLElement>(".transfer-box")[i].focus();
              }}
            >
              {i ? words.takeOut : words.add}
            </Button>
          ))}
        </div>
        <List s={to} i={1} />
      </div>
      <span class="ui-sr" role="status">
        {told}
      </span>
      {name && (
        <>
          {() => value.value.map((v) => <input type="hidden" name={name} value={v} />)}
          <small class="ui-error" data-error-for={name} />
        </>
      )}
    </div>
  );
}
