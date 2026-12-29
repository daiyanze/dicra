<!-- Its props are in svelte.ts. -->
<script lang="ts">
  import { DateRange } from "../frameworks/parts";
  import Dicranum from "./Dicranum.svelte";
  let { value = $bindable(), ...rest }: any = $props();
</script>

<Dicranum of={DateRange} {...rest} bind:value />
