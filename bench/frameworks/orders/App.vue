<script setup lang="ts">
  import { computed, ref, shallowRef } from "vue";
  import {
    COLUMNS,
    cut,
    first,
    look,
    money,
    type Order,
    refetched,
    type Sort,
    ticked,
    toggled,
  } from "../shared";

  const rows = shallowRef<readonly Order[]>(first),
    word = ref(""),
    sort = ref<Sort>(""),
    page = ref(1),
    picked = shallowRef<ReadonlySet<number>>(new Set());
  const found = computed(() => look(rows.value, word.value, sort.value)),
    shown = computed(() => cut(found.value, page.value));
  const search = (e: Event) => {
    page.value = 1;
    word.value = (e.currentTarget as HTMLInputElement).value;
  };
  const by = (key: Sort) => {
    page.value = 1;
    sort.value = key;
  };
</script>

<template>
  <div>
    <input id="word" aria-label="Customer" @input="search">
    <button id="next" @click="page++">Next</button>
    <button id="tick" @click="rows = ticked(rows)">Tick</button>
    <button id="refetch" @click="rows = refetched()">Refetch</button>
    <p id="count">{{ found.length }} orders, {{ picked.size }} picked</p>
    <table>
      <thead>
        <tr>
          <th></th>
          <th v-for="c of COLUMNS" :key="c.key">
            <button :id="`by-${c.key}`" @click="by(c.key)">{{ c.label }}</button>
          </th>
        </tr>
      </thead>
      <tbody>
        <tr
          v-for="row of shown"
          :key="row.id"
          v-memo="[row, picked.has(row.id)]"
          :class="picked.has(row.id) ? 'danger' : ''"
        >
          <td>
            <input
              type="checkbox"
              aria-label="Pick"
              :checked="picked.has(row.id)"
              @change="picked = toggled(picked, row.id)"
            >
          </td>
          <td class="n">{{ row.id }}</td>
          <td>{{ row.customer }}</td>
          <td>{{ row.country }}</td>
          <td><span :class="`tag ${row.status}`">{{ row.status }}</span></td>
          <td class="n">{{ money(row.total) }}</td>
          <td class="n">{{ row.items }}</td>
          <td>{{ row.day }}</td>
        </tr>
      </tbody>
    </table>
  </div>
</template>
