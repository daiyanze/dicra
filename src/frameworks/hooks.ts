/** The layer that React and Preact share: they differ only in where these functions come from. */
import type { Child } from "../jsx-runtime";
import { write } from "#html";
import { focuser, mountPart, writePart, type Part } from "./core";

/* eslint-disable-next-line @typescript-eslint/no-explicit-any -- each framework's own types stand in react.ts and preact.ts */
type Any = any;
export interface Hooks {
  createElement: (type: Any, props: Any, ...children: Any[]) => Any;
  Fragment: Any;
  createPortal: (child: Any, el: Any) => Any;
  /** React's: with it a part takes a ref. */
  forwardRef?: (draw: (props: Any, ref: Any) => Any) => Any;
  useImperativeHandle?: (ref: Any, make: () => Any, on: unknown[]) => void;
  useEffect: (run: () => void | (() => void), on: unknown[]) => void;
  useLayoutEffect: (run: () => void | (() => void), on: unknown[]) => void;
  useRef: <T>(first: T) => { current: T };
  useState: <T>(first: T) => [T, (next: T | ((was: T) => T)) => void];
}

/** What is in the element is dicranum's: this one object says so at every render, and leaves the server's HTML where it is. */
const KEEP = { __html: "" };

/** reuse: see Host in core.ts. */
export function layer({
  createElement: h,
  Fragment,
  createPortal,
  forwardRef,
  useImperativeHandle,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  reuse,
}: Hooks & { reuse?: boolean }) {
  return <P extends object>(component: (props: P) => Child) => {
    function DicranumPart(given: P, ref?: Any): Any {
      const box = useRef<HTMLElement | null>(null),
        part = useRef<Part<P> | null>(null),
        set = useRef<P | null>(null),
        [, draw] = useState(0),
        [failed, fail] = useState<{ error: unknown } | null>(null);
      useImperativeHandle?.(ref, () => focuser(() => box.current), []);
      if (failed) throw failed.error;
      // on a server React 18 warns of the other one, and neither runs
      const server = typeof document === "undefined",
        useDrawn = server ? useEffect : useLayoutEffect;
      useDrawn(() => {
        const now = (part.current = mountPart(box.current!, component, given, {
          changed: () => draw((n) => n + 1),
          failed: (error) => fail({ error }),
          reuse,
        }));
        return () => {
          part.current = null;
          now.stop();
        };
        // once: what changes comes in by the effect below
      }, []);
      // given is the same object when only the places changed
      useDrawn(() => {
        const now = part.current;
        if (!now) return;
        now.set(given);
        set.current = given;
        if (now.places.size) draw((n) => n + 1);
      }, [given]);
      return h(
        Fragment,
        null,
        h("div", {
          ref: box,
          className: "ui-part",
          suppressHydrationWarning: true,
          dangerouslySetInnerHTML:
            server && write ? { __html: writePart(component, given, write) } : KEEP,
        }),
        [...(part.current?.places.values() ?? [])].map((p) => {
          // the same piece again for a place that did not change: the framework then passes it by
          if (!p.drew || p.drew.given !== set.current)
            p.drew = {
              given: set.current,
              piece: h(
                Fragment,
                { key: p.key },
                createPortal(h(Fragment, { key: p.turn }, p.of(p.args as never)), p.el),
              ),
            };
          return p.drew.piece;
        }),
      );
    }
    return forwardRef ? forwardRef(DicranumPart) : DicranumPart;
  };
}
