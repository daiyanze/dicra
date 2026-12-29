<script lang="ts">
  import { BarChart } from "dicranum/svelte";

  interface Month { month: string; web: number; shop: number }
  let { months, loading }: { months: Month[]; loading: boolean } = $props();
  const series = [{ key: "web", label: "Web" }, { key: "shop", label: "Shop" }] as const;
</script>

<BarChart
  label="Sales by channel"
  data={months}
  x="month"
  {series}
  stacked
  format={(n) => `$${n}`}
  busy={loading}
/>
