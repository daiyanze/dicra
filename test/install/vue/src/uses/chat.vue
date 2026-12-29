<script setup lang="ts">
import { ref } from "vue";
import { BarChart, Chat, Composer, Markdown, Message, Suggestions } from "dicranum/vue";

interface Turn { id: number; from: "user" | "assistant"; text: string; live?: boolean; error?: string }
const turns = ref<Turn[]>([]);
const series = [{ key: "sales", label: "Sales" }] as const;
const parse = (code: string) => JSON.parse(code) as { month: string; sales: number }[];
let run: AbortController | undefined;

async function ask(text: string) {
  const { signal } = (run = new AbortController()), id = Date.now();
  turns.value.push({ id: id - 1, from: "user", text }, { id, from: "assistant", text: "", live: true });
  const answer = turns.value.at(-1)!;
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

<template>
  <Chat label="Ask the shop">
    <Suggestions v-if="!turns.length" label="Try asking" :items="['Sales by month']" @pick="ask" />
    <template v-for="t in turns" :key="t.id">
      <Message v-if="t.from === 'user'" from="user">{{ t.text }}</Message>
      <Message v-else from="assistant" :live="t.live" :error="t.error" :copy="t.text">
        <Markdown :text="t.text" :live="t.live">
          <!-- ```chart in an answer is drawn by the page -->
          <template #draw-chart="code"><BarChart label="Sales" :data="parse(code)" x="month" :series="series" /></template>
        </Markdown>
      </Message>
    </template>
    <template #foot><Composer label="Question" :busy="turns.some((t) => t.live)" @send="ask" @stop="run?.abort()" /></template>
  </Chat>
</template>
