/**
 * A trial: what every framework's layer over dicra shares. No framework is named here.
 *
 *   const part = mountPart(el, Table, { rows }, { changed, failed });   draws a dicra component into el
 *   part.set({ rows: newRows });                                       new props: only what reads them is drawn again
 *   part.places                                                        where the component wants something the framework draws: <Slot>
 *   part.stop();
 */
import { batch, Catch, context, effect, onCleanup, render, signal, type Child } from "dicra";
import { jsx } from "dicra/jsx-runtime";

/** An element in the component that the framework fills: with of(args), in whatever way it draws. */
export interface Place { key: number; el: HTMLElement; of: (args: never) => unknown; args: unknown }
export interface Host {
  /** Other places, or others in them: draw them again. */
  changed: () => void;
  /** An error in the component, at once or later in an effect: for the framework's own error boundary. */
  failed: (error: unknown) => void;
}
export interface Part<P> { set: (next: P) => void; stop: () => void; readonly places: ReadonlyMap<number, Place> }

/** The same value, or a list of the same things: rows={all.filter(...)} makes a new list at every render. */
const same = (a: unknown, b: unknown) => Object.is(a, b) || (Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((x, i) => Object.is(x, b[i])));

/** What the framework gave, as signals: read props.rows in a function and that part follows it. */
function liveProps<P extends object>(first: P): [props: P, set: (next: Partial<P>) => void] {
  const sets = new Map<string, (v: unknown) => void>(), held = {} as P;
  const add = (k: string, first: unknown) => {
    // a new function comes at every render: the component gets one that stays and calls the newest. A part that calls it while it draws follows it
    const newest = signal(first, same), stays = (...args: unknown[]) => (newest.value as (...args: unknown[]) => unknown)(...args);
    const shown = signal(typeof first === "function" ? stays : first, same);
    sets.set(k, (v) => { newest.value = v; shown.value = typeof v === "function" ? stays : v; });
    Object.defineProperty(held, k, { enumerable: true, configurable: true, get: () => shown.value });
  };
  const set = (next: Partial<P>) => batch(() => {
    for (const [k, v] of Object.entries(next)) { const to = sets.get(k); if (to) to(v); else add(k, v); }
    for (const [k, to] of sets) if (!(k in next)) to(undefined);
  });
  set(first);
  // one that is not given yet is followed too
  return [new Proxy(held, { get(_, k) { if (typeof k === "string" && !sets.has(k)) add(k, undefined); return held[k as keyof P]; } }), set];
}

const Around = context<{ places: Map<number, Place>; changed: () => void } | null>(null);
let made = 0;

/** A place in a dicra component that the framework around it fills: <Slot of={props.cell} args={row} />. Outside any framework it shows nothing. */
export function Slot<A>(p: { of: (args: A) => unknown; args: A }): Node {
  const host = Around.use(), key = ++made;
  let el!: HTMLElement;
  const place = jsx("span", { style: "display:contents", ref: (x) => { el = x as HTMLElement; } });
  effect(() => {
    host?.places.set(key, { key, el, of: p.of, args: p.args });
    host?.changed();
  });
  onCleanup(() => { if (host?.places.delete(key)) host.changed(); });
  return place;
}

export function mountPart<P extends object>(el: Element, component: (props: P) => Child, first: P, host: Host): Part<P> {
  const [props, set] = liveProps(first), places = new Map<number, Place>();
  let on = true;
  const changed = () => { if (on) host.changed(); };
  const stop = render(el, () => Catch({
    children: () => Around({ value: { places, changed }, children: () => jsx(component as never, props as never) }),
    fallback: (e) => { if (on) host.failed(e); return null; },
  }));
  return { set, places, stop() { on = false; stop(); el.replaceChildren(); } };
}

/**
 * For frameworks that change data in place (Vue, Svelte): reads the rows, so that the framework sees them read, and gives plain copies. A
 * row that did not change keeps its copy, so only the others are drawn again.
 */
export function copier() {
  const copies = new WeakMap<object, Record<string, unknown>>();
  return <T,>(v: T): T => {
    if (!Array.isArray(v)) return v;
    return v.map((x: unknown) => {
      if (!x || typeof x !== "object" || Array.isArray(x) || x instanceof Date) return x;
      const next = { ...x } as Record<string, unknown>, had = copies.get(x), keys = Object.keys(next);
      if (had && keys.length === Object.keys(had).length && keys.every((k) => Object.is(next[k], had[k]))) return had;
      copies.set(x, next);
      return next;
    }) as T;
  };
}
