/**
 * A day with a time of day, and a month, a quarter or a year.
 *
 *   <DateTimeField name="at" label="Pick up at" min="2026-12-05T09:00" step={900} />        "2026-12-24T14:30", in quarters of an hour
 *   <PeriodField by="month" label="Month" value={month} />                                    month = signal("2026-12")
 *   <PeriodField by="quarter" label="Quarter" value={quarter} max="2026-Q4" />                quarter = signal("2026-Q3")
 *
 * Each is typed, or picked from a panel. In a <Form> give name, elsewhere value, or both. The days of a period, to filter with: periodDays("2026-Q3") gives
 * { from: "2026-07-01", to: "2026-09-30" }. One day is <DateField>, a time alone <TimeField>, a span of days <DateRange>. Looks: shapes/when.css over field.css, input.css and date.css.
 */
/** @jsxRuntime automatic */
/** @jsxImportSource dicranum */
import type { Filter } from "../data/view";
import { createDateRange, formatFor, today } from "../headless/daterange";
import { periodAt, periodOf, perYear, type Period } from "../headless/period";
import { computed, effect, onCleanup, onMount, signal, untrack } from "../reactive";
import { popover, type Popover } from "../ui/popover";
import {
  FILTER_WORDS,
  INPUT_WORDS,
  WHEN_WORDS,
  type FilterWords,
  type InputWords,
  type WhenWords,
} from "../words";
import { Box, put, tie, type InputProps, type TextFieldProps } from "./input";
import { Month } from "./month";

let made = 0;
const Calendar = () => (
  <svg class="inp-icon" viewBox="0 0 16 16" aria-hidden="true">
    <path d="M2.5 4h11v9.5h-11zM2.5 7h11M5.5 2v3M10.5 2v3" />
  </svg>
);
type Words = Partial<InputWords & FilterWords & WhenWords>;

// ---------------------------------------------------------------- a day and a time

const HOUR = 3600,
  DAY = 24 * HOUR;
const two = (n: number) => String(n).padStart(2, "0");
/** "14:30" or "14:30:05" in seconds; 0 for nothing. */
const secondsOf = (time = "") => {
  const [h = 0, m = 0, s = 0] = time.split(":").map(Number);
  return h * HOUR + m * 60 + s || 0;
};

export interface DateTimeFieldProps extends Omit<TextFieldProps, "words" | "min" | "max" | "step"> {
  /** The first and the last moment that can be picked, "2026-12-05T09:00". */
  min?: string;
  max?: string;
  /** Between two times, in seconds: 60 (default), 900 for quarters of an hour, 1 to choose the second too. They are counted from the time of min. */
  step?: number;
  /** The time a day gets that is picked while there is none, "09:00". Without it: midnight. */
  time?: string;
  words?: Words;
}
/** A day and a time, "2026-12-24T14:30", in the reader's own time zone, which is not in the value. A finger gets the phone's own wheels. */
export function DateTimeField({ value, step = 60, time, ...p }: DateTimeFieldProps) {
  const words = { ...FILTER_WORDS, ...INPUT_WORDS, ...WHEN_WORDS, ...p.words },
    id = p.id ?? `moment-${++made}`,
    day = signal<Filter>({}),
    // null: no time yet
    at = signal<number | null>(null),
    base = secondsOf(p.min?.slice(11)),
    [minDay, maxDay] = [p.min?.slice(0, 10), p.max?.slice(0, 10)],
    withSeconds = step % 60 !== 0 || base % 60 !== 0;
  const d = createDateRange({
    id: `${id}-pick`,
    value: day,
    min: minDay,
    max: maxDay,
    one: true,
    stay: true,
    words,
  });
  let input!: HTMLInputElement,
    lists!: HTMLElement,
    seen = false;
  const drawn = computed(() => (seen ||= d.open.value));
  /** The first time from here on that the step allows, if it comes before the end. */
  const first = (from: number, end = DAY) => {
    const t = from + ((((base - from) % step) + step) % step);
    return t < end ? t : null;
  };
  /** What can be picked on this day. */
  const limits = (on: string | undefined) =>
    [
      on && on === minDay ? base : 0,
      on && on === maxDay && p.max!.length > 10 ? secondsOf(p.max!.slice(11)) : DAY - 1,
    ] as const;
  const write = (on: string, t: number) => {
    const [low, high] = limits(on);
    let best = first(Math.max(low, Math.min(t, high))) ?? low;
    while (best > high && best - step >= low) best -= step;
    at.value = best;
    // a browser leaves seconds out that are 0
    const text = `${on}T${two(Math.floor(best / HOUR))}:${two(Math.floor(best / 60) % 60)}${best % 60 ? `:${two(best % 60)}` : ""}`;
    if (text !== input.value) put(input, text);
  };
  // set by a form, which tells nobody: read when the calendar is about to open
  const look = () => {
    const [on, t] = input.value.split("T");
    at.value = t ? secondsOf(t) : null;
    day.value = on ? { from: on, to: on } : {};
  };
  const start = () => at.peek() ?? secondsOf(time);
  onMount(() =>
    effect(() => {
      const { from } = day.value;
      if (from && from !== input.value.slice(0, 10)) untrack(() => write(from, start()));
    }),
  );
  /** The day it is about: the picked one, or the nearest to today. */
  const on = () => {
    const now = today();
    return (
      day.peek().from ?? (minDay && now < minDay ? minDay : maxDay && now > maxDay ? maxDay : now)
    );
  };
  const setTime = (t: number) => {
    const to = on();
    write(to, t);
    if (day.peek().from !== to) day.value = { from: to, to };
  };
  const setNow = () => {
    const now = new Date(),
      to = today();
    write(to, now.getHours() * HOUR + now.getMinutes() * 60 + now.getSeconds());
    day.value = { from: to, to };
  };
  const nowFits = () => {
    const to = today();
    return (!minDay || to >= minDay) && (!maxDay || to <= maxDay);
  };

  /** One list: the hours of a day, the minutes of an hour, the seconds of a minute. big: how long each lasts. */
  const List = ({ label, big, of }: { label: string; big: number; of: number }) => {
    // where the hour begins whose minutes these are
    const from = () => Math.floor((at.value ?? secondsOf(time)) / (big * of)) * big * of;
    const all = computed(() => {
      const a = from();
      // a new list only when other times fit in it
      return Array.from({ length: of }, (_, n) => n)
        .filter((n) => first(a + n * big, a + (n + 1) * big) !== null)
        .join();
    });
    const chosen = () => (at.value === null ? -1 : Math.floor(at.value / big) % of);
    const shut = (n: number) => {
      const [low, high] = limits(day.value.from),
        a = from() + n * big;
      return a + big <= low || (first(Math.max(a, low)) ?? DAY) > high;
    };
    const pick = (n: number) => {
      if (untrack(() => shut(n))) return;
      const a = untrack(from) + n * big,
        rest = start() % big;
      // the minutes stay when the hour changes, if there are such in it
      setTime(first(a + rest, a + big) ?? first(a, a + big)!);
    };
    return (
      <div
        class="clock-list"
        role="listbox"
        aria-label={label}
        // Firefox stops with Tab at every box that scrolls: the stop is the chosen one in it
        tabindex={-1}
        onKeyDown={(e) => {
          const list = [
              ...e.currentTarget.querySelectorAll<HTMLElement>("button:not([aria-disabled=true])"),
            ],
            i = list.findIndex((b) =>
              e.target === e.currentTarget ? b.tabIndex === 0 : b === e.target,
            ),
            to = (
              { ArrowUp: i - 1, ArrowDown: i + 1, Home: 0, End: list.length - 1 } as Record<
                string,
                number
              >
            )[e.key];
          const side = e.key === "ArrowLeft" ? "previous" : e.key === "ArrowRight" ? "next" : null;
          if (side) {
            const beside = e.currentTarget[`${side}ElementSibling`];
            e.preventDefault();
            beside?.querySelector<HTMLElement>("[tabindex='0']")?.focus();
          } else if (to !== undefined) {
            e.preventDefault();
            const b = list[(to + list.length) % list.length];
            pick(Number(b.dataset.n));
            b.focus();
          }
        }}
      >
        {() =>
          all.value
            .split(",")
            .map(Number)
            .map((n, i) => (
              <button
                type="button"
                role="option"
                data-n={n}
                aria-selected={() => chosen() === n}
                aria-disabled={() => shut(n)}
                tabindex={() => (chosen() === n || (chosen() < 0 && i === 0) ? 0 : -1)}
                onClick={() => pick(n)}
              >
                {two(n)}
              </button>
            ))
        }
      </div>
    );
  };
  /** The chosen ones in the middle of their lists. */
  const show = () => {
    for (const list of lists.children) {
      const b = list.querySelector<HTMLElement>("[aria-selected=true]");
      list.scrollTop = b ? b.offsetTop - (list.clientHeight - b.offsetHeight) / 2 : 0;
    }
  };

  const key = d.trigger.onKeyDown as (e: KeyboardEvent) => void;
  return (
    <Box
      p={{ ...p, id } as InputProps}
      type="datetime-local"
      kind="datetime"
      set={{
        step,
        ...tie(
          value,
          (el) => el.value,
          (v) => v,
          (el) => {
            input = el;
          },
        ),
      }}
      after={
        <button
          {...d.trigger}
          aria-label={`${words.calendar}, ${p.label}`}
          disabled={p.disabled}
          onClick={look}
          onKeyDown={(e) => {
            look();
            key(e);
          }}
        >
          <Calendar />
        </button>
      }
      below={
        <div {...d.panel} class="date moment" aria-labelledby={undefined} aria-label={p.label}>
          {() =>
            drawn.value &&
            untrack(() => (
              <>
                <div>{<Month d={d} />}</div>
                <div
                  class="clock"
                  ref={(el) => {
                    lists = el;
                    onMount(() =>
                      effect(() => {
                        void at.value;
                        if (d.open.value) show();
                      }),
                    );
                  }}
                >
                  <List label={words.hour} big={HOUR} of={24} />
                  {step < HOUR && <List label={words.minute} big={60} of={60} />}
                  {withSeconds && <List label={words.second} big={1} of={60} />}
                </div>
                <div class="moment-foot">
                  <button
                    type="button"
                    disabled={() => !d.open.value || !nowFits()}
                    onClick={setNow}
                  >
                    {words.now}
                  </button>
                  <button type="button" data-main onClick={() => d.close()}>
                    {words.done}
                  </button>
                </div>
              </>
            ))
          }
        </div>
      }
    />
  );
}

// ---------------------------------------------------------------- a month, a quarter, a year

export interface PeriodFieldProps
  extends Omit<TextFieldProps, "words" | "min" | "max" | "pattern"> {
  /** What is chosen: a "month" is "2026-12", a "quarter" "2026-Q4", a "year" "2026". */
  by: Period;
  /** The first and the last that can be picked, written like the value; a day stands for the one it is in. */
  min?: string;
  max?: string;
  words?: Words;
}
const PATTERN = {
  month: "\\d{4}-(0[1-9]|1[0-2])",
  quarter: "\\d{4}-Q[1-4]",
  year: "\\d{4}",
} as const;
/** A month, a quarter or a year. What is typed is put in order: "2026/3" becomes "2026-03", "2026q1" "2026-Q1". */
export function PeriodField({ by, value, ...p }: PeriodFieldProps) {
  const words = { ...FILTER_WORDS, ...INPUT_WORDS, ...WHEN_WORDS, ...p.words },
    id = p.id ?? `period-${++made}`,
    per = perYear[by],
    // twelve years on a page
    size = by === "year" ? 12 : per,
    across = by === "quarter" ? 2 : 3,
    open = signal(false),
    chosen = signal<number | null>(null),
    focus = signal(0);
  const low = p.min ? periodAt(by, p.min) : null,
    high = p.max ? periodAt(by, p.max) : null,
    now = () => periodAt(by, today())!,
    keep = (n: number) => Math.max(low ?? 0, Math.min(high ?? 9999 * per + per - 1, n)),
    /** What the field holds, as a value; "" while it is none. */
    read = (el: HTMLInputElement) => {
      const n = periodAt(by, el.value);
      return n === null || keep(n) !== n ? "" : periodOf(by, n);
    };
  let input!: HTMLInputElement,
    button!: HTMLButtonElement,
    panel!: HTMLElement,
    box: Popover | undefined,
    seen = false;
  const drawn = computed(() => (seen ||= open.value)),
    page = computed(() => Math.floor(focus.value / size));
  const toOne = () =>
    panel.querySelector<HTMLElement>("[role=grid] [tabindex='0']")?.focus({ preventScroll: true });
  onMount(() => {
    box = popover({
      button,
      panel,
      fixed: true,
      onOpen() {
        chosen.value = periodAt(by, input.value);
        focus.value = keep(chosen.peek() ?? now());
        open.value = true;
        box!.place();
        toOne();
      },
      onClose() {
        open.value = false;
      },
    });
    onCleanup(() => box!.close());
  });
  const go = (n: number) => {
    focus.value = keep(n);
  };
  const pick = (n: number) => {
    if (keep(n) !== n) return;
    const text = periodOf(by, n);
    if (text !== input.value) put(input, text);
    box!.close(true);
  };
  const year = (n: number) => String(Math.floor(n / per)).padStart(4, "0"),
    month = formatFor(words.locale, { month: "short" }),
    whole = formatFor(words.locale, { month: "long", year: "numeric" });
  const text = (n: number) =>
      by === "year"
        ? year(n)
        : by === "quarter"
          ? words.quarter((n % 4) + 1)
          : month.format(Date.UTC(2000, n % 12, 1)),
    said = (n: number) =>
      by === "year"
        ? year(n)
        : by === "quarter"
          ? `${words.quarter((n % 4) + 1)} ${year(n)}`
          : whole.format(new Date(`${periodOf(by, n)}-01`));
  const title = () =>
    by === "year"
      ? `${year(page.value * size)} – ${year(page.value * size + size - 1)}`
      : year(page.value * size);
  const turn = (way: number) => (
    <button
      type="button"
      aria-label={
        by === "year"
          ? words[way < 0 ? "previousYears" : "nextYears"]
          : words[way < 0 ? "previousYear" : "nextYear"]
      }
      onClick={() => go(focus.peek() + way * size)}
    >
      {way < 0 ? "‹" : "›"}
    </button>
  );
  const Panel = () => (
    <div>
      <div class="date-head">
        {turn(-1)}
        <b aria-live="polite">{title}</b>
        {turn(1)}
      </div>
      <div
        class="periods"
        role="grid"
        data-by={by}
        aria-label={title}
        onKeyDown={(e) => {
          const n = focus.peek(),
            i = n % size,
            to = (
              {
                ArrowLeft: n - 1,
                ArrowRight: n + 1,
                ArrowUp: n - across,
                ArrowDown: n + across,
                Home: n - (i % across),
                End: n - (i % across) + across - 1,
                PageUp: n - size,
                PageDown: n + size,
              } as Record<string, number>
            )[e.key];
          if (to === undefined) return;
          e.preventDefault();
          go(to);
          toOne();
        }}
      >
        {() => {
          const from = page.value * size;
          return Array.from({ length: size / across }, (_, r) => (
            <div role="row">
              {Array.from({ length: across }, (_, c) => {
                const n = from + r * across + c;
                return (
                  <div role="gridcell" aria-selected={() => chosen.value === n}>
                    <button
                      type="button"
                      data-mark={() => (chosen.value === n ? "only" : undefined)}
                      aria-label={said(n)}
                      aria-current={n === now() ? "date" : undefined}
                      aria-disabled={keep(n) === n ? undefined : "true"}
                      tabindex={() => (focus.value === n ? 0 : -1)}
                      onClick={() => pick(n)}
                    >
                      {text(n)}
                    </button>
                  </div>
                );
              })}
            </div>
          ));
        }}
      </div>
    </div>
  );
  return (
    <Box
      p={
        {
          autocomplete: "off",
          spellcheck: "false",
          placeholder: { month: "YYYY-MM", quarter: "YYYY-Q1", year: "YYYY" }[by],
          ...p,
          min: undefined,
          max: undefined,
          pattern: PATTERN[by],
          id,
          onChange: (e) => {
            const v = read(e.currentTarget);
            if (v && v !== e.currentTarget.value) put(e.currentTarget, v);
            p.onChange?.(e);
          },
          onClick: (e) => {
            p.onClick?.(e);
            // on a phone the panel is quicker than its keys
            if (matchMedia("(pointer: coarse)").matches && !p.disabled) box!.open();
          },
        } as InputProps
      }
      type="text"
      kind="period"
      set={tie(
        value,
        read,
        (v) => v,
        (el) => {
          input = el;
        },
      )}
      after={
        <button
          type="button"
          aria-haspopup="dialog"
          aria-expanded="false"
          aria-controls={`${id}-panel`}
          aria-label={`${words.choose}, ${p.label}`}
          data-state={() => (open.value ? "open" : "closed")}
          disabled={p.disabled}
          ref={(el) => {
            button = el;
          }}
          onKeyDown={(e) => {
            if (e.key !== "ArrowDown") return;
            e.preventDefault();
            box!.open();
          }}
        >
          <Calendar />
        </button>
      }
      below={
        <div
          id={`${id}-panel`}
          class="date"
          role="dialog"
          aria-label={p.label}
          hidden
          ref={(el) => {
            panel = el;
          }}
          onFocusOut={(e) => {
            const to = e.relatedTarget as Node | null;
            if (to && !panel.contains(to) && to !== button) box!.close();
          }}
        >
          {() => drawn.value && untrack(Panel)}
        </div>
      }
    />
  );
}
