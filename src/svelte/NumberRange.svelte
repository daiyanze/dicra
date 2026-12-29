<!-- Its props are in svelte.ts. -->
<script lang="ts">
  import { NumberRange } from "../frameworks/parts";
  import Dicranum from "./Dicranum.svelte";
  let { value = $bindable(), ...rest }: any = $props();
</script>

<Dicranum of={NumberRange} {...rest} bind:value />
