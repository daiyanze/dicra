<script lang="ts">
  import "dicra/filters";
  import { DataTable, type TableColumn } from "dicra/svelte";

  interface Order {
    id: number; customer: string; status: string; total: number;
    lines: string[];
  }
  let { orders }: { orders: Order[] } = $props();

  const columns: TableColumn<Order>[] = [
    { key: "customer", label: "Customer", filter: "text" },
    { key: "status", label: "State", filter: "choice" },
    { key: "total", label: "Total", align: "end", cell: (r) => `$${r.total}` },
  ];
  let picked = $state.raw<Order[]>([]);
</script>

{#snippet status(row: Order)}<strong>{row.status}</strong>{/snippet}

<DataTable
  label="Orders"
  rows={orders}
  {columns}
  rowKey={(r) => r.id}
  select
  bind:selected={picked}
  cells={{ status }}
>
  {#snippet detail(row)}<ul>{#each row.lines as l (l)}<li>{l}</li>{/each}</ul>{/snippet}
  {#snippet tools()}{#if picked.length}<button type="button">Ship {picked.length}</button>{/if}{/snippet}
</DataTable>
