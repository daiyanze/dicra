<script lang="ts">
  import { BarChart, Chat, Composer, Markdown, Message, Suggestions } from "dicranum/svelte";

  interface Turn { id: number; from: "user" | "assistant"; text: string; live?: boolean; error?: string }
  let turns = $state<Turn[]>([]);
  const series = [{ key: "sales", label: "Sales" }] as const;
  let run: AbortController | undefined;

  async function ask(text: string) {
    const { signal } = (run = new AbortController()), id = Date.now();
    turns.push({ id: id - 1, from: "user", text }, { id, from: "assistant", text: "", live: true });
    const answer = turns.at(-1)!;
    try {
      await read(text, signal, (words) => { answer.text += words; });
    } catch (e) {
      if (!signal.aborted) answer.error = (e as Error).message;
    }
    answer.live = false;
  }
  /** The words of your server's answer, as they come. */
  async function read(question: string, signal: AbortSignal, more: (words: string) => void) {
    const r = await fetch("/api/ask", { method: "POST", body: question, signal });
    if (!r.ok || !r.body) throw new Error("There is no answer now.");
    const words = r.body.pipeThrough(new TextDecoderStream()).getReader();
    for (let p = await words.read(); !p.done; p = await words.read()) more(p.value);
  }
</script>

<!-- ```chart in an answer is drawn by the page -->
{#snippet chart(code: string)}
  <BarChart label="Sales" data={JSON.parse(code) as { month: string; sales: number }[]} x="month" {series} />
{/snippet}

<Chat label="Ask the shop">
  {#if !turns.length}<Suggestions label="Try asking" items={["Sales by month"]} onPick={ask} />{/if}
  {#each turns as t (t.id)}
    {#if t.from === "user"}
      <Message from="user">{t.text}</Message>
    {:else}
      <Message from="assistant" live={t.live} error={t.error} copy={t.text}>
        <Markdown text={t.text} live={t.live} draw={{ chart }} />
      </Message>
    {/if}
  {/each}
  {#snippet foot()}
    <Composer label="Question" onSend={ask} busy={turns.some((t) => t.live)} onStop={() => run?.abort()} />
  {/snippet}
</Chat>
