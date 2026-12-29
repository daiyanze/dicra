/** The same page in Vue. The template is compiled in the browser here (build.ts takes the Vue that can); a .vue file has the same one. */
import "dicranum/filters";
import {
  computed,
  createApp,
  createSSRApp,
  defineComponent,
  inject,
  onErrorCaptured,
  provide,
  ref,
  type Ref,
} from "vue";
import type { Filter } from "dicranum";
import { DataTable, LineChart, MultiSelect, NumberRange, TextFilter, toVue } from "dicranum/vue";
import {
  byId,
  columns,
  filtered,
  Fragile,
  months,
  oldest,
  open,
  series,
  start,
  statuses,
  type Order,
} from "../sample";

const Broken = toVue(Fragile, { props: { broken: Boolean } });
const Boundary = defineComponent({
  setup() {
    const said = ref("");
    onErrorCaptured((e) => {
      said.value = (e as Error).message;
      return false;
    });
    return { said };
  },
  template: `<template v-if="said">{{ said }}</template><slot v-else />`,
});
const Status = defineComponent({
  props: ["order"],
  emits: ["ship"],
  setup: () => ({ mood: inject<Ref<string>>("mood"), n: ref(0) }),
  template: `<button type="button" :data-mood="mood" @click="n++; $emit('ship')">{{ order.status }}{{ n ? " ×" + n : "" }}</button>`,
});

export const App = defineComponent({
  components: {
    DataTable,
    LineChart,
    TextFilter,
    NumberRange,
    MultiSelect,
    Status,
    Broken,
    Boundary,
  },
  setup() {
    const rows = ref(start()),
      name = ref<Filter>({}),
      total = ref<Filter>({}),
      status = ref<Filter>({}),
      picked = ref<Order[]>([]),
      mood = ref("calm"),
      shipped = ref(0),
      shown = ref(true),
      broken = ref(false);
    provide("mood", mood);
    const visible = computed(() => filtered(rows.value, name.value, total.value, status.value)),
      sales = computed(() => months(visible.value));
    // in place, as Vue code does it
    const add = () => {
        rows.value.unshift({ ...rows.value[0], id: 0, customer: "New customer", status: "open" });
      },
      change = () => {
        rows.value.find((r) => r.id === 1)!.customer = "Changed";
      };
    const clear = () => {
      name.value = {};
      total.value = {};
      status.value = {};
    };
    return {
      rows,
      name,
      total,
      status,
      picked,
      mood,
      shipped,
      shown,
      broken,
      visible,
      sales,
      add,
      change,
      clear,
      byId,
      columns,
      oldest,
      open,
      series,
      statuses,
    };
  },
  template: `
    <h1>Vue</h1>
    <div class="bar">
      <button type="button" @click="add">Add</button> <button type="button" @click="change">Change</button> <button type="button" @click="clear">Clear</button>
      <button type="button" @click="mood = 'glad'">Mood</button> <button type="button" @click="shown = !shown">Toggle</button> <button type="button" @click="broken = true">Break</button>
      <output id="said">{{ visible.length }} orders, {{ picked.length }} picked, {{ shipped }} pressed</output> <output id="broken"><Boundary><Broken :broken="broken" /></Boundary></output>
    </div>
    <template v-if="shown">
      <div class="bar"><TextFilter label="Customer" v-model="name" /><NumberRange label="Total" v-model="total" /><MultiSelect label="Status" :items="statuses" v-model="status" /></div>
      <LineChart label="Sales a month" :data="sales" x="month" :series="series" :height="160" />
      <DataTable label="Orders" :rows="visible" :columns="columns" :row-key="byId" :sort="oldest" :size="8" :expand="open" select @select="picked = $event">
        <template #cell-status="row"><Status :order="row" @ship="shipped++" /></template>
        <template #detail="row"><p class="note">{{ row.customer }}: {{ row.note || "no note" }}, {{ mood }} <input aria-label="Reply" /></p></template>
      </DataTable>
    </template>`,
});
if (typeof document !== "undefined")
  (document.getElementById("app")!.firstChild ? createSSRApp : createApp)(App).mount("#app");
