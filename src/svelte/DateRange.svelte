<!-- Its props are in svelte.ts. -->
<script lang="ts">
  import { DateRange } from "../frameworks/parts";
  import Dicra from "./Dicra.svelte";
  let { value = $bindable(), ...rest }: any = $props();
</script>

<Dicra of={DateRange} {...rest} bind:value />
