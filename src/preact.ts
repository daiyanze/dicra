/**
 * dicranum's table, filter fields and charts as Preact components. The page needs dicranum's style sheets too, and nothing else of it.
 *
 *   import { DataTable, TextFilter } from "dicranum/preact";
 *
 *   <TextFilter label="Customer" value={name} onChange={setName} />
 *   <DataTable label="Orders" rows={rows} columns={columns} rowKey="id" cells={{ status: (r) => <Status order={r} /> }} />
 *
 * What cells, tools, banner, empty and option give stays in the page's own tree: it has its context, and errors of a dicranum part go to its
 * error boundary. toPreact() makes such a component of any dicranum component; <Slot> in it is a place that Preact fills.
 */
import * as preact from "preact";
import {
  Component,
  createElement,
  Fragment,
  render,
  type ComponentChildren,
  type VNode,
} from "preact";
import { useEffect, useLayoutEffect, useRef, useState } from "preact/hooks";
import type { Child } from "./jsx-runtime";
import type { SelectItem } from "./headless/select";
import { layer } from "./frameworks/hooks";
import * as parts from "./frameworks/parts";
import * as talk from "./frameworks/talk";

/** Gives what is in a portal the contexts of the page around the part. */
class Around extends Component<{ context: object; children?: ComponentChildren }> {
  getChildContext() {
    return this.props.context;
  }
  render() {
    return this.props.children;
  }
}

/** A portal for Preact 10, which has one only in preact/compat. A place keeps its element, so el stays the same. */
class Portal extends Component<{ child: ComponentChildren; el: Element }> {
  componentWillUnmount() {
    render(null, this.props.el);
  }
  render() {
    render(
      createElement(Around, { context: this.context as object }, this.props.child),
      this.props.el,
    );
    return null;
  }
}

// not from preact/compat: loading that changes how Preact writes every element of the page, the order of its attributes too
const createPortal =
  (preact as { createPortal?: (child: ComponentChildren, el: Element) => VNode }).createPortal ??
  ((child: ComponentChildren, el: Element) => createElement(Portal, { child, el }));

/** A dicranum component as a Preact one. It runs once, when Preact puts it on the page, and reads its props as they are then: props.rows in a function follows them. */
export const toPreact = /* @__PURE__ */ layer({
  createElement,
  Fragment,
  createPortal,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
}) as <P extends object>(component: (props: P) => Child) => (props: P) => VNode;

// marked pure: a page that takes one of them does not carry the others
export const DataTable = /* @__PURE__ */ toPreact(parts.DataTable) as <Row>(
  p: DataTableProps<Row>,
) => VNode;
export const PickedBar = /* @__PURE__ */ toPreact(parts.PickedBar) as (p: PickedBarProps) => VNode;
export const TextFilter = /* @__PURE__ */ toPreact(parts.TextFilter),
  NumberRange = /* @__PURE__ */ toPreact(parts.NumberRange),
  DateRange = /* @__PURE__ */ toPreact(parts.DateRange);
export const MultiSelect = /* @__PURE__ */ toPreact(parts.MultiSelect) as <Item extends SelectItem>(
  p: MultiSelectProps<Item>,
) => VNode;
export const Autocomplete = /* @__PURE__ */ toPreact(parts.Autocomplete) as <
  Item extends SelectItem,
>(
  p: AutocompleteProps<Item>,
) => VNode;
export const Chips = /* @__PURE__ */ toPreact(parts.Chips);
export const LineChart = /* @__PURE__ */ toPreact(parts.LineChart) as <Row>(
  p: parts.LineChartProps<Row>,
) => VNode;
export const AreaChart = /* @__PURE__ */ toPreact(parts.AreaChart) as <Row>(
  p: parts.AreaChartProps<Row>,
) => VNode;
export const BarChart = /* @__PURE__ */ toPreact(parts.BarChart) as <Row>(
  p: parts.BarChartProps<Row>,
) => VNode;
export const Sparkline = /* @__PURE__ */ toPreact(parts.Sparkline);

// a talk with a model: what they draw is in shapes/ai.css
export const Chat = /* @__PURE__ */ toPreact(talk.Chat) as (p: ChatProps) => VNode;
export const Message = /* @__PURE__ */ toPreact(talk.Message) as (p: MessageProps) => VNode;
export const Suggestions = /* @__PURE__ */ toPreact(talk.Suggestions);
export const Markdown = /* @__PURE__ */ toPreact(talk.Markdown) as (p: MarkdownProps) => VNode;
export const CodeBlock = /* @__PURE__ */ toPreact(talk.CodeBlock) as (p: CodeBlockProps) => VNode;
export const Sources = /* @__PURE__ */ toPreact(talk.Sources);
export const Composer = /* @__PURE__ */ toPreact(talk.Composer) as (p: ComposerProps) => VNode;
export const Thinking = /* @__PURE__ */ toPreact(talk.Thinking);
export const ToolCall = /* @__PURE__ */ toPreact(talk.ToolCall) as (p: ToolCallProps) => VNode;
export const Approval = /* @__PURE__ */ toPreact(talk.Approval) as (p: ApprovalProps) => VNode;

export { toolState } from "./frameworks/talk";
export { Slot } from "./frameworks/core";
export type DataTableProps<Row> = parts.DataTableProps<Row, ComponentChildren>;
export type MultiSelectProps<Item extends SelectItem = SelectItem> = parts.MultiSelectProps<
  Item,
  ComponentChildren
>;
export type AutocompleteProps<Item extends SelectItem = SelectItem> = parts.AutocompleteProps<
  Item,
  ComponentChildren
>;
export type PickedBarProps = parts.PickedBarProps<ComponentChildren>;
export type ChatProps = talk.ChatProps<ComponentChildren>;
export type MessageProps = talk.MessageProps<ComponentChildren>;
export type MarkdownProps = talk.MarkdownProps<ComponentChildren>;
export type CodeBlockProps = talk.CodeBlockProps<ComponentChildren>;
export type ComposerProps = talk.ComposerProps<ComponentChildren>;
export type ToolCallProps = talk.ToolCallProps<ComponentChildren>;
export type ApprovalProps = talk.ApprovalProps<ComponentChildren>;
export type {
  SourceItem,
  SourcesProps,
  Suggestion,
  SuggestionsProps,
  ThinkingProps,
  ToolState,
} from "./frameworks/talk";
export type {
  AreaChartProps,
  BarChartProps,
  ChipsProps,
  DateRangeProps,
  LineChartProps,
  NumberRangeProps,
  SparklineProps,
  TableColumn,
  TextFilterProps,
} from "./frameworks/parts";
export type { Filter, Sort } from "./data/view";
