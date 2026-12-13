<script setup lang="ts">
import DataTable from 'primevue/datatable'
import Column from 'primevue/column'
import type { ParameterDetails } from '../types/operation'

defineProps<{ title: string; parameters: ParameterDetails[] }>()

function displayValue(value: unknown): string {
  return value == null ? '—' : typeof value === 'string' ? value : JSON.stringify(value)
}
</script>

<template>
  <section class="min-w-0 rounded-border border border-surface p-4">
    <h4 class="font-semibold">{{ title }}</h4>
    <p v-if="!parameters.length" class="mt-3 text-sm text-muted-color">No parameters.</p>
    <div v-else class="mt-3 overflow-x-auto">
      <DataTable :value="parameters" size="small" :table-props="{ 'aria-label': title }">
        <Column field="name" header="Name" />
        <Column field="type" header="Type" />
        <Column header="Default">
          <template #body="{ data }">{{ displayValue(data.value) }}</template>
        </Column>
      </DataTable>
    </div>
  </section>
</template>
