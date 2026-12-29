<script setup lang="ts">
import { Autocomplete, MultiSelect, type Filter } from "dicranum/vue";
import { useForm } from "vee-validate";
import { computed } from "vue";

const customers = ["Ada", "Bo", "Cy"].map((name) => ({ value: name, label: name }));
const kinds = [{ value: "paid", label: "Paid" }, { value: "open", label: "Open" }];
interface Report { customer: string; status: string[] }
const emit = defineEmits<{ send: [report: Report] }>();

const { defineField, errors, handleSubmit, resetForm } = useForm<Report>({
  initialValues: { customer: "", status: [] },
  validationSchema: {
    customer: (v?: string) => !!v || "Choose a customer",
    status: (v?: string[]) => !!v?.length || "Choose at least one",
  },
});
const [customer, customerProps] = defineField("customer");
// the form keeps a plain list, and the field takes { in: [...] }
const [status, statusProps] = defineField("status");
const chosen = computed<Filter>({
  get: () => ({ in: status.value }),
  set: (f) => { status.value = [...(f.in ?? [])]; },
});
const send = handleSubmit((report) => emit("send", report));
</script>

<template>
  <form @submit="send">
    <Autocomplete label="Customer" :items="customers" v-model="customer" v-bind="customerProps"
      :aria-invalid="!!errors.customer" aria-describedby="customer-error" />
    <p id="customer-error" role="alert">{{ errors.customer }}</p>
    <MultiSelect label="Status" :items="kinds" v-model="chosen" v-bind="statusProps"
      :aria-invalid="!!errors.status" aria-describedby="status-error" />
    <p id="status-error" role="alert">{{ errors.status }}</p>
    <button>Send</button>
    <button type="button" @click="resetForm()">Reset</button>
  </form>
</template>
