/** dicra's parts as React components. */
import { createElement, Fragment, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import type { Child } from "dicra";
import { mountPart, type Part } from "./core";
import { Choice as C, Line as L, Range as R, Table as T, Text as X, type ChoiceProps, type LineProps, type RangeProps, type TableProps, type TextProps } from "./parts";

/** A dicra component as a React one. It runs once, when React puts it on the page; its errors go to React's error boundary. */
export function toReact<P extends object>(component: (props: P) => Child): (props: P) => ReactNode {
  return function DicraPart(given: P) {
    const box = useRef<HTMLDivElement>(null), part = useRef<Part<P> | null>(null), [, draw] = useState(0), [failed, fail] = useState<{ error: unknown } | null>(null);
    if (failed) throw failed.error;
    useLayoutEffect(() => {
      const changed = () => draw((n) => n + 1);
      const now = (part.current = mountPart(box.current!, component, given, { changed, failed: (error) => fail({ error }) }));
      return () => { part.current = null; now.stop(); };
      // once: what changes comes in by the effect below
    }, []);
    // given is the same object when only the places changed
    useLayoutEffect(() => { const now = part.current; if (!now) return; now.set(given); if (now.places.size) draw((n) => n + 1); }, [given]);
    return createElement(Fragment, null, createElement("div", { ref: box, style: { display: "contents" } }),
      [...(part.current?.places.values() ?? [])].map((p) => createPortal(p.of(p.args as never) as ReactNode, p.el, String(p.key))));
  };
}

// marked pure: a page that takes one of them does not carry the others
export const Table = /* @__PURE__ */ toReact(T) as <Row>(p: TableProps<Row, ReactNode>) => ReactNode;
export const Line = /* @__PURE__ */ toReact(L) as <Row>(p: LineProps<Row>) => ReactNode;
export const Text = /* @__PURE__ */ toReact<TextProps>(X), Range = /* @__PURE__ */ toReact<RangeProps>(R), Choice = /* @__PURE__ */ toReact<ChoiceProps>(C);
