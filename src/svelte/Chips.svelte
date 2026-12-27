<!-- Its props are in svelte.ts. -->
<script lang="ts">
  import { Chips } from "../frameworks/parts";
  import Dicra from "./Dicra.svelte";
  let props: any = $props();
</script>

<Dicra of={Chips} {...props} />
