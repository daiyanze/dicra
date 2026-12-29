<script setup lang="ts">
import { Approval, CodeBlock, DataTable, Markdown, Message, Sources, Thinking, ToolCall, type TableColumn, type ToolState } from "dicranum/vue";

interface Order { id: number; customer: string; total: number }
interface Late { thought: string; tool: ToolState; rows?: Order[]; text: string; live: boolean; agreed: boolean | null }
/** An answer, as far as it is. On agree the page sends the emails, and then sets agreed. */
defineProps<{ answer: Late }>();
defineEmits<{ agree: [yes: boolean] }>();
const columns: TableColumn<Order>[] = [
  { key: "customer", label: "Customer" },
  { key: "total", label: "Total", align: "end", cell: (r) => `$${r.total.toFixed(2)}` },
];
const sources = [{ title: "Orders", url: "/orders", note: "64 rows" }];
</script>

<template>
  <Message from="assistant" :live="answer.live" :copy="answer.text">
    <Thinking :text="answer.thought" :live="answer.tool === 'waiting'" />
    <ToolCall label="Look up the late orders" :state="answer.tool" :note="answer.rows && `${answer.rows.length} orders`" :input="{ sent: false }" />
    <CodeBlock lang="sql" code="select * from orders where sent is null" />
    <Markdown :text="answer.text" :live="answer.live" :sources="sources" />
    <DataTable v-if="answer.rows" label="Late orders" :rows="answer.rows" :columns="columns" row-key="id" />
    <Approval v-if="!answer.live" title="Write to these customers?" yes="Send the emails" no="Not now" :answer="answer.agreed" @answer="$emit('agree', $event)">
      Each is told that the order leaves tomorrow.
    </Approval>
    <Sources :items="sources" />
  </Message>
</template>
