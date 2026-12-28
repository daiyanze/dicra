import { createApp, defineComponent, h, shallowRef } from "vue";
import { Chat, Composer, Markdown, Message } from "../../src/vue";
import { go, type Turn } from "./page";

go((el, start) => {
  const turns = shallowRef(start);
  const app = createApp(
    defineComponent({
      render: () =>
        h(
          Chat,
          { label: "Orders" },
          {
            default: () =>
              turns.value.map((t: Turn) =>
                t.from === "user"
                  ? h(Message, { key: t.id, from: "user" }, () => t.text)
                  : h(Message, { key: t.id, from: "assistant", live: t.live, copy: t.text }, () =>
                      h(Markdown, { text: t.text, live: t.live }),
                    ),
              ),
            foot: () => h(Composer, { busy: true, onSend: () => {} }),
          },
        ),
    }),
  );
  app.mount(el);
  return {
    set: (t) => {
      turns.value = t;
    },
    stop: () => app.unmount(),
  };
});
