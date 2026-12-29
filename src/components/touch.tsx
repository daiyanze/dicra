/**
 * What a finger does to a page: pull it down for news, scroll on for more, push a row aside, press numbers.
 *
 *   <PullRefresh run={() => orders.reload()}><List>...</List></PullRefresh>
 *   <LoadMore more={() => page.value < pages} load={() => next()} />                                             after the list
 *   <Item title="Order 1042" swipe={<SwipeActions items={[{ label: "Archive", run: keep }, { label: "Delete", danger: true, run: drop }]} />} />
 *   <Keypad value={sum} decimals={2} done="Pay" onDone={() => pay.run(sum.value)} />                              sum = signal("")
 *
 * Each has a way without the finger: a button that a keyboard finds. Looks: shapes/touch.css.
 */
/** @jsxRuntime automatic */
/** @jsxImportSource dicranum */
import type { Child } from "../jsx-runtime";
import { onCleanup, onMount, signal, type Signal } from "../reactive";
import { TOUCH_WORDS, type TouchWords } from "../words";
import { Button } from "./button";
import { Spinner } from "./notice";

type Words = { words?: Partial<TouchWords> };
const REACH = 64;
/** The box round it that scrolls; none: the page does. */
const scrollerOf = (el: HTMLElement) => {
  let up = el.parentElement;
  while (up && !/auto|scroll/.test(getComputedStyle(up).overflowY)) up = up.parentElement;
  return up;
};

/** Pulled down at its top it runs, and turns until that is done. A reader without a finger has a button at its top, which shows with the focus. */
export function PullRefresh({
  run,
  words: said,
  children,
}: Words & { run: () => unknown; children: Child }) {
  const words = { ...TOUCH_WORDS, ...said },
    busy = signal(false);
  let box!: HTMLElement;
  const at = (px: number) => box.style.setProperty("--pull", String(px));
  const go = async () => {
    if (busy.peek()) return;
    busy.value = true;
    at(REACH);
    try {
      await run();
    } finally {
      busy.value = false;
      at(0);
    }
  };
  return (
    <div
      class="pull"
      data-busy={() => busy.value}
      ref={(el) => {
        box = el;
        onMount(() => {
          const scroller = scrollerOf(el) ?? document.scrollingElement ?? document.documentElement;
          let x = 0,
            y = 0,
            on: boolean | null = false,
            far = 0;
          el.addEventListener(
            "touchstart",
            (e) => {
              far = 0;
              on = !busy.peek() && e.touches.length === 1 && scroller.scrollTop <= 0 ? null : false;
              x = e.touches[0].clientX;
              y = e.touches[0].clientY;
            },
            { passive: true },
          );
          // not passive: while it is pulled the page, and the browser's own pull, stay
          const move = (e: TouchEvent) => {
            if (on === false) return;
            const down = e.touches[0].clientY - y,
              side = Math.abs(e.touches[0].clientX - x);
            if (on === null) {
              if (Math.abs(down) < 6 && side < 6) return;
              on = down > side && scroller.scrollTop <= 0;
              if (!on) return;
              el.toggleAttribute("data-held", true);
            }
            if (e.cancelable) e.preventDefault();
            far = Math.min(REACH * 1.5, Math.max(0, down) * 0.5);
            at(far);
          };
          el.addEventListener("touchmove", move, { passive: false });
          const end = (e: TouchEvent) => {
            el.toggleAttribute("data-held", false);
            if (on && e.type === "touchend" && far >= REACH) void go();
            else if (on) at(0);
            on = false;
          };
          el.addEventListener("touchend", end);
          el.addEventListener("touchcancel", end);
        });
      }}
    >
      <div class="pull-sign">
        {() =>
          busy.value ? (
            <Spinner label={words.loading} />
          ) : (
            <i class="pull-arrow" aria-hidden="true" />
          )
        }
      </div>
      <div class="pull-button">
        <Button size="small" onClick={go} busy={() => busy.value}>
          {words.refresh}
        </Button>
      </div>
      <div class="pull-body">{children}</div>
    </div>
  );
}

/** At the end of a list: when it comes near the screen it loads. What went wrong is said, with a button to try again. */
export function LoadMore({
  more,
  load,
  words: said,
}: Words & {
  /** Is there more? */
  more: () => boolean;
  load: () => unknown;
}) {
  const words = { ...TOUCH_WORDS, ...said },
    state = signal<"" | "busy" | "failed">("");
  let el!: HTMLElement,
    watch: IntersectionObserver | undefined,
    gone = false;
  const go = async () => {
    if (state.peek() === "busy" || !more()) return;
    state.value = "busy";
    try {
      await load();
      state.value = "";
    } catch {
      state.value = "failed";
    }
    // still in sight, on a tall screen: watched anew it says so again
    if (watch && !gone && state.peek() === "") {
      watch.unobserve(el);
      watch.observe(el);
    }
  };
  onCleanup(() => {
    gone = true;
    watch?.disconnect();
  });
  return (
    <div
      class="more"
      ref={(x) => {
        el = x;
        onMount(() => {
          if (typeof IntersectionObserver !== "function") return;
          watch = new IntersectionObserver(
            (seen) => {
              if (seen.at(-1)!.isIntersecting && state.peek() === "") void go();
            },
            { root: scrollerOf(el), rootMargin: "400px 0px" },
          );
          watch.observe(el);
        });
      }}
    >
      {() =>
        state.value === "busy" ? (
          <Spinner label={words.loading} />
        ) : state.value === "failed" ? (
          <span role="alert">
            {words.failed}{" "}
            <Button size="small" onClick={go}>
              {words.again}
            </Button>
          </span>
        ) : more() ? (
          <Button size="small" kind="quiet" onClick={go}>
            {words.more}
          </Button>
        ) : (
          <small>{words.end}</small>
        )
      }
    </div>
  );
}

export interface SwipeAction {
  label: string;
  run: () => void;
  icon?: Child;
  danger?: boolean;
}
/** Behind the end of a row: pushed aside, it shows them. Put it last in the row; the row before it is one element. A mouse has none of it: give a <Menu> too. */
export const SwipeActions = ({ items }: { items: readonly SwipeAction[] }) => (
  <div
    class="swipe"
    ref={(el) =>
      onMount(() => {
        const row = el.parentElement!,
          shut = () => {
            if (row.scrollLeft) row.scrollTo({ left: 0, behavior: "smooth" });
          };
        const beside = (e: Event) => {
          if (!row.contains(e.target as Node)) shut();
        };
        document.addEventListener("pointerdown", beside);
        onCleanup(() => document.removeEventListener("pointerdown", beside));
        row.addEventListener("focusout", (e) => {
          if (e.relatedTarget && !row.contains(e.relatedTarget as Node)) shut();
        });
        // while it is aside a press on the row puts it back, and does nothing else
        row.addEventListener(
          "click",
          (e) => {
            if (!row.scrollLeft || el.contains(e.target as Node)) return;
            e.preventDefault();
            e.stopPropagation();
            shut();
          },
          true,
        );
      })
    }
  >
    {items.map((a) => (
      <button
        type="button"
        data-danger={a.danger}
        onClick={(e) => {
          e.currentTarget.parentElement!.parentElement!.scrollTo({ left: 0, behavior: "smooth" });
          a.run();
        }}
      >
        {a.icon && <span aria-hidden="true">{a.icon}</span>}
        {a.label}
      </button>
    ))}
  </div>
);

/** Numbers to press, for a sum or a PIN, without the phone's keyboard coming up. What is typed stands where the page shows value. */
export function Keypad({
  value,
  label,
  decimals = 0,
  length = 12,
  code,
  done,
  onDone,
  words: said,
}: Words & {
  value: Signal<string>;
  /** What the numbers are for, to a screen reader. */
  label: string;
  /** Signs after the point; 0: no point. */
  decimals?: number;
  /** The most signs. */
  length?: number;
  /** A PIN: noughts at its start count. */
  code?: boolean;
  /** The word on the button under the numbers. */
  done?: string;
  onDone?: () => void;
}) {
  const words = { ...TOUCH_WORDS, ...said };
  let held = 0;
  const press = (k: string) => {
    const v = value.peek();
    if (k === "<") value.value = v.slice(0, -1);
    else if (k === ".") {
      if (decimals && !v.includes(".")) value.value = `${v || "0"}.`;
    } else {
      const next = !code && v === "0" ? k : v + k,
        after = next.split(".")[1]?.length ?? 0;
      if (next.length <= length && after <= decimals) value.value = next;
    }
  };
  const Key = ({ k }: { k: string }) => (
    <button type="button" onClick={() => press(k)}>
      {k}
    </button>
  );
  onCleanup(() => clearTimeout(held));
  return (
    <div
      class="pad"
      role="group"
      aria-label={label}
      onKeyDown={(e) => {
        const k = { Backspace: "<", ",": "." }[e.key] ?? e.key;
        if (e.ctrlKey || e.metaKey || e.altKey || !/^[0-9.<]$/.test(k)) return;
        e.preventDefault();
        press(k);
      }}
    >
      {[..."123456789"].map((k) => (
        <Key k={k} />
      ))}
      {decimals ? <Key k="." /> : <span />}
      <Key k="0" />
      <button
        type="button"
        aria-label={words.rub}
        onClick={() => press("<")}
        // held, it takes all of it
        onPointerDown={() => {
          clearTimeout(held);
          held = window.setTimeout(() => {
            value.value = "";
          }, 600);
        }}
        onPointerUp={() => clearTimeout(held)}
        onPointerCancel={() => clearTimeout(held)}
        onPointerLeave={() => clearTimeout(held)}
        onContextMenu={(e) => e.preventDefault()}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M9 5h11v14H9l-6-7zM12 9.5l5 5m0-5l-5 5" />
        </svg>
      </button>
      {onDone && (
        <div class="pad-done">
          <Button kind="main" onClick={onDone}>
            {done ?? words.done}
          </Button>
        </div>
      )}
      <span class="ui-sr" role="status">
        {() => (code ? value.value.length : value.value)}
      </span>
    </div>
  );
}
