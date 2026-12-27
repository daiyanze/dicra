<!-- The same page in Svelte 5. -->
<script lang="ts">
  import { setContext } from "svelte";
  import type { Filter } from "dicra";
  import { DataTable, LineChart, MultiSelect, NumberRange, TextFilter } from "../../../src/frameworks/parts";
  import { byId, columns, filtered, Fragile, months, oldest, series, start, statuses, type Order } from "../sample";
  import Dicra from "./Dicra.svelte";
  import Status from "./Status.svelte";

  let rows = $state(start()), name = $state<Filter>({}), total = $state<Filter>({}), status = $state<Filter>({}), picked = $state.raw<Order[]>([]), mood = $state("calm"), shipped = $state(0), shown = $state(true), broken = $state(false);
  setContext("mood", () => mood);
  const visible = $derived(filtered(rows, name, total, status)), sales = $derived(months(visible));
  // in place, as Svelte code does it
  const add = () => { rows.unshift({ ...rows[0], id: 0, customer: "New customer", status: "open" }); }, change = () => { rows.find((r) => r.id === 1)!.customer = "Changed"; };
  const clear = () => { name = {}; total = {}; status = {}; };
</script>

{#snippet statusCell(order: Order)}<Status {order} onship={() => { shipped++; }} />{/snippet}

<h1>Svelte</h1>
<div class="bar">
  <button type="button" onclick={add}>Add</button> <button type="button" onclick={change}>Change</button> <button type="button" onclick={clear}>Clear</button>
  <button type="button" onclick={() => { mood = "glad"; }}>Mood</button> <button type="button" onclick={() => { shown = !shown; }}>Toggle</button> <button type="button" onclick={() => { broken = true; }}>Break</button>
  <output id="said">{visible.length} orders, {picked.length} picked, {shipped} pressed</output>
  <output id="broken"><svelte:boundary><Dicra of={Fragile} {broken} />{#snippet failed(e)}{(e as Error).message}{/snippet}</svelte:boundary></output>
</div>
{#if shown}
  <div class="bar"><Dicra of={TextFilter} label="Customer" bind:value={name} /><Dicra of={NumberRange} label="Total" bind:value={total} /><Dicra of={MultiSelect} label="Status" items={statuses} bind:value={status} /></div>
  <Dicra of={LineChart<{ month: string; sales: number }>} label="Sales a month" data={sales} x="month" {series} height={160} />
  <Dicra of={DataTable<Order>} label="Orders" rows={visible} {columns} rowKey={byId} sort={oldest} size={8} select onSelect={(r: Order[]) => { picked = r; }} cells={{ status: statusCell }} />
{/if}
