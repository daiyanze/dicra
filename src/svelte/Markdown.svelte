<!-- Its props are in svelte.ts. -->
<script lang="ts">
  import { Markdown } from "../frameworks/talk";
  import Dicranum from "./Dicranum.svelte";
  let props: any = $props();
</script>

<Dicranum of={Markdown} {...props} />
