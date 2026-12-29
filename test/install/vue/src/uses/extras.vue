<script setup lang="ts">
import { columnWidths, csvButton, groupRows } from "dicranum";
import { ref } from "vue";
import { DataTable, PickedBar, type TableColumn } from "dicranum/vue";

interface Order { id: number; customer: string; status: string; total: number }
defineProps<{ orders: Order[] }>();

const columns: TableColumn<Order>[] = [
  { key: "customer", label: "Customer" },
  { key: "status", label: "State" },
  { key: "total", label: "Total", align: "end", cell: (r) => `$${r.total}` },
];
const byState = groupRows<Order>("status", {
  sums: { total: { of: "sum", show: (v) => `$${v}` } },
  whole: true,
});
const extras = [columnWidths({ keep: "orders" }), csvButton({ name: "orders" })];
const picked = ref<Order[]>([]);
</script>

<template>
  <DataTable
    label="Orders by state"
    :rows="orders"
    :columns="columns"
    row-key="id"
    :group-by="byState"
    :extras="extras"
    select
    v-model:selected="picked"
  />
  <PickedBar :count="picked.length" @clear="picked = []">
    <button type="button">Ship</button>
  </PickedBar>
</template>
