<script lang="ts">
  let { text }: { text: string } = $props();
  let open = $state(false);
</script>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions, a11y_no_static_element_interactions -->
<b onclick={() => (open = !open)}>{open ? text.toUpperCase() : text}</b>
