<!-- Its props are in svelte.ts. -->
<script lang="ts">
  import { ToolCall } from "../frameworks/talk";
  import Dicra from "./Dicra.svelte";
  let props: any = $props();
</script>

<Dicra of={ToolCall} {...props} />
