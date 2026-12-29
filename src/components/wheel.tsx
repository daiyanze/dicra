/**
 * One of a row of things, turned to with a finger: an hour, a size, a town.
 *
 *   <Wheel label="Size" value={size} options={["S", "M", "L"].map((s) => ({ value: s, label: s }))} />        size = signal("M")
 *   <Wheels label="Pick up at"><Wheel label="Hour" ... /><Wheel label="Minute" ... /></Wheels>
 *
 * It scrolls as the page does, so it turns at the speed of the phone. With a keyboard: the arrows, Home and End. On a big screen a <Field options> is quicker, and
 * for a date or a time of day the phone has its own wheels: <DateField>, <TimeField>. Looks: shapes/wheel.css.
 */
/** @jsxRuntime automatic */
/** @jsxImportSource dicranum */
import type { Child } from "../jsx-runtime";
import { computed, effect, onCleanup, onMount, type Signal } from "../reactive";
import { stepKey } from "../ui/dom";

let made = 0;
export interface WheelOption {
  value: string;
  label: string;
}
export function Wheel({
  label,
  value,
  options,
  id = `wheel-${++made}`,
}: {
  label: string;
  value: Signal<string>;
  /** A function for a row that changes: the days of a month. */
  options: readonly WheelOption[] | (() => readonly WheelOption[]);
  id?: string;
}) {
  const all = computed(() => (typeof options === "function" ? options() : options)),
    at = computed(() => all.value.findIndex((o) => o.value === value.value));
  let el!: HTMLElement,
    timer = 0;
  const high = () => (el.firstElementChild as HTMLElement | null)?.offsetHeight || 1,
    seen = () => Math.max(0, Math.min(all.peek().length - 1, Math.round(el.scrollTop / high())));
  const to = (i: number) => {
    const o = all.peek()[i];
    if (o) value.value = o.value;
  };
  onCleanup(() => clearTimeout(timer));
  return (
    <div
      class="wheel"
      role="listbox"
      tabindex="0"
      aria-label={label}
      aria-activedescendant={() => (at.value < 0 ? undefined : `${id}-${at.value}`)}
      ref={(e) => {
        el = e;
        onMount(() => {
          let first = true;
          effect(() => {
            const n = all.value.length,
              i = at.value;
            if (!n) return;
            // a day this month does not have: its last one
            if (i < 0) return to(n - 1);
            if (first || seen() !== i)
              el.scrollTo({ top: i * high(), behavior: first ? "instant" : "smooth" });
            first = false;
          });
        });
      }}
      onScroll={() => {
        // where it comes to rest
        clearTimeout(timer);
        timer = window.setTimeout(() => {
          if (seen() !== at.peek()) to(seen());
        }, 110);
      }}
      onKeyDown={(e) => {
        const i = e.key.startsWith("Arrow")
          ? at.peek() + ({ ArrowDown: 1, ArrowUp: -1 }[e.key] ?? 0)
          : stepKey(e.key, at.peek(), all.peek().length);
        if (i === null || i === at.peek()) return;
        e.preventDefault();
        to(i);
      }}
    >
      {() =>
        all.value.map((o, i) => (
          <div
            role="option"
            id={`${id}-${i}`}
            aria-selected={() => (at.value === i ? "true" : "false")}
            onClick={() => to(i)}
          >
            {o.label}
          </div>
        ))
      }
    </div>
  );
}
/** Some of them side by side, under one name. */
export const Wheels = ({ label, children }: { label: string; children: Child }) => (
  <div class="wheels" role="group" aria-label={label}>
    {children}
  </div>
);
