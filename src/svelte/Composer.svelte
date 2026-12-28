<!-- Its props are in svelte.ts. -->
<script lang="ts">
  import { Composer } from "../frameworks/talk";
  import Dicra from "./Dicra.svelte";
  let { value = $bindable(), ...rest }: any = $props();
</script>

<Dicra of={Composer} {...rest} bind:value />
