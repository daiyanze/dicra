<script lang="ts">
  import { Chat, Composer, Markdown, Message } from "../../src/svelte";
  import type { Turn } from "./page";

  const {
    start,
    hear,
  }: { start: readonly Turn[]; hear: (set: (t: readonly Turn[]) => void) => void } = $props();
  // svelte-ignore state_referenced_locally
  let turns = $state.raw(start);
  // svelte-ignore state_referenced_locally
  hear((t) => {
    turns = t;
  });
</script>

<Chat label="Orders">
  {#each turns as t (t.id)}
    {#if t.from === "user"}
      <Message from="user">{t.text}</Message>
    {:else}
      <Message from="assistant" live={t.live} copy={t.text}>
        <Markdown text={t.text} live={t.live} />
      </Message>
    {/if}
  {/each}
  {#snippet foot()}
    <Composer onSend={() => {}} busy />
  {/snippet}
</Chat>
