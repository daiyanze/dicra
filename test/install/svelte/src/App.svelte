<script lang="ts">
  import { DataTable, LineChart, MultiSelect, TextFilter, type Filter, type TableColumn } from "dicra/svelte";

  interface Order { id: number; customer: string; total: number; day: string; paid: boolean }
  let orders = $state<Order[]>([
    { id: 1, customer: "Ada", total: 40, day: "2026-12-01", paid: true },
    { id: 2, customer: "Bo", total: 25.5, day: "2026-12-02", paid: false },
  ]);
  const columns: TableColumn<Order>[] = [
    { key: "customer", label: "Customer" },
    { key: "total", label: "Total", align: "end", cell: (r) => `$${r.total.toFixed(2)}` },
    { key: "paid", label: "Paid" },
  ];
  let name = $state<Filter>({}), kind = $state<Filter>({}), picked = $state.raw<Order[]>([]);
  const rows = $derived(orders.filter((r) => r.customer.toLowerCase().includes((name.text ?? "").toLowerCase())));
</script>

{#snippet paid(row: Order)}<strong>{row.paid ? "paid in full" : "open"}</strong>{/snippet}

<TextFilter label="Name" bind:value={name} />
<MultiSelect label="Kind" bind:value={kind} items={[{ value: "a", label: "First" }]}>{#snippet option(item)}<i>{item.label.toUpperCase()}</i>{/snippet}</MultiSelect>
<LineChart label="Sales a day" data={rows} x="day" series={[{ key: "total", label: "Sales" }]} />
<DataTable label="Orders" {rows} {columns} rowKey={(r) => r.id} select bind:selected={picked} cells={{ paid }}>
  {#snippet tools()}{picked[0]?.customer}{/snippet}
</DataTable>
