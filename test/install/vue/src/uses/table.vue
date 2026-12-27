<script setup lang="ts">
import "dicra/filters";
import { ref } from "vue";
import { DataTable, type TableColumn } from "dicra/vue";

interface Order {
  id: number; customer: string; status: string; total: number;
  lines: string[];
}
defineProps<{ orders: Order[] }>();

const columns: TableColumn<Order>[] = [
  { key: "customer", label: "Customer", filter: "text" },
  { key: "status", label: "State", filter: "choice" },
  { key: "total", label: "Total", align: "end", cell: (r) => `$${r.total}` },
];
const picked = ref<Order[]>([]);
</script>

<template>
  <DataTable
    label="Orders"
    :rows="orders"
    :columns="columns"
    :row-key="(r) => r.id"
    select
    v-model:selected="picked"
  >
    <template #cell-status="row"><strong>{{ row.status }}</strong></template>
    <template #detail="row"><ul><li v-for="l in row.lines" :key="l">{{ l }}</li></ul></template>
    <template #tools><button v-if="picked.length" type="button">Ship {{ picked.length }}</button></template>
  </DataTable>
</template>
