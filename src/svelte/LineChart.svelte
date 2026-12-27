<!-- Its props are in svelte.ts. -->
<script lang="ts">
  import { LineChart } from "../frameworks/parts";
  import Dicra from "./Dicra.svelte";
  let props: any = $props();
</script>

<Dicra of={LineChart} {...props} />
