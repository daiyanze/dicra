<script setup lang="ts">
import { computed, ref } from "vue";
import { passes } from "dicranum";
import { DateRange, MultiSelect, TextFilter, type Filter } from "dicranum/vue";

interface Order { id: number; customer: string; status: string; day: string }
const props = defineProps<{ orders: Order[] }>();
const states = [{ value: "paid", label: "Paid" }, { value: "open", label: "Open" }];

const name = ref<Filter>({}), state = ref<Filter>({ in: ["open"] }), day = ref<Filter>({});
const found = computed(() => props.orders.filter((r) =>
  passes("text", name.value)(r.customer) && passes("choice", state.value)(r.status)
    && passes("date", day.value)(r.day)));
</script>

<template>
  <TextFilter label="Customer" v-model="name" />
  <MultiSelect label="State" :items="states" v-model="state" />
  <DateRange label="Day" v-model="day" />
  <p>{{ found.length }} found</p>
</template>
