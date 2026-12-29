/**
 * A value that is changed where it stands: the cell of a table, a fact on a page.
 *
 *   { key: "note", label: "Note", live: (row) => <EditCell label="Note" value={() => row.value.note} save={(note) => update(row.value.id, { note })} /> }
 *
 * Pressed, or with Enter, it becomes a field; Enter or leaving it saves, Escape does not. save gives the new value to the page or to a server: what it returns is
 * waited for, and when that fails the field is back with what was typed and why. The arrow keys go to the cells beside it that can be changed. In a
 * column it goes in live, not cell: a cell is drawn again with its row. Looks: shapes/edit.css.
 */
/** @jsxRuntime automatic */
/** @jsxImportSource dicranum */
import type { Child } from "../jsx-runtime";
import { computed, effect, onMount, signal, untrack } from "../reactive";
import { onEscape } from "../ui/dom";
import { EDIT_WORDS, type EditWords } from "../words";

interface EditProps<V> {
  /** What it is, for a screen reader: the name of the column. */
  label: string;
  /** Read in a function, so that it follows its row. */
  value: () => V;
  /** Takes the new value: writes the rows, or sends it. A promise is waited for. */
  save: (value: V) => unknown;
  /** What is wrong with a value, in words: it is not saved then. */
  check?: (value: V) => string | null | undefined | false;
  /** How the value is written while nobody changes it: "$12.50". */
  show?: (value: V) => Child;
  /** Where there is no value. */
  placeholder?: string;
  required?: boolean;
  /** Only shown, for a row that is closed. */
  disabled?: () => boolean;
  words?: Partial<EditWords>;
}
export interface EditTextProps extends EditProps<string> {
  type?: "text" | "date" | "time" | "email" | "url" | "tel";
  /** One of these. */
  options?: readonly { value: string; label: string }[];
  maxlength?: number;
}
export interface EditNumberProps extends EditProps<number | null> {
  type: "number";
  min?: number;
  max?: number;
  step?: number | "any";
}

/** The next cell that can be changed: beside it in the row, or in the same column of another row. */
function beside(from: HTMLElement, key: string) {
  const cell = from.closest("td,th"),
    row = cell?.parentElement;
  if (!cell || !row) return null;
  const in_ = (r: Element) => [...r.querySelectorAll<HTMLElement>(".edit-at")];
  if (key === "ArrowLeft" || key === "ArrowRight")
    return in_(row)[in_(row).indexOf(from) + (key === "ArrowLeft" ? -1 : 1)];
  if (key !== "ArrowUp" && key !== "ArrowDown") return null;
  const at = [...row.children].indexOf(cell);
  for (let r: Element | null = row; ; ) {
    r = key === "ArrowUp" ? r.previousElementSibling : r.nextElementSibling;
    if (!r) return null;
    const to = r.children[at]?.querySelector<HTMLElement>(".edit-at");
    if (to) return to;
  }
}

export function EditCell(p: EditTextProps | EditNumberProps) {
  type V = string | number | null;
  const o = p as EditProps<V> & Partial<Omit<EditTextProps & EditNumberProps, "type">>,
    words = { ...EDIT_WORDS, ...p.words },
    { type = "text", options } = p as EditTextProps;
  const editing = signal(false),
    busy = signal(false),
    wrong = signal(""),
    // what was saved shows until the row says something itself again
    mine = signal<{ v: V } | null>(null),
    now = computed(() => (mine.value ? mine.value.v : o.value())),
    off = () => !!o.disabled?.();
  let box!: HTMLElement,
    draft = "",
    grab = true,
    ready = false;
  effect(() => {
    void o.value();
    if (ready) untrack(() => (mine.value = null));
    ready = true;
  });
  const text = (v: V) => (v === null || v === undefined ? "" : String(v)),
    says = (v: V): Child => {
      if (text(v) === "") return "";
      return o.show ? o.show(v) : (options?.find((x) => x.value === v)?.label ?? text(v));
    };
  const back = () => box.querySelector<HTMLElement>(".edit-at")?.focus({ preventScroll: true });
  const start = (typed?: true) => {
    if (off() || busy.peek()) return;
    draft = typed ? "" : text(now.peek());
    wrong.value = "";
    grab = true;
    editing.value = true;
  };
  const stop = (refocus: boolean) => {
    editing.value = false;
    wrong.value = "";
    if (refocus) back();
  };
  const take = async (el: HTMLInputElement | HTMLSelectElement, refocus: boolean) => {
    const v: V =
        type !== ("number" as string) ? el.value : el.value === "" ? null : Number(el.value),
      no = el.validity.valid ? o.check?.(v) : el.validationMessage;
    if (no) {
      wrong.value = no;
      return;
    }
    const same = v === (now.peek() ?? (typeof v === "string" ? "" : null));
    stop(refocus);
    if (same) return;
    draft = el.value;
    mine.value = { v };
    try {
      const done = o.save(v);
      if (!(done instanceof Promise)) return;
      busy.value = true;
      await done;
    } catch (e) {
      mine.value = null;
      // whoever went on to something else keeps the focus there
      grab = box.contains(document.activeElement) || document.activeElement === document.body;
      wrong.value = (e instanceof Error && e.message) || words.failed;
      editing.value = true;
    } finally {
      busy.value = false;
    }
  };
  const Edit = () => {
    const set = {
      class: "edit-in",
      "aria-label": p.label,
      "aria-invalid": () => (wrong.value ? "true" : undefined),
      required: p.required,
      ref: (el: HTMLInputElement | HTMLSelectElement) => {
        onEscape(
          () => stop(true),
          (t) => t === el,
        );
        onMount(() => {
          el.value = draft;
          if (!grab) return;
          el.focus({ preventScroll: true });
          if (draft && "select" in el) el.select();
        });
      },
      onBlur: (e: FocusEvent & { currentTarget: HTMLInputElement | HTMLSelectElement }) => {
        // still the active one: only the window lost the focus
        if (editing.peek() && document.activeElement !== e.currentTarget)
          void take(e.currentTarget, false);
      },
      onKeyDown: (e: KeyboardEvent & { currentTarget: HTMLInputElement | HTMLSelectElement }) => {
        if (e.key !== "Enter" || e.isComposing) return;
        e.preventDefault();
        void take(e.currentTarget, true);
      },
    };
    return (
      <>
        {options ? (
          <select {...set} onChange={(e) => void take(e.currentTarget, true)}>
            {!p.required && !options.some((x) => x.value === "") && (
              <option value="">{p.placeholder ?? "–"}</option>
            )}
            {options.map((x) => (
              <option value={x.value}>{x.label}</option>
            ))}
          </select>
        ) : (
          <input
            {...set}
            type={type}
            autocomplete="off"
            placeholder={p.placeholder}
            min={o.min}
            max={o.max}
            step={o.step ?? (type === ("number" as string) ? "any" : undefined)}
            maxlength={o.maxlength}
          />
        )}
        <small class="ui-error" role="alert">
          {wrong}
        </small>
      </>
    );
  };
  return (
    <div
      class="edit"
      ref={(el) => {
        box = el;
      }}
    >
      {() =>
        editing.value ? (
          untrack(() => <Edit />)
        ) : off() ? (
          <span>{() => says(now.value) || (p.placeholder ?? "–")}</span>
        ) : (
          <button
            type="button"
            class="edit-at"
            data-empty={() => text(now.value) === ""}
            aria-busy={() => (busy.value ? "true" : undefined)}
            onClick={() => start()}
            onKeyDown={(e) => {
              if (e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return;
              const to = beside(e.currentTarget, e.key);
              if (to) to.focus();
              else if (e.key === "F2") start();
              // a letter begins a new value, as in a spreadsheet: it lands in the field, which has the focus by then
              else if (e.key.length === 1 && e.key !== " " && !options && /text|number/.test(type))
                return start(true);
              else return;
              e.preventDefault();
            }}
          >
            {() => says(now.value) || (p.placeholder ?? "–")}
            <span class="ui-sr">{`, ${words.edit} ${p.label}`}</span>
          </button>
        )
      }
    </div>
  );
}
