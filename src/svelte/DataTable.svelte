<!-- Its props are in svelte.ts. -->
<script lang="ts">
  import { DataTable } from "../frameworks/parts";
  import Dicra from "./Dicra.svelte";
  let {
    selected = $bindable(),
    expanded = $bindable(),
    branches = $bindable(),
    ...rest
  }: any = $props();
</script>

<Dicra of={DataTable} {...rest} bind:selected bind:expanded bind:branches />
