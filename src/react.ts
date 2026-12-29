"use client";
/**
 * dicranum's table, filter fields and charts as React components. The page needs dicranum's style sheets too, and nothing else of it.
 *
 *   import { DataTable, TextFilter } from "dicranum/react";
 *
 *   <TextFilter label="Customer" value={name} onChange={setName} />
 *   <DataTable label="Orders" rows={rows} columns={columns} rowKey="id" cells={{ status: (r) => <Status order={r} /> }} />
 *
 * What cells, tools, banner, empty and option give stays in the page's own tree: it has its context, and errors of a dicranum part go to its
 * error boundary. toReact() makes such a component of any dicranum component; <Slot> in it is a place that React fills.
 */
import {
  createElement,
  forwardRef,
  Fragment,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
  type Ref,
} from "react";
import { createPortal } from "react-dom";
import type { Child } from "./jsx-runtime";
import type { SelectItem } from "./headless/select";
import type { PartHandle } from "./frameworks/core";
import { layer } from "./frameworks/hooks";
import * as parts from "./frameworks/parts";
import * as talk from "./frameworks/talk";

/** A dicranum component as a React one. It runs once, when React puts it on the page, and reads its props as they are then: props.rows in a function follows them. */
export const toReact = /* @__PURE__ */ layer({
  createElement,
  Fragment,
  createPortal,
  forwardRef,
  useImperativeHandle,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  reuse: true,
}) as <P extends object>(
  component: (props: P) => Child,
) => (props: P & { ref?: Ref<PartHandle> }) => ReactNode;

// marked pure: a page that takes one of them does not carry the others
export const DataTable = /* @__PURE__ */ toReact(parts.DataTable) as <Row>(
  p: DataTableProps<Row>,
) => ReactNode;
export const PickedBar = /* @__PURE__ */ toReact(parts.PickedBar) as (
  p: PickedBarProps,
) => ReactNode;
export const TextFilter = /* @__PURE__ */ toReact(parts.TextFilter),
  NumberRange = /* @__PURE__ */ toReact(parts.NumberRange),
  DateRange = /* @__PURE__ */ toReact(parts.DateRange);
export const MultiSelect = /* @__PURE__ */ toReact(parts.MultiSelect) as <Item extends SelectItem>(
  p: MultiSelectProps<Item> & { ref?: Ref<PartHandle> },
) => ReactNode;
export const Autocomplete = /* @__PURE__ */ toReact(parts.Autocomplete) as <
  Item extends SelectItem,
>(
  p: AutocompleteProps<Item> & { ref?: Ref<PartHandle> },
) => ReactNode;
export const Chips = /* @__PURE__ */ toReact(parts.Chips);
export const LineChart = /* @__PURE__ */ toReact(parts.LineChart) as <Row>(
  p: parts.LineChartProps<Row>,
) => ReactNode;
export const AreaChart = /* @__PURE__ */ toReact(parts.AreaChart) as <Row>(
  p: parts.AreaChartProps<Row>,
) => ReactNode;
export const BarChart = /* @__PURE__ */ toReact(parts.BarChart) as <Row>(
  p: parts.BarChartProps<Row>,
) => ReactNode;
export const Sparkline = /* @__PURE__ */ toReact(parts.Sparkline);

// a talk with a model: what they draw is in shapes/ai.css
export const Chat = /* @__PURE__ */ toReact(talk.Chat) as (p: ChatProps) => ReactNode;
export const Message = /* @__PURE__ */ toReact(talk.Message) as (p: MessageProps) => ReactNode;
export const Suggestions = /* @__PURE__ */ toReact(talk.Suggestions);
export const Markdown = /* @__PURE__ */ toReact(talk.Markdown) as (p: MarkdownProps) => ReactNode;
export const CodeBlock = /* @__PURE__ */ toReact(talk.CodeBlock) as (
  p: CodeBlockProps,
) => ReactNode;
export const Sources = /* @__PURE__ */ toReact(talk.Sources);
export const Composer = /* @__PURE__ */ toReact(talk.Composer) as (
  p: ComposerProps & { ref?: Ref<PartHandle> },
) => ReactNode;
export const Thinking = /* @__PURE__ */ toReact(talk.Thinking);
export const ToolCall = /* @__PURE__ */ toReact(talk.ToolCall) as (p: ToolCallProps) => ReactNode;
export const Approval = /* @__PURE__ */ toReact(talk.Approval) as (p: ApprovalProps) => ReactNode;

export { toolState } from "./frameworks/talk";
export { Slot, type PartHandle } from "./frameworks/core";
export type DataTableProps<Row> = parts.DataTableProps<Row, ReactNode>;
export type MultiSelectProps<Item extends SelectItem = SelectItem> = parts.MultiSelectProps<
  Item,
  ReactNode
>;
export type AutocompleteProps<Item extends SelectItem = SelectItem> = parts.AutocompleteProps<
  Item,
  ReactNode
>;
export type PickedBarProps = parts.PickedBarProps<ReactNode>;
export type ChatProps = talk.ChatProps<ReactNode>;
export type MessageProps = talk.MessageProps<ReactNode>;
export type MarkdownProps = talk.MarkdownProps<ReactNode>;
export type CodeBlockProps = talk.CodeBlockProps<ReactNode>;
export type ComposerProps = talk.ComposerProps<ReactNode>;
export type ToolCallProps = talk.ToolCallProps<ReactNode>;
export type ApprovalProps = talk.ApprovalProps<ReactNode>;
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
