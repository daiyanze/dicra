<script lang="ts">
  import { DataTable } from "../../src/svelte";
  import { columns, key, rows, type Kind, type Order } from "./page";
  import Tag from "./Tag.svelte";
  let { kind, size }: { kind: Kind; size: number } = $props();
</script>

{#snippet status(r: Order)}
  <b>{r.status}</b>
{/snippet}
{#snippet country(r: Order)}
  <i>{r.country}</i>
{/snippet}
{#snippet statusPart(r: Order)}
  <Tag text={r.status} />
{/snippet}
{#snippet countryPart(r: Order)}
  <Tag text={r.country} />
{/snippet}

<DataTable
  label="Orders"
  {rows}
  {columns}
  rowKey={key}
  {size}
  cells={kind === "text"
    ? undefined
    : kind === "tags"
      ? { status, country }
      : { status: statusPart, country: countryPart }}
/>
