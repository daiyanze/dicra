<script setup lang="ts">
  import { ref, shallowRef, triggerRef } from "vue";
  import { build, type Row, swapped } from "../shared";

  const rows = shallowRef<Row[]>([]),
    picked = ref(0);
  const update = () => {
    const d = rows.value;
    for (let i = 0; i < d.length; i += 10) d[i].label += " !!!";
    triggerRef(rows);
  };
</script>

<template>
  <div>
    <button id="run" @click="rows = build(1000)">Create 1,000</button>
    <button id="runlots" @click="rows = build(10_000)">Create 10,000</button>
    <button id="add" @click="rows = [...rows, ...build(1000)]">Append 1,000</button>
    <button id="update" @click="update">Update every 10th</button>
    <button id="swap" @click="rows = swapped(rows)">Swap</button>
    <button id="clear" @click="rows = []">Clear</button>
    <table>
      <tbody>
        <tr
          v-for="{ id, label } of rows"
          :key="id"
          v-memo="[label, id === picked]"
          :class="id === picked ? 'danger' : ''"
        >
          <td class="n">{{ id }}</td>
          <td><a @click="picked = id">{{ label }}</a></td>
          <td>
            <a @click="rows = rows.filter((x) => x.id !== id)"
              ><span class="x" aria-hidden="true"></span></a
            >
          </td>
          <td class="rest"></td>
        </tr>
      </tbody>
    </table>
  </div>
</template>
