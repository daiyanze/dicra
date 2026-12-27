/** dicra's parts as Preact components. */
import { createElement, Fragment, type ComponentChildren, type VNode } from "preact";
import { useLayoutEffect, useRef, useState } from "preact/hooks";
import { createPortal } from "preact/compat";
import type { Child } from "dicra";
import { mountPart, type Part } from "./core";
import { Choice as C, Line as L, Range as R, Table as T, Text as X, type ChoiceProps, type LineProps, type RangeProps, type TableProps, type TextProps } from "./parts";

/** A dicra component as a Preact one. It runs once, when Preact puts it on the page; its errors go to Preact's error boundary. */
export function toPreact<P extends object>(component: (props: P) => Child): (props: P) => VNode {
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
      [...(part.current?.places.values() ?? [])].map((p) => createElement(Fragment, { key: p.key }, createPortal(createElement(Fragment, null, p.of(p.args as never) as ComponentChildren), p.el))));
  };
}

// marked pure: a page that takes one of them does not carry the others
export const Table = /* @__PURE__ */ toPreact(T) as <Row>(p: TableProps<Row, ComponentChildren>) => VNode;
export const Line = /* @__PURE__ */ toPreact(L) as <Row>(p: LineProps<Row>) => VNode;
export const Text = /* @__PURE__ */ toPreact<TextProps>(X), Range = /* @__PURE__ */ toPreact<RangeProps>(R), Choice = /* @__PURE__ */ toPreact<ChoiceProps>(C);
