<!-- Its props are in svelte.ts. -->
<script lang="ts">
  import { TextFilter } from "../frameworks/parts";
  import Dicranum from "./Dicranum.svelte";
  let { value = $bindable(), ...rest }: any = $props();
</script>

<Dicranum of={TextFilter} {...rest} bind:value />
