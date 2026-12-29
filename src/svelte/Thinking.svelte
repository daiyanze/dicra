<!-- Its props are in svelte.ts. -->
<script lang="ts">
  import { Thinking } from "../frameworks/talk";
  import Dicranum from "./Dicranum.svelte";
  let props: any = $props();
</script>

<Dicranum of={Thinking} {...props} />
