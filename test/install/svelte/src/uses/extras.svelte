<script lang="ts">
  import { columnWidths, csvButton, groupRows } from "dicranum";
  import { DataTable, PickedBar, type TableColumn } from "dicranum/svelte";

  interface Order { id: number; customer: string; status: string; total: number }
  let { orders }: { orders: Order[] } = $props();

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
  let picked = $state.raw<Order[]>([]);
</script>

<DataTable
  label="Orders by state"
  rows={orders}
  {columns}
  rowKey="id"
  groupBy={byState}
  {extras}
  select
  bind:selected={picked}
/>
<PickedBar count={picked.length} onClear={() => (picked = [])}>
  <button type="button">Ship</button>
</PickedBar>
