import { createApp, defineComponent, h, ref } from "vue";
import { DataTable } from "../../src/vue";
import { columns, go, key, rows, type Order } from "./page";

const Tag = defineComponent({
  props: { text: { type: String, required: true } },
  setup(p) {
    const open = ref(false);
    return () =>
      h(
        "b",
        { onClick: () => (open.value = !open.value) },
        open.value ? p.text.toUpperCase() : p.text,
      );
  },
});
const CELLS = {
  text: {},
  tags: {
    "cell-status": (r: Order) => h("b", r.status),
    "cell-country": (r: Order) => h("i", r.country),
  },
  parts: {
    "cell-status": (r: Order) => h(Tag, { text: r.status }),
    "cell-country": (r: Order) => h(Tag, { text: r.country }),
  },
};
go((el, kind, size) => {
  const app = createApp({
    render: () =>
      h(DataTable as never, { label: "Orders", rows, columns, rowKey: key, size }, CELLS[kind]),
  });
  app.mount(el);
  return () => app.unmount();
});
