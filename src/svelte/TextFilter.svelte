<!-- Its props are in svelte.ts. -->
<script lang="ts">
  import { TextFilter } from "../frameworks/parts";
  import Dicra from "./Dicra.svelte";
  let { value = $bindable(), ...rest }: any = $props();
</script>

<Dicra of={TextFilter} {...rest} bind:value />
