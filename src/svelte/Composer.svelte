<!-- Its props are in svelte.ts. -->
<script lang="ts">
  import { Composer } from "../frameworks/talk";
  import Dicranum from "./Dicranum.svelte";
  let { value = $bindable(), ...rest }: any = $props();
</script>

<Dicranum of={Composer} {...rest} bind:value />
