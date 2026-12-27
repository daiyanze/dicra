<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from "vue";
import { draw } from "../../shared/table";

const box = ref<HTMLElement>();
let stop = () => {};
onMounted(() => { stop = draw(box.value!); });
onBeforeUnmount(() => stop());
</script>

<template><div ref="box"></div></template>
