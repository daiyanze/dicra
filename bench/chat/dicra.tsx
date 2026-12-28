import { Chat, Composer, For, Markdown, Message, render, signal } from "../../src/index";
import { go, type Turn } from "./page";

go((el, start) => {
  const turns = signal<readonly Turn[]>(start);
  const stop = render(el, () => (
    <Chat label="Orders" foot={<Composer onSend={() => {}} busy />}>
      <For each={turns} key={(t) => t.id}>
        {(t) => (
          <Message from={t.peek().from} live={() => t.value.live} copy={() => t.value.text}>
            {t.peek().from === "user" ? (
              t.peek().text
            ) : (
              <Markdown text={() => t.value.text} live={() => t.value.live} />
            )}
          </Message>
        )}
      </For>
    </Chat>
  ));
  return {
    set: (next) => {
      turns.value = next;
    },
    stop,
  };
});
