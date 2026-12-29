<!-- Its props are in svelte.ts. -->
<script lang="ts">
  import { DataTable } from "../frameworks/parts";
  import Dicranum from "./Dicranum.svelte";
  let {
    selected = $bindable(),
    expanded = $bindable(),
    branches = $bindable(),
    ...rest
  }: any = $props();
</script>

<Dicranum of={DataTable} {...rest} bind:selected bind:expanded bind:branches />
