/**
 * A trial: dicra parts in a React page, and React components in a dicra page. Not in the package; dicra itself knows nothing of React.
 *
 *   const Orders = toReact<{ rows: Order[]; onOpen: (r: Order) => void }>((props) => <DataTable ... />);
 *   <Orders rows={rows} onOpen={setOpen} />                                   in a React component
 *
 *   <ReactPart of={DayPicker} props={() => ({ selected: day.value, onSelect })} />       in a dicra component
 *
 * A file has the JSX of one of the two: dicra's by tsconfig.json, React's by @jsxImportSource react in its first comment.
 */
import { createElement, useLayoutEffect, useRef, useState, type ComponentType } from "react";
import { createRoot, type Root } from "react-dom/client";
import { batch, Catch, effect, onCleanup, render, signal, type Child } from "dicra";
import { jsx } from "dicra/jsx-runtime";

/** What React gave, as signals: read props.rows in a function and that part follows it. */
function liveProps<P extends object>(first: P): [props: P, set: (next: Partial<P>) => void] {
  const sets = new Map<string, (v: unknown) => void>(), held = {} as P;
  const add = (k: string, first: unknown) => {
    // React makes a new function at every render: the component gets one that stays and calls the newest. A part that calls it while it draws follows it
    const newest = signal(first), stays = (...args: unknown[]) => (newest.value as (...args: unknown[]) => unknown)(...args);
    const shown = signal(typeof first === "function" ? stays : first);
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

/**
 * A dicra component as a React one. It runs once, when React puts it on the page, and ends when React takes it away. Its errors go to
 * React's error boundary, those of its effects too.
 */
export function toReact<P extends object>(component: (props: P) => Child): ComponentType<P> {
  return function DicraPart(given: P) {
    const box = useRef<HTMLDivElement>(null), set = useRef<((next: P) => void) | null>(null), [failed, fail] = useState<{ error: unknown } | null>(null);
    if (failed) throw failed.error;
    useLayoutEffect(() => {
      const el = box.current!, [props, update] = liveProps(given);
      set.current = update;
      const stop = render(el, () => Catch({ children: () => jsx(component as never, props as never), fallback: (error) => { fail({ error }); return null; } }));
      return () => { set.current = null; stop(); el.replaceChildren(); };
      // once: what changes comes in by the effect below
    }, []);
    useLayoutEffect(() => { set.current?.(given); });
    return createElement("div", { ref: box, style: { display: "contents" } });
  };
}

/**
 * A React component as a part of a dicra page, with a React root of its own. props is a function: a signal it reads gives the component new
 * props, and React keeps its state. Its errors go to the nearest <Catch>. On a server it writes an empty place.
 */
export function ReactPart<P extends object>(p: { of: ComponentType<P>; props: () => NoInfer<P> }) {
  let box!: HTMLElement, root: Root | undefined;
  const place = jsx("div", { style: "display:contents", ref: (el) => { box = el as HTMLElement; } });
  const failed = signal<{ error: unknown } | null>(null);
  effect(() => {
    const props = p.props();
    root ??= createRoot(box, { onUncaughtError: (error) => { failed.value = { error }; } });
    root.render(createElement(p.of, props));
  });
  effect(() => { if (failed.value) throw failed.value.error; });
  // React may be in the middle of its own work, when this part stands in a dicra part of a React page: it refuses to end a root then
  onCleanup(() => queueMicrotask(() => root?.unmount()));
  return place;
}
