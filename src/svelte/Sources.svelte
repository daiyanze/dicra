<!-- Its props are in svelte.ts. -->
<script lang="ts">
  import { Sources } from "../frameworks/talk";
  import Dicranum from "./Dicranum.svelte";
  let props: any = $props();
</script>

<Dicranum of={Sources} {...props} />
