<!-- Its props are in svelte.ts. -->
<script lang="ts">
  import { Sparkline } from "../frameworks/parts";
  import Dicranum from "./Dicranum.svelte";
  let props: any = $props();
</script>

<Dicranum of={Sparkline} {...props} />
