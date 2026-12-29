<!-- Ask the shop's data, in Svelte 5: the parts of a talk from dicranum/svelte, the table and the chart in the answers too. -->
<script lang="ts">
  import "dicranum/filters";
  import {
    Approval,
    BarChart,
    Chat,
    Composer,
    DataTable,
    Markdown,
    Message,
    Sources,
    Suggestions,
    Thinking,
    ToolCall,
  } from "dicranum/svelte";
  import { series } from "../sample";
  import { late, query, questions, salesOf, talk, type Turn } from "../talk";

  let turns = $state.raw<Turn[]>([]),
    draft = $state("");
  const { ask, stop, agree } = talk(
    () => turns,
    (next) => {
      turns = next;
    },
  );
</script>

{#snippet chart(code: string)}
  <BarChart label="Sales by month" data={salesOf(code)} x="month" {series} height={160} />
{/snippet}

<Chat label="Ask the shop">
  {#if !turns.length}
    <Suggestions label="Questions to try" items={questions} onPick={ask} />
  {/if}
  {#each turns as t (t.id)}
    {#if t.from === "user"}
      <Message from="user">{t.text}</Message>
    {:else}
      <Message
        from="assistant"
        live={t.live}
        copy={t.text}
        onRetry={() => ask(turns.find((q) => q.id === t.id - 1)!.text)}
      >
        {#if t.thought}
          <Thinking text={t.thought} live={t.live && !t.tool} />
        {/if}
        {#if t.tool}
          <ToolCall label="Look up the open orders" state={t.tool} input={query} />
        {/if}
        {#if t.rows}
          <DataTable label="Open orders" rows={t.rows} columns={late} rowKey="id" />
        {/if}
        <Markdown text={t.text} live={t.live} sources={t.sources} draw={{ chart }} />
        {#if t.agreed !== undefined}
          <Approval
            title="Write to 5 customers?"
            yes="Send 5 emails"
            answer={t.agreed}
            onAnswer={(yes) => agree(t.id, yes)}
          >
            Each gets a link to pay with.
          </Approval>
        {/if}
        {#if !t.live && t.sources}
          <Sources items={t.sources} />
        {/if}
      </Message>
    {/if}
  {/each}
  {#snippet foot()}
    <Composer
      label="Question"
      bind:value={draft}
      onSend={ask}
      busy={turns.some((t) => t.live)}
      onStop={stop}
    />
  {/snippet}
</Chat>
