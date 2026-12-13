<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import Button from 'primevue/button'
import InputText from 'primevue/inputtext'
import { InteractionRequiredAuthError } from '@azure/msal-browser'
import OperationDetails from './OperationDetails.vue'
import { isOperationList, type Operation } from '../types/operation'
import type { ResponseVariant } from '../types/responseVariant'
import type { Specification } from '../types/specification'

const props = defineProps<{
  specification: Specification
  getAccessToken: (interactive: boolean) => Promise<string>
}>()

defineEmits<{ back: [] }>()

const operations = ref<Operation[]>([])
const loading = ref(false)
const error = ref<string | null>(null)
const selectedOperationId = ref<string | null>(null)
const filter = ref('')
const responseDrafts = ref<Record<string, ResponseVariant[]>>(Object.create(null))
const filteredOperations = computed(() => {
  const search = filter.value.trim().toLowerCase()
  return operations.value.filter((operation) =>
    [
      operation.operationPath,
      operation.method,
      operation.operationId,
      operation.summary ?? '',
    ].some((value) => value.toLowerCase().includes(search)),
  )
})
const selectedOperation = computed(() =>
  operations.value.find((operation) => operation.operationId === selectedOperationId.value),
)
const controller = new AbortController()
let disposed = false

const methodStyles: Record<string, string> = {
  GET: 'text-blue-600 dark:text-blue-400',
  POST: 'text-green-700 dark:text-green-400',
  PUT: 'text-orange-700 dark:text-orange-400',
  DELETE: 'text-red-700 dark:text-red-400',
  PATCH: 'text-teal-700 dark:text-teal-400',
}

function styleFor(method: string) {
  return methodStyles[method.toUpperCase()] ?? 'text-muted-color'
}

function updateDraft(key: string, value: ResponseVariant[]) {
  responseDrafts.value[key] = value
}

async function loadOperations(interactive = false) {
  if (loading.value) return
  loading.value = true
  error.value = null

  try {
    const token = await props.getAccessToken(interactive)
    if (disposed) return
    const response = await fetch(
      `/mockserver-api/specifications/${encodeURIComponent(props.specification.id)}/operations`,
      { headers: { Authorization: `Bearer ${token}` }, signal: controller.signal },
    )

    if (!response.ok) throw new Error(`Could not load operations (HTTP ${response.status}).`)

    const result: unknown = await response.json()
    if (!isOperationList(result)) throw new Error('The server returned an invalid operations list.')
    if (!disposed) operations.value = result
  } catch (cause: unknown) {
    if (disposed) return
    error.value =
      cause instanceof InteractionRequiredAuthError
        ? 'Your session needs attention. Select Retry to continue.'
        : cause instanceof Error
          ? cause.message
          : 'Could not load operations.'
  } finally {
    if (!disposed) loading.value = false
  }
}

onMounted(() => {
  void loadOperations()
})
onUnmounted(() => {
  disposed = true
  controller.abort()
})
</script>

<template>
  <section aria-labelledby="operations-title" class="mx-auto max-w-7xl">
    <div class="flex flex-wrap items-center gap-x-4 gap-y-2">
      <Button label="Back to API Definitions" text size="small" @click="$emit('back')" />
      <h2 id="operations-title" class="min-w-0 break-words text-lg font-semibold">
        {{ specification.name }}
      </h2>
      <span class="rounded-full border border-surface px-2 py-0.5 text-xs text-muted-color"
        >v{{ specification.version }}</span
      >
      <p class="min-w-0 break-all text-sm text-muted-color">
        {{ specification.host }}{{ specification.basePath }}
      </p>
    </div>

    <div
      class="mt-4 grid min-w-0 overflow-hidden rounded-border border border-surface lg:min-h-[38rem] lg:grid-cols-[minmax(15rem,19rem)_minmax(0,1fr)]"
    >
      <div class="min-w-0 border-b border-surface bg-emphasis/40 lg:border-r lg:border-b-0">
        <div class="flex items-baseline justify-between gap-3 border-b border-surface px-4 py-4">
          <h3 class="text-sm font-semibold uppercase tracking-wide">Routes</h3>
          <span v-if="!loading && !error" class="text-sm text-muted-color"
            >{{ operations.length }} total</span
          >
        </div>
        <div v-if="operations.length" class="border-b border-surface p-3">
          <label for="route-filter" class="sr-only">Filter routes</label>
          <InputText
            id="route-filter"
            v-model="filter"
            type="search"
            placeholder="Filter routes…"
            class="w-full"
          />
        </div>
        <p v-if="loading" role="status" class="p-4 text-sm text-muted-color">Loading operations…</p>
        <div v-else-if="error" class="m-3 rounded-border border border-red-300 p-4">
          <p role="alert" class="text-sm text-red-600">{{ error }}</p>
          <Button label="Retry" size="small" class="mt-3" @click="loadOperations(true)" />
        </div>
        <p v-else-if="!operations.length" class="p-4 text-sm text-muted-color">
          No operations were found in this specification.
        </p>
        <p v-else-if="!filteredOperations.length" class="p-4 text-sm text-muted-color">
          No routes match your filter.
        </p>
        <ul v-else class="lg:max-h-[38rem] lg:overflow-y-auto" aria-label="API operations">
          <li v-for="operation in filteredOperations" :key="operation.operationId">
            <Button
              type="button"
              text
              severity="secondary"
              :aria-pressed="selectedOperationId === operation.operationId"
              class="w-full flex-col items-start gap-0 rounded-none border-b border-l-2 border-b-surface px-4 py-3 text-left"
              :class="[
                selectedOperationId === operation.operationId
                  ? 'border-l-blue-500 bg-emphasis'
                  : 'border-l-transparent',
              ]"
              @click="selectedOperationId = operation.operationId"
            >
              <span class="block break-all font-mono text-sm font-semibold">{{
                operation.operationPath
              }}</span>
              <span class="mt-1 flex min-w-0 items-baseline gap-2 text-xs">
                <span class="shrink-0 font-bold uppercase" :class="styleFor(operation.method)">{{
                  operation.method
                }}</span>
                <span class="truncate text-muted-color">{{
                  operation.summary || operation.operationId
                }}</span>
              </span>
            </Button>
          </li>
        </ul>
      </div>
      <div class="min-w-0">
        <OperationDetails
          v-if="selectedOperation"
          :key="selectedOperation.operationId"
          :specification-id="specification.id"
          :operation="selectedOperation"
          :get-access-token="getAccessToken"
          :drafts="responseDrafts"
          @update-draft="updateDraft"
        />
        <div v-else class="px-5 py-20 text-center">
          <h3 class="font-semibold">Select an operation</h3>
          <p class="mt-2 text-sm text-muted-color">
            Choose an operation to view its parameters and schemas.
          </p>
        </div>
      </div>
    </div>
  </section>
</template>
