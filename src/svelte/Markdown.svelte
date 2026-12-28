<!-- Its props are in svelte.ts. -->
<script lang="ts">
  import { Markdown } from "../frameworks/talk";
  import Dicra from "./Dicra.svelte";
  let props: any = $props();
</script>

<Dicra of={Markdown} {...props} />
