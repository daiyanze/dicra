<script setup lang="ts">
import { computed, ref } from "vue";
import { DataTable, LineChart, MultiSelect, TextFilter, type Filter, type TableColumn } from "dicranum/vue";
import Sales from "./uses/charts.vue";
import LateOrders from "./uses/agent.vue";
import Ask from "./uses/chat.vue";
import FindOrders from "./uses/filters.vue";
import Orders from "./uses/table.vue";
import OrdersByState from "./uses/extras.vue";
import { late, months, orders as sampleOrders } from "../../shared/uses";

interface Order { id: number; customer: string; total: number; day: string; paid: boolean }
const orders = ref<Order[]>([
  { id: 1, customer: "Ada", total: 40, day: "2026-12-01", paid: true },
  { id: 2, customer: "Bo", total: 25.5, day: "2026-12-02", paid: false },
]);
const columns: TableColumn<Order>[] = [
  { key: "customer", label: "Customer" },
  { key: "total", label: "Total", align: "end", cell: (r) => `$${r.total.toFixed(2)}` },
  { key: "paid", label: "Paid" },
];
const name = ref<Filter>({}), kind = ref<Filter>({}), picked = ref<Order[]>([]), open = ref<(string | number)[]>([1]);
const rows = computed(() => orders.value.filter((r) => r.customer.toLowerCase().includes((name.value.text ?? "").toLowerCase())));
</script>

<template>
  <TextFilter label="Name" v-model="name" />
  <MultiSelect label="Kind" v-model="kind" :items="[{ value: 'a', label: 'First' }]"><template #option="item"><i>{{ item.label.toUpperCase() }}</i></template></MultiSelect>
  <LineChart label="Sales a day" :data="rows" x="day" :series="[{ key: 'total', label: 'Sales' }]" />
  <DataTable label="Orders" :rows="rows" :columns="columns" :row-key="(r) => r.id" select v-model:selected="picked" v-model:expanded="open" :expand="{ one: true, label: (r) => `Day of order ${r.id}` }">
    <template #detail="row"><p>{{ row.day }}</p></template>
    <template #cell-paid="row"><strong>{{ row.paid ? "paid in full" : "open" }}</strong></template>
    <template v-if="picked.length" #tools>{{ picked[0].customer }}</template>
  </DataTable>
  <Orders :orders="sampleOrders" /><OrdersByState :orders="sampleOrders" /><FindOrders :orders="sampleOrders" /><Sales :months="months" :loading="false" /><Ask /><LateOrders :answer="late" />
</template>
