<!-- The same page in Svelte 5. -->
<script lang="ts">
  import "dicranum/filters";
  import { setContext } from "svelte";
  import type { Filter } from "dicranum";
  import {
    DataTable,
    Dicranum,
    LineChart,
    MultiSelect,
    NumberRange,
    TextFilter,
  } from "dicranum/svelte";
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
  import Status from "./Status.svelte";

  let rows = $state(start()),
    name = $state<Filter>({}),
    total = $state<Filter>({}),
    status = $state<Filter>({}),
    picked = $state.raw<Order[]>([]),
    mood = $state("calm"),
    shipped = $state(0),
    shown = $state(true),
    broken = $state(false);
  setContext("mood", () => mood);
  const visible = $derived(filtered(rows, name, total, status)),
    sales = $derived(months(visible));
  // in place, as Svelte code does it
  const add = () => {
      rows.unshift({ ...rows[0], id: 0, customer: "New customer", status: "open" });
    },
    change = () => {
      rows.find((r) => r.id === 1)!.customer = "Changed";
    };
  const clear = () => {
    name = {};
    total = {};
    status = {};
  };
</script>

{#snippet statusCell(order: Order)}
  <Status
    {order}
    onship={() => {
      shipped++;
    }}
  />
{/snippet}
{#snippet detail(order: Order)}
  <p class="note">{order.customer}: {order.note || "no note"}, {mood} <input aria-label="Reply"></p>
{/snippet}

<h1>Svelte</h1>
<div class="bar">
  <button type="button" onclick={add}>Add</button>
  <button type="button" onclick={change}>Change</button>
  <button type="button" onclick={clear}>Clear</button>
  <button
    type="button"
    onclick={() => {
      mood = "glad";
    }}
  >
    Mood
  </button>
  <button
    type="button"
    onclick={() => {
      shown = !shown;
    }}
  >
    Toggle
  </button>
  <button
    type="button"
    onclick={() => {
      broken = true;
    }}
  >
    Break
  </button>
  <output id="said">{visible.length} orders, {picked.length} picked, {shipped} pressed</output>
  <output id="broken"
    ><svelte:boundary
      ><Dicranum of={Fragile} {broken} />{#snippet failed(e)}
        {(e as Error).message}
      {/snippet}</svelte:boundary
    ></output
  >
</div>
{#if shown}
  <div class="bar">
    <TextFilter label="Customer" bind:value={name} /><NumberRange
      label="Total"
      bind:value={total}
    /><MultiSelect label="Status" items={statuses} bind:value={status} />
  </div>
  <LineChart label="Sales a month" data={sales} x="month" {series} height={160} />
  <DataTable
    label="Orders"
    rows={visible}
    {columns}
    rowKey={byId}
    sort={oldest}
    size={8}
    select
    bind:selected={picked}
    cells={{ status: statusCell }}
    expand={open}
    {detail}
  />
{/if}
