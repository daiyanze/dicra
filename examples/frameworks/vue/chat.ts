/** Ask the shop's data, in Vue: the parts of a talk from dicranum/vue, the table and the chart in the answers too. */
import "dicranum/filters";
import { computed, createApp, defineComponent, ref, shallowRef } from "vue";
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
} from "dicranum/vue";
import { series } from "../sample";
import { late, query, questions, salesOf, talk, type Turn } from "../talk";

const App = defineComponent({
  components: {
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
  },
  setup() {
    const turns = shallowRef<Turn[]>([]),
      draft = ref("");
    const { ask, stop, agree } = talk(
      () => turns.value,
      (next) => {
        turns.value = next;
      },
    );
    return {
      turns,
      draft,
      ask,
      stop,
      agree,
      busy: computed(() => turns.value.some((t) => t.live)),
      again: (t: Turn) => ask(turns.value.find((q) => q.id === t.id - 1)!.text),
      late,
      query,
      questions,
      salesOf,
      series,
    };
  },
  template: `
    <Chat label="Ask the shop">
      <Suggestions v-if="!turns.length" label="Questions to try" :items="questions" @pick="ask" />
      <template v-for="t in turns" :key="t.id">
        <Message v-if="t.from === 'user'" from="user">{{ t.text }}</Message>
        <Message v-else from="assistant" :live="t.live" :copy="t.text" @retry="again(t)">
          <Thinking v-if="t.thought" :text="t.thought" :live="t.live && !t.tool" />
          <ToolCall v-if="t.tool" label="Look up the open orders" :state="t.tool" :input="query" />
          <DataTable v-if="t.rows" label="Open orders" :rows="t.rows" :columns="late" row-key="id" />
          <Markdown :text="t.text" :live="t.live" :sources="t.sources">
            <template #draw-chart="code"><BarChart label="Sales by month" :data="salesOf(code)" x="month" :series="series" :height="160" /></template>
          </Markdown>
          <Approval v-if="t.agreed !== undefined" title="Write to 5 customers?" yes="Send 5 emails" :answer="t.agreed" @answer="agree(t.id, $event)">Each gets a link to pay with.</Approval>
          <Sources v-if="!t.live && t.sources" :items="t.sources" />
        </Message>
      </template>
      <template #foot><Composer label="Question" v-model="draft" :busy="busy" @send="ask" @stop="stop" /></template>
    </Chat>`,
});
createApp(App).mount("#app");
