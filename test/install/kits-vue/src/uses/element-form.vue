<script setup lang="ts">
import { MultiSelect, type Filter } from "dicranum/vue";
import { ElButton, ElForm, ElFormItem, type FormInstance, type FormRules } from "element-plus";
import { reactive, useTemplateRef } from "vue";

const kinds = [{ value: "paid", label: "Paid" }, { value: "open", label: "Open" }];
const emit = defineEmits<{ send: [status: string[]] }>();
const report = reactive<{ status: Filter }>({ status: {} });
const form = useTemplateRef<FormInstance>("form");
const rules: FormRules = {
  status: { validator: (_, f: Filter, done) => done(f.in ? undefined : new Error("Choose at least one")) },
};
// ElFormItem hears only Element's own fields: tell it when the value changed. A failed check rejects, and has shown its words
const check = () => form.value?.validateField("status").catch(() => {});
const send = () => form.value?.validate((ok) => { if (ok) emit("send", [...(report.status.in ?? [])]); }).catch(() => {});
</script>

<template>
  <ElForm ref="form" :model="report" :rules="rules" @submit.prevent="send">
    <ElFormItem prop="status" label="Status">
      <MultiSelect label="Status" hide-label :items="kinds" v-model="report.status" @update:model-value="check" />
    </ElFormItem>
    <ElButton native-type="submit" type="primary">Send</ElButton>
    <ElButton @click="form?.resetFields()">Reset</ElButton>
  </ElForm>
</template>
