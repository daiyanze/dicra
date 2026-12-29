<script lang="ts">
  import { passes } from "dicranum";
  import { DateRange, MultiSelect, TextFilter, type Filter } from "dicranum/svelte";

  interface Order { id: number; customer: string; status: string; day: string }
  let { orders }: { orders: Order[] } = $props();
  const states = [{ value: "paid", label: "Paid" }, { value: "open", label: "Open" }];

  let name = $state<Filter>({}), kind = $state<Filter>({ in: ["open"] }), day = $state<Filter>({});
  const found = $derived(orders.filter((r) =>
    passes("text", name)(r.customer) && passes("choice", kind)(r.status)
      && passes("date", day)(r.day)));
</script>

<TextFilter label="Customer" bind:value={name} />
<MultiSelect label="State" items={states} bind:value={kind} />
<DateRange label="Day" bind:value={day} />
<p>{found.length} found</p>
