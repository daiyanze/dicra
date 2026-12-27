/** dicra's parts as Vue components: props, @events, v-model and slots. */
import { defineComponent, h, isProxy, onBeforeUnmount, onMounted, shallowRef, Teleport, toRaw, triggerRef, watch, type VNode } from "vue";
import type { Child, Filter } from "dicra";
import { copier, mountPart, type Part } from "../../src/frameworks/core";
import { DataTable as T, LineChart as L, MultiSelect as C, NumberRange as R, TextFilter as X, type DataTableProps, type LineChartProps as LineProps, type MultiSelectProps as ChoiceProps, type NumberRangeProps as RangeProps, type TextFilterProps as TextProps } from "../../src/frameworks/parts";

const big = (s: string) => s[0].toUpperCase() + s.slice(1);

/**
 * A dicra component as a Vue one. Vue has to be told the names: props with their types, emits ("select" is the component's onSelect). model:
 * v-model is value and onChange. A slot #cell-status is cells.status.
 */
export function toVue(component: (props: never) => Child, o: { props: Record<string, unknown>; emits?: string[]; model?: true }) {
  return defineComponent({
    props: { ...o.props, ...(o.model ? { modelValue: Object } : {}) } as Record<string, null>,
    emits: [...(o.emits ?? []), ...(o.model ? ["update:modelValue"] : [])],
    setup(props, { emit, slots }) {
      const box = shallowRef<HTMLElement>(), part = shallowRef<Part<object>>(), failed = shallowRef<{ error: unknown }>(), copy = copier();
      const fixed: Record<string, unknown> = {};
      for (const e of o.emits ?? []) fixed[`on${big(e)}`] = (...args: unknown[]) => emit(e, ...args);
      if (o.model) fixed.onChange = (v: unknown) => emit("update:modelValue", v);
      const cells = Object.keys(slots).filter((k) => k.startsWith("cell-"));
      if (cells.length) fixed.cells = Object.fromEntries(cells.map((k) => [k.slice(5), (row: unknown) => slots[k]?.(row)]));
      /** Read here, so that Vue follows them: also a row changed in place. */
      const now = () => {
        const out = { ...fixed };
        for (const [k, v] of Object.entries(props)) if (v !== undefined) out[k === "modelValue" ? "value" : k] = Array.isArray(v) && (isProxy(v) || isProxy((v as unknown[])[0])) ? copy(v) : toRaw(v);
        return out;
      };
      onMounted(() => { part.value = mountPart<object>(box.value!, component as never, now(), { changed: () => triggerRef(part), failed: (error) => { failed.value = { error }; } }); });
      watch(now, (next) => part.value?.set(next), { flush: "post" });
      onBeforeUnmount(() => part.value?.stop());
      return () => {
        if (failed.value) throw failed.value.error;
        return [h("div", { ref: box, style: "display:contents" }), ...[...(part.value?.places.values() ?? [])].map((p) => h(Teleport, { key: p.key, to: p.el }, p.of(p.args as never) as VNode[]))];
      };
    },
  });
}

type Off<P, K extends string> = Omit<P, K>;
/** A Vue component whose props are P, for templates and TSX. */
type Vue<P, S = object> = new () => { $props: P; $slots: S };
type Model<P> = Off<P, "value" | "onChange"> & { modelValue?: Filter; "onUpdate:modelValue"?: (v: Filter) => void };

// marked pure: a page that takes one of them does not carry the others
export const Table = /* @__PURE__ */ toVue(T, { props: { label: String, rows: Array, columns: Array, rowKey: Function, sort: Object, size: Number, select: Boolean }, emits: ["select"] }) as unknown as
  new <Row>(p: Off<DataTableProps<Row>, "cells">) => { $props: Off<DataTableProps<Row>, "cells">; $slots: { [cell: `cell-${string}`]: (row: Row) => unknown } };
export const Line = /* @__PURE__ */ toVue(L, { props: { label: String, hideLabel: Boolean, data: Array, x: [String, Function], xName: String, series: Array, height: Number, format: Function, xLabel: Function, words: Object } }) as unknown as
  new <Row>(p: LineProps<Row>) => { $props: LineProps<Row> };
export const Text = /* @__PURE__ */ toVue(X, { props: { label: String, placeholder: String }, model: true }) as unknown as Vue<Model<TextProps>>;
export const Range = /* @__PURE__ */ toVue(R, { props: { label: String }, model: true }) as unknown as Vue<Model<RangeProps>>;
export const Choice = /* @__PURE__ */ toVue(C, { props: { label: String, items: Array }, model: true }) as unknown as Vue<Model<ChoiceProps>>;
