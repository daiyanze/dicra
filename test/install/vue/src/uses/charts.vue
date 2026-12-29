<script setup lang="ts">
import { BarChart } from "dicranum/vue";

interface Month { month: string; web: number; shop: number }
defineProps<{ months: Month[]; loading: boolean }>();
const series = [{ key: "web", label: "Web" }, { key: "shop", label: "Shop" }] as const;
</script>

<template>
  <BarChart
    label="Sales by channel"
    :data="months"
    x="month"
    :series="series"
    stacked
    :format="(n) => `$${n}`"
    :busy="loading"
  />
</template>
