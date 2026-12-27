<script lang="ts">
  import { draw } from "../../shared/table";

  let box: HTMLElement;
  $effect(() => draw(box));
</script>

<div bind:this={box}></div>
