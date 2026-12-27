<script lang="ts">
  import { getContext } from "svelte";
  import type { Order } from "../sample";
  let { order, onship }: { order: Order; onship: () => void } = $props();
  const mood = getContext<() => string>("mood");
  let n = $state(0);
</script>

<button
  type="button"
  data-mood={mood?.() ?? "no context"}
  onclick={() => {
    n++;
    onship();
  }}
>
  {order.status}{n ? ` ×${n}` : ""}
</button>
