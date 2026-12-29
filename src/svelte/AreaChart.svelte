<!-- Its props are in svelte.ts. -->
<script lang="ts">
  import { AreaChart } from "../frameworks/parts";
  import Dicranum from "./Dicranum.svelte";
  let props: any = $props();
</script>

<Dicranum of={AreaChart} {...props} />
