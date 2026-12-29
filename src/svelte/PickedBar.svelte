<!-- Its props are in svelte.ts. -->
<script lang="ts">
  import { PickedBar } from "../frameworks/parts";
  import Dicranum from "./Dicranum.svelte";
  let props: any = $props();
</script>

<Dicranum of={PickedBar} {...props} />
