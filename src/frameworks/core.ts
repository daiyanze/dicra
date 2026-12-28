/**
 * What the layers over other frameworks share: react.ts, preact.ts, vue.ts, svelte.ts. No framework is named here.
 *
 *   const part = mountPart(el, DataTable, { rows }, { changed, failed });   draws a dicra component into el
 *   part.set({ rows: newRows });                                           new props: only what reads them is drawn again
 *   part.places                                                            where the component wants something the framework draws: <Slot>
 *   part.stop();
 *   writePart(DataTable, { rows }, renderToString)                         its HTML, on a server; mountPart in the same element then takes it over
 */
import { Catch, jsx, type Child } from "../jsx-runtime";
import { context } from "../parts";
import { batch, computed, drawnFirst, effect, onCleanup, signal, untrack } from "../reactive";
import { render } from "../render";

/** An element in the component that the framework fills: with of(args), in whatever way it draws. */
export interface Place {
  key: number;
  el: HTMLElement;
  of: (args: never) => unknown;
  args: unknown;
  /** Another number: what is drawn there is for another thing (another row), and must begin anew, without the state of the last. */
  turn: number;
  /** What the framework drew there last, and for which props: a layer may keep it. */
  drew?: { given: unknown; piece: unknown };
}
export interface Host {
  /** Other places, or others in them: draw them again. */
  changed: () => void;
  /** An error in the component, at once or later in an effect: for the framework's own error boundary. */
  failed: (error: unknown) => void;
  /** Places take over the elements of those that are gone: for React, to which a new element to draw in is dear. */
  reuse?: boolean;
}
export interface Part<P> {
  set: (next: P) => void;
  stop: () => void;
  readonly places: ReadonlyMap<number, Place>;
}

/** The same value, or a list of the same things: rows={all.filter(...)} makes a new list at every render. */
const same = (a: unknown, b: unknown) =>
  Object.is(a, b) ||
  (Array.isArray(a) &&
    Array.isArray(b) &&
    a.length === b.length &&
    a.every((x, i) => Object.is(x, b[i])));

/** What the framework gave, as signals: read props.rows in a function and that part follows it. */
function liveProps<P extends object>(first: P): [props: P, set: (next: Partial<P>) => void] {
  const sets = new Map<string, (v: unknown) => void>(),
    held = {} as P;
  const add = (k: string, first: unknown) => {
    // a new function comes at every render: the component gets one that stays and calls the newest. A part that calls it while it draws follows it
    const newest = signal(first, same),
      stays = (...args: unknown[]) => (newest.value as (...args: unknown[]) => unknown)(...args);
    const shown = signal(typeof first === "function" ? stays : first, same);
    sets.set(k, (v) => {
      newest.value = v;
      shown.value = typeof v === "function" ? stays : v;
    });
    Object.defineProperty(held, k, {
      enumerable: true,
      configurable: true,
      get: () => shown.value,
    });
  };
  const set = (next: Partial<P>) =>
    batch(() => {
      for (const [k, v] of Object.entries(next)) {
        const to = sets.get(k);
        if (to) to(v);
        else add(k, v);
      }
      for (const [k, to] of sets) if (!(k in next)) to(undefined);
    });
  set(first);
  // one that is not given yet is followed too
  return [
    new Proxy(held, {
      get(_, k) {
        if (typeof k === "string" && !sets.has(k)) add(k, undefined);
        return held[k as keyof P];
      },
    }),
    set,
  ];
}

interface Around {
  places: Map<number, Place>;
  changed: () => void;
  /** Elements of places that are gone, to be used again: React puts some 130 listeners on each element it draws into, once. */
  free: HTMLElement[] | null;
}
const Around = context<Around | null>(null);
let made = 0;

/**
 * A place in a dicra component that the framework around it fills: <Slot of={props.cell} args={row} />. args may be a function: what it reads is followed, and
 * what the framework drew stays and gets the new one. who: what args is about (a row's key); when that is another, what the framework draws begins anew, in the
 * same place. text stands there in a server's HTML, where the framework cannot fill it.
 */
export function Slot<A>(p: {
  of: (args: A) => unknown;
  args: A | (() => A);
  who?: () => unknown;
  text?: Child;
}): Node {
  const host = Around.use(),
    key = ++made;
  // one the framework has not emptied yet stays out
  const again = host?.free?.[0]?.firstChild === null ? host.free.shift() : undefined;
  let el = again!;
  const place =
    again ??
    jsx("span", {
      style: "display:contents",
      ref: (x) => {
        el = x as HTMLElement;
      },
      children: drawnFirst() ? p.text : null,
    });
  let turn = 0,
    was: unknown;
  effect(() => {
    const who = p.who?.();
    if (!Object.is(who, was)) turn++;
    was = who;
    if (host && !again && !host.places.has(key)) el.replaceChildren();
    host?.places.set(key, {
      key,
      el,
      of: p.of,
      args: typeof p.args === "function" ? (p.args as () => A)() : p.args,
      turn,
    });
    host?.changed();
  });
  onCleanup(() => {
    if (!host?.places.delete(key)) return;
    host.free?.push(el);
    host.changed();
  });
  return place;
}

/** The same on a server and in the browser: the HTML of one is taken over by the other. */
const tree =
  <P extends object>(
    component: (props: P) => Child,
    props: P,
    around: Around | null,
    failed: (e: unknown) => void,
  ) =>
  () =>
    Catch({
      children: () =>
        Around({ value: around, children: () => jsx(component as never, props as never) }),
      fallback: (e) => {
        failed(e);
        return null;
      },
    });

export const writePart = <P extends object>(
  component: (props: P) => Child,
  props: P,
  write: (fn: () => Child) => string,
) => write(tree(component, liveProps(props)[0], null, () => {}));

export function mountPart<P extends object>(
  el: Element,
  component: (props: P) => Child,
  first: P,
  host: Host,
): Part<P> {
  const [props, set] = liveProps(first),
    places = new Map<number, Place>();
  let on = true;
  const changed = () => {
    if (on) host.changed();
  };
  const drawn = tree(component, props, { places, changed, free: host.reuse ? [] : null }, (e) => {
    if (on) host.failed(e);
  });
  let stop = () => {};
  const begin = (by: typeof render) => {
    if (on) stop = by(el, drawn);
  };
  // what takes over a server's HTML is another file, asked for only when there is some. If it does not come, the part is drawn
  if (el.firstChild)
    import("../hydrate").then(
      (m) => begin(m.hydrate),
      () => begin(render),
    );
  else begin(render);
  return {
    set,
    places,
    stop() {
      on = false;
      stop();
      el.replaceChildren();
    },
  };
}

/** What a page holds of a part, by ref: a form puts the focus on the first field that is wrong. */
export interface PartHandle {
  /** On its first field or button. */
  focus: (o?: FocusOptions) => void;
}
export const focuser = (box: () => Element | null | undefined): PartHandle => ({
  focus: (o) =>
    box()?.querySelector<HTMLElement>("input,button,select,textarea,[tabindex='0']")?.focus(o),
});

const plain = (v: unknown): v is Record<string, unknown> =>
  !!v &&
  typeof v === "object" &&
  [Object.prototype, null].includes(Object.getPrototypeOf(v) as object | null);
/** The same words and numbers all the way down. Any function is like any other: one written in the page is new at every render. */
export const alike = (a: unknown, b: unknown): boolean =>
  Object.is(a, b) ||
  (typeof a === "function" && typeof b === "function") ||
  (Array.isArray(a) && Array.isArray(b)
    ? a.length === b.length && a.every((v, i) => alike(v, b[i]))
    : plain(a) &&
      plain(b) &&
      [...Object.keys(a), ...Object.keys(b)].every((k) => alike(a[k], b[k])));
/** v with each function in it replaced by one that stays and calls the newest. */
function newest<T>(v: T, read: () => T, follow: boolean): T {
  if (typeof v === "function") {
    const call = (args: unknown[]) => (read() as (...args: unknown[]) => unknown)(...args);
    return ((...args: unknown[]) => (follow ? call(args) : untrack(() => call(args)))) as T;
  }
  const at = (k: string | number) => (read() as Record<string | number, unknown> | undefined)?.[k];
  if (Array.isArray(v)) return v.map((x: unknown, i) => newest(x, () => at(i), follow)) as T;
  return plain(v)
    ? (Object.fromEntries(
        Object.entries(v).map(([k, x]) => [k, newest(x, () => at(k), follow)]),
      ) as T)
    : v;
}
/**
 * A part whose component reads these props once: when a word or a number in them changes, it is drawn anew. Functions in them may change at
 * every render: the newest is called. follow: and what called one is worked out again when it changes.
 */
export function drawn<P extends object, K extends keyof P>(
  p: P,
  names: readonly K[],
  draw: (now: Pick<P, K>) => Child,
  follow = false,
): Child {
  let was: Pick<P, K> | undefined;
  const now = computed(() => {
    const next = Object.fromEntries(names.map((k) => [k, p[k]])) as Pick<P, K>;
    return was && alike(was, next) ? was : (was = next);
  });
  return () => {
    const v = now.value;
    return untrack(() =>
      draw(
        Object.fromEntries(names.map((k) => [k, newest(v[k], () => p[k], follow)])) as Pick<P, K>,
      ),
    );
  };
}

/**
 * For frameworks that change data in place (Vue, Svelte): reads the rows, so that the framework sees them read, and gives plain copies. A
 * row that did not change keeps its copy, so only the others are drawn again. deep: the lists of rows in a row too, for rows under rows.
 */
export function copier() {
  const copies = new WeakMap<object, Record<string, unknown>>();
  return <T>(v: T, deep = false): T => {
    // each once: rows may stand in one another's lists
    const seen = new Set<object>();
    const list = (v: readonly unknown[]) =>
      v.map((x) => {
        // neither of them follows what is in an object of a class
        if (!plain(x)) return x;
        const had = copies.get(x);
        if (seen.has(x)) return had ?? x;
        seen.add(x);
        const next = { ...x } as Record<string, unknown>,
          keys = Object.keys(next);
        if (deep)
          for (const k of keys) {
            const inner = next[k],
              was = had?.[k];
            if (!Array.isArray(inner) || !plain(inner[0])) continue;
            const now = list(inner);
            next[k] =
              Array.isArray(was) && was.length === now.length && now.every((y, i) => y === was[i])
                ? was
                : now;
          }
        if (
          had &&
          keys.length === Object.keys(had).length &&
          keys.every((k) => Object.is(next[k], had[k]))
        )
          return had;
        copies.set(x, next);
        return next;
      });
    return Array.isArray(v) ? (list(v) as T) : v;
  };
}
