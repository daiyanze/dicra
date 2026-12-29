<script lang="ts">
  import { DataTable, LineChart, MultiSelect, TextFilter, type Filter, type TableColumn } from "dicranum/svelte";
  import Sales from "./uses/charts.svelte";
  import LateOrders from "./uses/agent.svelte";
  import Ask from "./uses/chat.svelte";
  import FindOrders from "./uses/filters.svelte";
  import Orders from "./uses/table.svelte";
  import OrdersByState from "./uses/extras.svelte";
  import { late, months, orders as sampleOrders } from "../../shared/uses";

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
  let name = $state<Filter>({}), kind = $state<Filter>({}), picked = $state.raw<Order[]>([]), open = $state<(string | number)[]>([1]);
  const rows = $derived(orders.filter((r) => r.customer.toLowerCase().includes((name.text ?? "").toLowerCase())));
</script>

{#snippet paid(row: Order)}<strong>{row.paid ? "paid in full" : "open"}</strong>{/snippet}

<TextFilter label="Name" bind:value={name} />
<MultiSelect label="Kind" bind:value={kind} items={[{ value: "a", label: "First" }]}>{#snippet option(item)}<i>{item.label.toUpperCase()}</i>{/snippet}</MultiSelect>
<LineChart label="Sales a day" data={rows} x="day" series={[{ key: "total", label: "Sales" }]} />
<DataTable label="Orders" {rows} {columns} rowKey={(r) => r.id} select bind:selected={picked} cells={{ paid }} bind:expanded={open} expand={{ one: true, label: (r) => `Day of order ${r.id}` }}>
  {#snippet detail(row)}<p>{row.day}</p>{/snippet}
  {#snippet tools()}{picked[0]?.customer}{/snippet}
</DataTable>
<Orders orders={sampleOrders} /><OrdersByState orders={sampleOrders} /><FindOrders orders={sampleOrders} /><Sales {months} loading={false} /><Ask /><LateOrders answer={late} onAgree={async () => {}} />
