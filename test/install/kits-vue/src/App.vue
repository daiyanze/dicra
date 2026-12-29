<!-- dicranum beside Element Plus, Reka UI (under shadcn-vue) and VeeValidate: the samples of KITS.md, walked through by shared/kits.ts. -->
<script setup lang="ts">
import { MultiSelect } from "dicranum/vue";
import { ElButton, ElDialog } from "element-plus";
import { DialogContent, DialogDescription, DialogPortal, DialogRoot, DialogTitle, DialogTrigger } from "reka-ui";
import { onMounted, ref } from "vue";
import { dialog, form, same, walk } from "../../shared/kits";
import ElementForm from "./uses/element-form.vue";
import VeeForm from "./uses/vee-validate.vue";

const kinds = [{ value: "paid", label: "Paid" }, { value: "open", label: "Open" }];
const open = ref(false);
let sent = "";
const send = (v: unknown) => { sent = JSON.stringify(v); };
const colour = () => getComputedStyle(document.getElementById("colour")!).backgroundColor;
onMounted(() => walk(async () => {
  for (const kit of ["element", "reka"]) await dialog(kit);
  for (const id of ["vee", "element-form"]) { sent = ""; await form(id, () => sent); }
  same("Element's light", colour(), "rgb(255, 255, 255)");
  document.documentElement.classList.add("dark");
  same("Element's dark", colour(), "rgb(20, 20, 20)");
}));
</script>

<template>
  <ElButton @click="open = true">element</ElButton>
  <ElDialog v-model="open" title="Orders"><div data-kit="element"><MultiSelect label="Status" :items="kinds" /></div></ElDialog>
  <DialogRoot>
    <DialogTrigger>reka</DialogTrigger>
    <DialogPortal><DialogContent data-kit="reka"><DialogTitle>Orders</DialogTitle><DialogDescription>Which</DialogDescription><MultiSelect label="Status" :items="kinds" /></DialogContent></DialogPortal>
  </DialogRoot>
  <div id="vee"><VeeForm @send="send" /></div>
  <div id="element-form"><ElementForm @send="send" /></div>
  <output id="colour" class="ui-page" />
</template>
