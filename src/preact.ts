/**
 * dicra's table, filter fields and charts as Preact components. The page needs dicra's style sheets too, and nothing else of it.
 *
 *   import { DataTable, TextFilter } from "dicra/preact";
 *
 *   <TextFilter label="Customer" value={name} onChange={setName} />
 *   <DataTable label="Orders" rows={rows} columns={columns} rowKey={(r) => r.id} cells={{ status: (r) => <Status order={r} /> }} />
 *
 * What cells, tools, banner, empty and option give stays in the page's own tree: it has its context, and errors of a dicra part go to its
 * error boundary. toPreact() makes such a component of any dicra component; <Slot> in it is a place that Preact fills.
 */
import { createElement, Fragment, type ComponentChildren, type VNode } from "preact";
import { createPortal } from "preact/compat";
import { useEffect, useLayoutEffect, useRef, useState } from "preact/hooks";
import type { Child } from "./jsx-runtime";
import type { SelectItem } from "./headless/select";
import { layer } from "./frameworks/hooks";
import * as parts from "./frameworks/parts";

/** A dicra component as a Preact one. It runs once, when Preact puts it on the page, and reads its props as they are then: props.rows in a function follows them. */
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
