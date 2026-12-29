/**
 * dicranum's table, filter fields and charts as Vue components: props, @events, v-model and slots. The page needs dicranum's style sheets too, and nothing else of it.
 *
 *   import { DataTable, TextFilter } from "dicranum/vue";
 *
 *   <TextFilter label="Customer" v-model="name" />
 *   <DataTable label="Orders" :rows="rows" :columns="columns" row-key="id" @select="picked = $event">
 *     <template #cell-status="row"><Status :order="row" /></template>
 *   </DataTable>
 *
 * Slots (#cell-<column>, #detail, #tools, #banner, #empty, #option) stay in the page's own tree: they have what it provides, and errors of a dicranum part go to its
 * onErrorCaptured. toVue() makes such a component of any dicranum component; <Slot> in it is a place that Vue fills.
 */
import {
  defineComponent,
  Fragment,
  getCurrentInstance,
  h,
  isProxy,
  onBeforeUnmount,
  onMounted,
  onUpdated,
  shallowRef,
  Teleport,
  triggerRef,
  watch,
  type VNode,
} from "vue";
import type { Child } from "./jsx-runtime";
import type { Filter } from "./data/view";
import type { SelectItem } from "./headless/select";
import { write } from "#html";
import { copier, focuser, mountPart, writePart, type Part } from "./frameworks/core";
import * as parts from "./frameworks/parts";
import * as talk from "./frameworks/talk";

const big = (s: string) => s[0].toUpperCase() + s.slice(1);
/** A switch that is not given is undefined, as the component's default wants it, and not false. */
const flag = { type: Boolean, default: undefined };

/** What Vue has to be told of a component. */
export interface VueOptions {
  /** Its props with their types, as defineComponent takes them. */
  props: Record<string, unknown>;
  /** "select" is the component's onSelect. */
  emits?: readonly string[];
  /** Those the component must know of: it gets onClear only when the page listens. */
  asks?: readonly string[];
  /** The component's prop for v-model, with onChange. */
  model?: string;
  /** Props that are v-model:x, and the event that tells of them: { selected: "select" }. */
  models?: Record<string, string>;
  /** Slots that are props of the same name, the default one is children. #cell-status is always cells.status, and #draw-chart draw.chart. */
  slots?: readonly string[];
}

/** A dicranum component as a Vue one. It runs once, when Vue puts it on the page, and reads its props as they are then: props.rows in a function follows them. */
export function toVue(component: (props: never) => Child, o: VueOptions) {
  const { model, models = {}, emits = [], asks = [], slots: named = [] } = o;
  return defineComponent({
    inheritAttrs: false,
    props: { ...o.props, ...(model ? { modelValue: null } : {}) } as Record<string, null>,
    emits: [
      ...emits,
      ...asks,
      ...(model ? ["update:modelValue"] : []),
      ...Object.keys(models).map((k) => `update:${k}`),
    ],
    setup(props, { emit, expose, slots }) {
      const box = shallowRef<HTMLElement>(),
        part = shallowRef<Part<object>>(),
        failed = shallowRef<{ error: unknown }>(),
        copy = copier();
      expose(focuser(() => box.value));
      const handlers: Record<string, unknown> = {},
        listens = getCurrentInstance()?.vnode.props;
      for (const e of [...emits, ...asks.filter((e) => listens?.[`on${big(e)}`])]) {
        const also = Object.keys(models).find((k) => models[k] === e);
        handlers[`on${big(e)}`] = (...args: unknown[]) => {
          if (also) emit(`update:${also}`, ...args);
          emit(e, ...args);
        };
      }
      // a copy: the page may change it in place, and the part would not see that its own had changed
      if (model) handlers.onChange = (v: unknown) => emit("update:modelValue", structuredClone(v));

      /** What is read here Vue follows: also a row or a filter changed in place. */
      const snap = (v: unknown): unknown =>
        Array.isArray(v)
          ? isProxy(v) || isProxy(v[0])
            ? copy(v, !!props.tree)
            : v
          : isProxy(v)
            ? Object.fromEntries(
                Object.entries(v as object).map(([k, x]) => [
                  k,
                  Array.isArray(x) ? [...(x as unknown[])] : snap(x),
                ]),
              )
            : v;
      let filled = "";
      const names = () => Object.keys(slots).sort().join();
      const now = () => {
        const out = { ...handlers };
        for (const [k, v] of Object.entries(props))
          if (v !== undefined)
            // Vue calls aria-invalid ariaInvalid
            out[
              k === "modelValue"
                ? model!
                : k.replace(/^aria[A-Z].*/, (s) => `aria-${s.slice(4).toLowerCase()}`)
            ] = snap(v);
        filled = names();
        for (const [begins, prop] of [
          ["cell-", "cells"],
          ["draw-", "draw"],
        ]) {
          const own = Object.keys(slots).filter((k) => k.startsWith(begins));
          if (own.length)
            out[prop] = Object.fromEntries(
              own.map((k) => [k.slice(5), (of: unknown) => slots[k]?.(of)]),
            );
        }
        for (const k of named)
          if (slots[k]) out[k === "default" ? "children" : k] = (of: unknown) => slots[k]?.(of);
        return out;
      };
      onMounted(() => {
        part.value = mountPart<object>(box.value!, component as never, now(), {
          changed: () => triggerRef(part),
          failed: (error) => {
            failed.value = { error };
          },
        });
      });
      watch(now, (next) => part.value?.set(next), { flush: "post" });
      // a slot under v-if came or went: Vue tells of it only by drawing again
      onUpdated(() => {
        if (names() !== filled) part.value?.set(now());
      });
      onBeforeUnmount(() => part.value?.stop());
      return () => {
        if (failed.value) throw failed.value.error;
        const html =
          typeof document === "undefined" && write
            ? { innerHTML: writePart(component as never, now(), write) }
            : {};
        return [
          h("div", { ref: box, class: "ui-part", ...html }),
          ...[...(part.value?.places.values() ?? [])].map((p) => {
            const drew = p.of(p.args as never) as VNode | VNode[];
            return h(Teleport, { key: p.key, to: p.el }, [
              h(Fragment, { key: p.turn }, Array.isArray(drew) ? drew : [drew]),
            ]);
          }),
        ];
      };
    },
  });
}

/** A Vue component for templates and TSX: its props with the listeners, and its slots. */
type Vue<P, S = object> = new (props: P) => { $props: P; $slots: S };
type Model<P, V = Filter> = Omit<P, "value" | "onChange"> & {
  modelValue?: V | null;
  "onUpdate:modelValue"?: (value: V) => void;
};

export type DataTableProps<Row> = parts.TableSettings<Row> &
  parts.TableRows<Row> & {
    "onUpdate:selected"?: (rows: Row[]) => void;
    "onUpdate:expanded"?: (keys: (string | number)[]) => void;
    "onUpdate:branches"?: (keys: (string | number)[]) => void;
  };
export interface DataTableSlots<Row> {
  [cell: `cell-${string}`]: (row: Row) => unknown;
  /** What is under a row once it is opened: each row gets a button. */
  detail?: (row: Row) => unknown;
  /** Beside the Columns menu, over the table. */
  tools?: () => unknown;
  /** A row over the others that is none of them. */
  banner?: () => unknown;
  /** What to say when there are no rows at all. */
  empty?: () => unknown;
}
export type TextFilterProps = Model<parts.TextFilterProps>;
export type NumberRangeProps = Model<parts.NumberRangeProps>;
export type DateRangeProps = Model<parts.DateRangeProps>;
type Choices<Item extends SelectItem> = parts.ChoiceSettings & parts.ChoiceItems<Item>;
export type MultiSelectProps<Item extends SelectItem = SelectItem> = NumberRangeProps &
  Choices<Item> & {
    /** One at a time. */ one?: boolean;
  };
export type AutocompleteProps<Item extends SelectItem = SelectItem> = Model<
  parts.FieldProps<string>,
  string
> &
  Choices<Item> & {
    /** Any text will do, the options are suggestions. */ free?: boolean;
  };
export interface OptionSlots<Item> {
  /** What an option shows: its label. */ option?: (item: Item) => unknown;
}

/** Props of several. A call marked pure, and not {...a}: a bundler keeps that, and with it a part nobody uses. */
const and = <A extends object, B extends object>(a: A, b: B): A & B => ({ ...a, ...b });
const word = { type: [Boolean, String], default: undefined };
const FIELD = {
    label: String,
    hideLabel: flag,
    id: String,
    words: Object,
    disabled: flag,
    "aria-invalid": word,
    "aria-required": word,
    "aria-describedby": String,
  },
  CHOICE = /* @__PURE__ */ and(FIELD, {
    items: Array,
    search: Function,
    placeholder: String,
    limit: Number,
    pause: Number,
  });
const CHART = {
  label: String,
  hideLabel: flag,
  data: Array,
  x: [String, Function],
  xName: String,
  series: Array,
  height: Number,
  format: Function,
  xLabel: Function,
  busy: flag,
  words: Object,
};

// marked pure: a page that takes one of them does not carry the others
export const DataTable = /* @__PURE__ */ toVue(parts.DataTable, {
  props: {
    label: String,
    rows: Array,
    source: Function,
    version: [String, Number],
    columns: Array,
    rowKey: [String, Function],
    sort: Object,
    size: Number,
    sizes: Array,
    url: { type: [Boolean, String], default: undefined },
    select: { type: [Boolean, Object], default: undefined },
    selected: Array,
    expand: Object,
    expanded: Array,
    tree: Object,
    branches: Array,
    groupBy: Object,
    extras: Array,
    at: Object,
    pause: Number,
    chooser: flag,
    chips: flag,
    filters: String,
    pinFirst: flag,
    narrow: String,
    virtual: Object,
    words: Object,
  },
  emits: ["select", "expand", "branch"],
  models: { selected: "select", expanded: "expand", branches: "branch" },
  slots: ["detail", "tools", "banner", "empty"],
}) as unknown as new <Row>(
  props: DataTableProps<Row>,
) => { $props: DataTableProps<Row>; $slots: DataTableSlots<Row> };
export type PickedBarProps = Omit<parts.PickedBarProps, "children">;
export const PickedBar = /* @__PURE__ */ toVue(parts.PickedBar, {
  props: { count: Number, words: Object },
  emits: ["clear"],
  slots: ["default"],
}) as unknown as Vue<PickedBarProps, { default?: () => unknown }>;
export const TextFilter = /* @__PURE__ */ toVue(parts.TextFilter, {
  props: /* @__PURE__ */ and(FIELD, { placeholder: String }),
  emits: ["blur"],
  model: "value",
}) as unknown as Vue<TextFilterProps>;
export const NumberRange = /* @__PURE__ */ toVue(parts.NumberRange, {
  props: FIELD,
  emits: ["blur"],
  model: "value",
}) as unknown as Vue<NumberRangeProps>;
export const DateRange = /* @__PURE__ */ toVue(parts.DateRange, {
  props: /* @__PURE__ */ and(FIELD, { min: String, max: String }),
  emits: ["blur"],
  model: "value",
}) as unknown as Vue<DateRangeProps>;
export const MultiSelect = /* @__PURE__ */ toVue(parts.MultiSelect, {
  props: /* @__PURE__ */ and(CHOICE, { one: flag }),
  emits: ["blur"],
  model: "value",
  slots: ["option"],
}) as unknown as new <Item extends SelectItem>(
  props: MultiSelectProps<Item>,
) => { $props: MultiSelectProps<Item>; $slots: OptionSlots<Item> };
export const Autocomplete = /* @__PURE__ */ toVue(parts.Autocomplete, {
  props: /* @__PURE__ */ and(CHOICE, { free: flag }),
  emits: ["blur"],
  model: "value",
  slots: ["option"],
}) as unknown as new <Item extends SelectItem>(
  props: AutocompleteProps<Item>,
) => { $props: AutocompleteProps<Item>; $slots: OptionSlots<Item> };
export const Chips = /* @__PURE__ */ toVue(parts.Chips, {
  props: { label: String, items: Array, words: Object },
  emits: ["remove"],
  asks: ["clear"],
}) as unknown as Vue<parts.ChipsProps>;
export const LineChart = /* @__PURE__ */ toVue(parts.LineChart, {
  props: /* @__PURE__ */ and(CHART, { smooth: flag, fit: flag }),
}) as unknown as new <Row>(
  props: parts.LineChartProps<Row>,
) => { $props: parts.LineChartProps<Row> };
export const AreaChart = /* @__PURE__ */ toVue(parts.AreaChart, {
  props: /* @__PURE__ */ and(CHART, { smooth: flag, stacked: flag }),
}) as unknown as new <Row>(
  props: parts.AreaChartProps<Row>,
) => { $props: parts.AreaChartProps<Row> };
export const BarChart = /* @__PURE__ */ toVue(parts.BarChart, {
  props: /* @__PURE__ */ and(CHART, { stacked: flag, across: flag }),
}) as unknown as new <Row>(
  props: parts.BarChartProps<Row>,
) => { $props: parts.BarChartProps<Row> };
export const Sparkline = /* @__PURE__ */ toVue(parts.Sparkline, {
  props: {
    label: String,
    values: Array,
    area: flag,
    smooth: flag,
    color: Number,
    format: Function,
    words: Object,
  },
}) as unknown as Vue<parts.SparklineProps>;

// a talk with a model: what they draw is in shapes/ai.css
interface Inner {
  default?: () => unknown;
}
/** What the page draws comes in slots, and what it is told in events. */
type Said<P, Slots extends string = never> = Omit<P, Slots | "children">;
export type ComposerProps = Said<Model<talk.ComposerProps, string>, "tools">;
export const Chat = /* @__PURE__ */ toVue(talk.Chat, {
  props: { label: String, words: Object },
  slots: ["default", "foot"],
}) as unknown as Vue<Said<talk.ChatProps, "foot">, Inner & { foot?: () => unknown }>;
export const Message = /* @__PURE__ */ toVue(talk.Message, {
  props: {
    from: String,
    name: String,
    live: flag,
    copy: String,
    error: String,
    words: Object,
  },
  asks: ["retry"],
  slots: ["default", "avatar", "actions"],
}) as unknown as Vue<
  Said<talk.MessageProps, "avatar" | "actions">,
  Inner & { avatar?: () => unknown; actions?: () => unknown }
>;
export const Suggestions = /* @__PURE__ */ toVue(talk.Suggestions, {
  props: { label: String, hideLabel: flag, items: Array },
  emits: ["pick"],
}) as unknown as Vue<talk.SuggestionsProps>;
export const Markdown = /* @__PURE__ */ toVue(talk.Markdown, {
  props: { text: String, live: flag, sources: Array, words: Object },
}) as unknown as Vue<
  Said<talk.MarkdownProps, "draw">,
  { [lang: `draw-${string}`]: (code: string) => unknown }
>;
export const CodeBlock = /* @__PURE__ */ toVue(talk.CodeBlock, {
  props: {
    code: String,
    lang: String,
    name: String,
    numbers: { type: [Boolean, Number], default: undefined },
    marks: Array,
    wrap: flag,
    words: Object,
  },
  slots: ["actions"],
}) as unknown as Vue<Said<talk.CodeBlockProps, "actions">, { actions?: () => unknown }>;
export const Sources = /* @__PURE__ */ toVue(talk.Sources, {
  props: { items: Array, open: flag, words: Object },
}) as unknown as Vue<talk.SourcesProps>;
export const Composer = /* @__PURE__ */ toVue(talk.Composer, {
  props: {
    label: String,
    placeholder: String,
    busy: flag,
    disabled: flag,
    attach: { type: [Boolean, Object], default: undefined },
    words: Object,
  },
  emits: ["send"],
  asks: ["stop"],
  model: "value",
  slots: ["tools"],
}) as unknown as Vue<ComposerProps, { tools?: () => unknown }>;
export const Thinking = /* @__PURE__ */ toVue(talk.Thinking, {
  props: { text: String, live: flag, seconds: Number, open: flag, words: Object },
}) as unknown as Vue<talk.ThinkingProps>;
export const ToolCall = /* @__PURE__ */ toVue(talk.ToolCall, {
  props: {
    label: String,
    state: String,
    note: String,
    input: null,
    output: null,
    error: String,
    open: flag,
    words: Object,
  },
  slots: ["default"],
}) as unknown as Vue<Said<talk.ToolCallProps>, Inner>;
export const Approval = /* @__PURE__ */ toVue(talk.Approval, {
  props: {
    title: String,
    yes: String,
    no: String,
    danger: flag,
    answer: { type: Boolean, default: undefined },
    words: Object,
  },
  emits: ["answer"],
  slots: ["default"],
}) as unknown as Vue<Said<talk.ApprovalProps>, Inner>;

export { toolState } from "./frameworks/talk";
export { Slot } from "./frameworks/core";
export type {
  ApprovalProps,
  ChatProps,
  CodeBlockProps,
  MarkdownProps,
  MessageProps,
  SourceItem,
  SourcesProps,
  Suggestion,
  SuggestionsProps,
  ThinkingProps,
  ToolCallProps,
  ToolState,
} from "./frameworks/talk";
export type {
  AreaChartProps,
  BarChartProps,
  ChipsProps,
  LineChartProps,
  SparklineProps,
  TableColumn,
} from "./frameworks/parts";
export type { Filter, Sort } from "./data/view";
