<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
import Button from 'primevue/button'
import { InteractionRequiredAuthError } from '@azure/msal-browser'
import ParameterTile from './ParameterTile.vue'
import ResponseWorkspace from './ResponseWorkspace.vue'
import { isOperationDetails, type Operation, type OperationDetails } from '../types/operation'
import type { ResponseVariant } from '../types/responseVariant'

const props = defineProps<{
  specificationId: number
  operation: Operation
  getAccessToken: (interactive: boolean) => Promise<string>
  drafts: Record<string, ResponseVariant[]>
}>()

const emit = defineEmits<{ updateDraft: [key: string, value: ResponseVariant[]] }>()
const details = ref<OperationDetails | null>(null)
const loading = ref(false)
const error = ref<string | null>(null)
const activeView = ref<'response' | 'request'>('response')
const controller = new AbortController()
let disposed = false

async function loadDetails(interactive = false) {
  if (loading.value) return
  loading.value = true
  error.value = null

  try {
    const token = await props.getAccessToken(interactive)
    if (disposed) return
    const query = new URLSearchParams({ operationId: props.operation.operationId })
    const response = await fetch(
      `/mockserver-api/specifications/${encodeURIComponent(props.specificationId)}/operations/details?${query}`,
      { headers: { Authorization: `Bearer ${token}` }, signal: controller.signal },
    )
    if (response.status === 409) {
      throw new Error('This specification needs to be re-uploaded to index its response details.')
    }
    if (!response.ok) throw new Error(`Could not load operation details (HTTP ${response.status}).`)

    const result: unknown = await response.json()
    if (!isOperationDetails(result) || result.operationId !== props.operation.operationId) {
      throw new Error('The server returned invalid operation details.')
    }
    if (!disposed) details.value = result
  } catch (cause: unknown) {
    if (disposed) return
    error.value =
      cause instanceof InteractionRequiredAuthError
        ? 'Your session needs attention. Select Retry to continue.'
        : cause instanceof Error
          ? cause.message
          : 'Could not load operation details.'
  } finally {
    if (!disposed) loading.value = false
  }
}

onMounted(() => {
  void loadDetails()
})
onUnmounted(() => {
  disposed = true
  controller.abort()
})
</script>

<template>
  <section aria-labelledby="operation-details-title" class="min-w-0">
    <div class="border-b border-surface px-5 py-3 sm:px-6">
      <h3 id="operation-details-title" class="flex flex-wrap items-baseline gap-2">
        <span class="text-sm font-semibold">Route:</span>
        <span class="rounded bg-emphasis px-2 py-1 text-xs font-bold uppercase">{{
          operation.method
        }}</span>
        <span class="break-all font-mono text-base font-semibold">{{
          operation.operationPath
        }}</span>
      </h3>
      <p class="mt-1 text-sm text-muted-color">
        {{ operation.summary || 'No route summary provided.' }}
      </p>
    </div>

    <p v-if="loading" role="status" class="p-6 text-sm text-muted-color">
      Loading operation details…
    </p>
    <div v-else-if="error" class="m-5 rounded-border border border-red-300 p-4">
      <p role="alert" class="text-sm text-red-600">{{ error }}</p>
      <Button label="Retry" size="small" class="mt-3" @click="loadDetails(true)" />
    </div>
    <div v-else-if="details">
      <div class="flex gap-6 border-b border-surface px-5 sm:px-6" aria-label="Operation views">
        <Button
          type="button"
          text
          severity="secondary"
          class="border-b-2 py-3 text-sm font-medium focus-visible:outline-2 focus-visible:outline-blue-600"
          :class="
            activeView === 'response' ? 'border-blue-500' : 'border-transparent text-muted-color'
          "
          :aria-pressed="activeView === 'response'"
          @click="activeView = 'response'"
        >
          Response
        </Button>
        <Button
          type="button"
          text
          severity="secondary"
          class="border-b-2 py-3 text-sm font-medium focus-visible:outline-2 focus-visible:outline-blue-600"
          :class="
            activeView === 'request' ? 'border-blue-500' : 'border-transparent text-muted-color'
          "
          :aria-pressed="activeView === 'request'"
          @click="activeView = 'request'"
        >
          Request details
        </Button>
      </div>

      <ResponseWorkspace
        v-if="activeView === 'response'"
        :responses="details.responses"
        :saved-variants="drafts[operation.operationId]"
        @change="emit('updateDraft', operation.operationId, $event)"
      />

      <div v-else class="space-y-4 p-5 sm:p-6">
        <h4 class="font-semibold">Request parameters</h4>
        <div class="grid gap-4 xl:grid-cols-2">
          <ParameterTile title="Path parameters" :parameters="details.pathParams" />
          <ParameterTile title="Header parameters" :parameters="details.headers" />
          <ParameterTile title="Query parameters" :parameters="details.queryParams" />
        </div>
        <section class="rounded-border border border-surface p-4">
          <h4 class="font-semibold">Request body schemas</h4>
          <p v-if="!details.requestPayloads.length" class="mt-3 text-sm text-muted-color">
            No request body schemas.
          </p>
          <div v-for="(payload, index) in details.requestPayloads" :key="index" class="mt-4">
            <p class="text-sm text-muted-color">{{ payload.mediaType }}</p>
            <pre
              v-if="payload.schema !== null"
              class="mt-2 max-h-64 overflow-auto rounded bg-emphasis p-3 text-xs"
              >{{ JSON.stringify(payload.schema, null, 2) }}</pre>
            <p v-else class="mt-2 text-sm text-muted-color">No schema available.</p>
          </div>
        </section>
      </div>
    </div>
  </section>
</template>
