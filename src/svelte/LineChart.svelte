<!-- Its props are in svelte.ts. -->
<script lang="ts">
  import { LineChart } from "../frameworks/parts";
  import Dicranum from "./Dicranum.svelte";
  let props: any = $props();
</script>

<Dicranum of={LineChart} {...props} />
