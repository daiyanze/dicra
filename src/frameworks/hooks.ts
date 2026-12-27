/** The layer that React and Preact share: they differ only in where these functions come from. */
import type { Child } from "../jsx-runtime";
import { mountPart, type Part } from "./core";

/* eslint-disable-next-line @typescript-eslint/no-explicit-any -- each framework's own types stand in react.ts and preact.ts */
type Any = any;
export interface Hooks {
  createElement: (type: Any, props: Any, ...children: Any[]) => Any;
  Fragment: Any;
  createPortal: (child: Any, el: Any) => Any;
  useEffect: (run: () => void | (() => void), on: unknown[]) => void;
  useLayoutEffect: (run: () => void | (() => void), on: unknown[]) => void;
  useRef: <T>(first: T) => { current: T };
  useState: <T>(first: T) => [T, (next: T | ((was: T) => T)) => void];
}

export function layer({ createElement: h, Fragment, createPortal, useEffect, useLayoutEffect, useRef, useState }: Hooks) {
  // on a server React 18 warns of the other one, and neither runs
  const useDrawn = typeof document === "undefined" ? useEffect : useLayoutEffect;
  return <P extends object>(component: (props: P) => Child) => function DicraPart(given: P): Any {
    const box = useRef<HTMLElement | null>(null), part = useRef<Part<P> | null>(null), [, draw] = useState(0), [failed, fail] = useState<{ error: unknown } | null>(null);
    if (failed) throw failed.error;
    useDrawn(() => {
      const now = (part.current = mountPart(box.current!, component, given, { changed: () => draw((n) => n + 1), failed: (error) => fail({ error }) }));
      return () => { part.current = null; now.stop(); };
      // once: what changes comes in by the effect below
    }, []);
    // given is the same object when only the places changed
    useDrawn(() => { const now = part.current; if (!now) return; now.set(given); if (now.places.size) draw((n) => n + 1); }, [given]);
    return h(Fragment, null, h("div", { ref: box, style: { display: "contents" } }),
      [...(part.current?.places.values() ?? [])].map((p) => h(Fragment, { key: p.key }, createPortal(h(Fragment, null, p.of(p.args as never)), p.el))));
  };
}
