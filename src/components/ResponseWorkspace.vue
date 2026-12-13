<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import Button from 'primevue/button'
import InputText from 'primevue/inputtext'
import Textarea from 'primevue/textarea'
import Accordion from 'primevue/accordion'
import AccordionPanel from 'primevue/accordionpanel'
import AccordionHeader from 'primevue/accordionheader'
import AccordionContent from 'primevue/accordioncontent'
import Select from 'primevue/select'
import Tabs from 'primevue/tabs'
import TabList from 'primevue/tablist'
import Tab from 'primevue/tab'
import TabPanels from 'primevue/tabpanels'
import TabPanel from 'primevue/tabpanel'
import type { DocumentedResponseDetails, ResponsePayloadDetails } from '../types/operation'
import type { DraftCondition, ResponseVariant } from '../types/responseVariant'

const props = defineProps<{
  responses: DocumentedResponseDetails[]
  savedVariants?: ResponseVariant[]
}>()

const emit = defineEmits<{ change: [variants: ResponseVariant[]] }>()

const statusCodes = [
  ['100', 'Continue'],
  ['101', 'Switching Protocols'],
  ['102', 'Processing'],
  ['103', 'Early Hints'],
  ['200', 'OK'],
  ['201', 'Created'],
  ['202', 'Accepted'],
  ['203', 'Non-Authoritative Information'],
  ['204', 'No Content'],
  ['205', 'Reset Content'],
  ['206', 'Partial Content'],
  ['207', 'Multi-Status'],
  ['208', 'Already Reported'],
  ['226', 'IM Used'],
  ['300', 'Multiple Choices'],
  ['301', 'Moved Permanently'],
  ['302', 'Found'],
  ['303', 'See Other'],
  ['304', 'Not Modified'],
  ['305', 'Use Proxy'],
  ['307', 'Temporary Redirect'],
  ['308', 'Permanent Redirect'],
  ['400', 'Bad Request'],
  ['401', 'Unauthorized'],
  ['402', 'Payment Required'],
  ['403', 'Forbidden'],
  ['404', 'Not Found'],
  ['405', 'Method Not Allowed'],
  ['406', 'Not Acceptable'],
  ['407', 'Proxy Authentication Required'],
  ['408', 'Request Timeout'],
  ['409', 'Conflict'],
  ['410', 'Gone'],
  ['411', 'Length Required'],
  ['412', 'Precondition Failed'],
  ['413', 'Content Too Large'],
  ['414', 'URI Too Long'],
  ['415', 'Unsupported Media Type'],
  ['416', 'Range Not Satisfiable'],
  ['417', 'Expectation Failed'],
  ['418', "I'm a Teapot"],
  ['421', 'Misdirected Request'],
  ['422', 'Unprocessable Content'],
  ['423', 'Locked'],
  ['424', 'Failed Dependency'],
  ['425', 'Too Early'],
  ['426', 'Upgrade Required'],
  ['428', 'Precondition Required'],
  ['429', 'Too Many Requests'],
  ['431', 'Request Header Fields Too Large'],
  ['451', 'Unavailable For Legal Reasons'],
  ['500', 'Internal Server Error'],
  ['501', 'Not Implemented'],
  ['502', 'Bad Gateway'],
  ['503', 'Service Unavailable'],
  ['504', 'Gateway Timeout'],
  ['505', 'HTTP Version Not Supported'],
  ['506', 'Variant Also Negotiates'],
  ['507', 'Insufficient Storage'],
  ['508', 'Loop Detected'],
  ['510', 'Not Extended'],
  ['511', 'Network Authentication Required'],
] as const

function newId(): string {
  return crypto.randomUUID()
}

function makeVariant(
  response?: DocumentedResponseDetails,
  payload?: ResponsePayloadDetails,
  isDefault = false,
): ResponseVariant {
  return {
    id: newId(),
    name: isDefault ? 'Default response' : 'New response',
    statusCode: response?.statusCode ?? '200',
    mediaType: payload?.mediaType ?? (response ? '' : 'application/json'),
    isDefault,
    conditions: [],
    template: payload?.starterTemplate ?? '',
  }
}

function makeDocumentedVariants(responses: DocumentedResponseDetails[]): ResponseVariant[] {
  const entries = responses.flatMap((response) =>
    response.payloads.length
      ? response.payloads.map((payload) => ({ response, payload }))
      : [{ response, payload: undefined }],
  )
  return entries.map(({ response, payload }, index) => makeVariant(response, payload, index === 0))
}

function copyVariants(source: ResponseVariant[]): ResponseVariant[] {
  return source.map((variant) => ({
    ...variant,
    conditions: variant.conditions.map((condition) => ({ ...condition })),
  }))
}

// Drafts are deliberately local: this is not the eventual backend contract.
const variants = ref<ResponseVariant[]>(
  props.savedVariants !== undefined
    ? copyVariants(props.savedVariants)
    : makeDocumentedVariants(props.responses),
)
const selectedId = ref(variants.value[0]?.id ?? '')
const selected = computed(() => variants.value.find((variant) => variant.id === selectedId.value))
const variantOptions = computed(() =>
  variants.value.map((variant, index) => ({
    value: variant.id,
    label: `${variant.statusCode || 'Status'} · ${variant.name || `Response ${index + 1}`}${variant.isDefault ? ' · Default' : ''}`,
  })),
)
const sourceOptions = [
  { value: 'query', label: 'Query parameter' },
  { value: 'path', label: 'Path parameter' },
  { value: 'header', label: 'Header' },
  { value: 'body', label: 'Body field' },
]
const operatorOptions = [
  { value: 'equals', label: 'Equals' },
  { value: 'contains', label: 'Contains' },
  { value: 'matchesRegex', label: 'Matches regex' },
  { value: 'exists', label: 'Exists' },
]
const commonMediaTypes = [
  'application/json',
  'application/xml',
  'text/plain',
  'text/html',
  'text/xml',
  'text/csv',
  'application/problem+json',
  'application/octet-stream',
]
const mediaTypeOptions = computed(() => {
  const current = selected.value?.mediaType
  const values =
    current && !commonMediaTypes.includes(current)
      ? [current, ...commonMediaTypes]
      : commonMediaTypes
  return values.map((value) => ({ label: value, value }))
})
const standardStatusOptions = statusCodes.map(([code, name]) => ({
  label: `${code} - ${name}`,
  value: code as string,
}))
const statusOptions = computed(() => {
  const current = selected.value?.statusCode
  if (current === undefined || standardStatusOptions.some((option) => option.value === current)) {
    return standardStatusOptions
  }
  return [
    { label: `${current || 'Unspecified'} - Existing documented value`, value: current },
    ...standardStatusOptions,
  ]
})
const documentedResponse = computed(() =>
  props.responses.find((response) => response.statusCode === selected.value?.statusCode),
)
const documentedPayload = computed(() =>
  documentedResponse.value?.payloads.find(
    (payload) => payload.mediaType === selected.value?.mediaType,
  ),
)
const bodyForbidden = computed(() => {
  const status = selected.value?.statusCode ?? ''
  return /^1\d\d$/.test(status) || ['204', '205', '304'].includes(status)
})

watch(variants, (value) => emit('change', copyVariants(value)), { deep: true, immediate: true })

function addVariant() {
  const variant = makeVariant(undefined, undefined, variants.value.length === 0)
  variants.value.push(variant)
  selectedId.value = variant.id
}

function setDefault(id: string) {
  for (const variant of variants.value) variant.isDefault = variant.id === id
}

function removeVariant(id: string) {
  const variant = variants.value.find((item) => item.id === id)
  if (!variant || variant.isDefault) return
  variants.value = variants.value.filter((item) => item.id !== id)
  selectedId.value = variants.value[0]?.id ?? ''
}

function addCondition(variant: ResponseVariant) {
  const condition: DraftCondition = {
    id: newId(),
    source: 'query',
    field: '',
    operator: 'equals',
    value: '',
  }
  variant.conditions.push(condition)
}
</script>

<template>
  <div class="space-y-5 p-5 sm:p-6">
    <div class="flex flex-wrap items-start justify-between gap-3">
      <div>
        <p class="text-xs font-semibold uppercase tracking-wider text-primary">Mock responses</p>
        <h4 class="mt-1 text-lg font-semibold">Response variants</h4>
        <p class="mt-1 text-sm text-muted-color">
          Define responses for different request conditions.
        </p>
      </div>
    </div>

    <div class="flex flex-wrap items-end gap-3">
      <div class="min-w-0 flex-1 basis-56">
        <label for="response-variant" class="text-sm font-medium">Response variant</label>
        <Select
          v-model="selectedId"
          input-id="response-variant"
          :options="variantOptions"
          option-label="label"
          option-value="value"
          class="mt-1.5 w-full"
        />
      </div>
      <Button type="button" label="Add response" size="small" outlined @click="addVariant" />
    </div>

    <p v-if="!selected" class="text-sm text-muted-color">
      No responses are documented. Add a response to begin.
    </p>
    <section
      v-if="selected"
      aria-labelledby="variant-editor-title"
      class="space-y-5 rounded-border border border-surface p-4 sm:p-5"
    >
      <Tabs value="body">
        <TabList aria-label="Response editor">
          <Tab value="body">Body</Tab>
          <Tab value="rules">Rules ({{ selected.conditions.length }})</Tab>
        </TabList>
        <TabPanels>
          <TabPanel value="body">
            <div class="space-y-5">
              <div class="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h5 id="variant-editor-title" class="font-semibold">Edit response</h5>
                  <p class="mt-1 text-xs text-muted-color">
                    Configure the status, rules, and body for this variant.
                  </p>
                </div>
                <div class="flex flex-wrap gap-2">
                  <Button
                    v-if="!selected.isDefault"
                    type="button"
                    label="Make default"
                    size="small"
                    text
                    @click="setDefault(selected.id)"
                  />
                  <Button
                    v-if="!selected.isDefault"
                    type="button"
                    label="Remove"
                    size="small"
                    text
                    severity="danger"
                    @click="removeVariant(selected.id)"
                  />
                </div>
              </div>

              <div class="grid gap-4 sm:grid-cols-2">
                <div class="sm:col-span-2">
                  <label for="variant-name" class="text-sm font-medium">Response name</label>
                  <InputText
                    id="variant-name"
                    v-model="selected.name"
                    placeholder="e.g. Mobile products"
                    class="mt-1.5 w-full"
                  />
                </div>
                <div>
                  <label for="variant-status" class="text-sm font-medium">Status code</label>
                  <Select
                    input-id="variant-status"
                    v-model="selected.statusCode"
                    :options="statusOptions"
                    option-label="label"
                    option-value="value"
                    filter
                    filter-placeholder="Search status codes"
                    class="mt-1.5 w-full"
                  />
                </div>
                <div>
                  <label for="variant-media-type" class="text-sm font-medium">Content type</label>
                  <Select
                    v-model="selected.mediaType"
                    input-id="variant-media-type"
                    :options="mediaTypeOptions"
                    option-label="label"
                    option-value="value"
                    filter
                    filter-placeholder="Search content types"
                    placeholder="Not specified"
                    class="mt-1.5 w-full"
                  />
                </div>
              </div>
              <p v-if="documentedResponse?.description" class="text-sm text-muted-color">
                Documented response: {{ documentedResponse.description }}
              </p>
              <section class="border-t border-surface pt-5">
                <label for="variant-template" class="font-semibold">Response body template</label>
                <p v-if="bodyForbidden" class="mt-1 text-sm text-muted-color">
                  HTTP {{ selected.statusCode }} responses cannot contain a body. Any existing draft
                  is retained if you change the status.
                </p>
                <p
                  v-else-if="documentedResponse && !documentedResponse.payloads.length"
                  class="mt-1 text-sm text-muted-color"
                >
                  No response body is documented for this status. You can define one manually.
                </p>
                <p v-if="!bodyForbidden" class="mt-1 text-xs text-muted-color">
                  Replace each <code v-pre>{{ placeholder }}</code> before rendering. Templates are
                  not saved or executed yet.
                </p>
                <Textarea
                  v-if="!bodyForbidden"
                  id="variant-template"
                  v-model="selected.template"
                  rows="14"
                  spellcheck="false"
                  placeholder="Enter a response template…"
                  class="mt-3 block w-full resize-y font-mono text-sm"
                />
                <p
                  v-if="
                    documentedPayload?.starterTemplate === null &&
                    documentedPayload.templateUnavailableReason
                  "
                  class="mt-2 text-xs text-muted-color"
                >
                  Starter template unavailable: {{ documentedPayload.templateUnavailableReason }}
                </p>
                <Accordion class="mt-4">
                  <AccordionPanel value="schema">
                    <AccordionHeader>View documented response schema</AccordionHeader>
                    <AccordionContent>
                      <pre
                        v-if="documentedPayload?.schema != null"
                        class="max-h-80 overflow-auto rounded bg-emphasis p-3 text-xs"
                        >{{ JSON.stringify(documentedPayload.schema, null, 2) }}</pre>
                      <p v-else class="text-sm text-muted-color">
                        No schema for this status and content type.
                      </p>
                    </AccordionContent>
                  </AccordionPanel>
                </Accordion>
              </section>
            </div>
          </TabPanel>

          <TabPanel value="rules">
            <section
              aria-labelledby="rules-title"
              class="space-y-3 lg:max-h-[60vh] lg:overflow-y-auto"
            >
              <div class="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h6 id="rules-title" class="font-semibold">Matching rules</h6>
                  <p class="mt-1 text-xs text-muted-color">
                    {{
                      selected.isDefault
                        ? 'Used as the fallback when no other response matches.'
                        : 'Draft conditions — matching logic will be defined with the backend.'
                    }}
                  </p>
                </div>
                <Button
                  v-if="!selected.isDefault"
                  type="button"
                  icon="pi pi-plus"
                  aria-label="Add condition"
                  title="Add condition"
                  size="small"
                  outlined
                  @click="addCondition(selected)"
                />
              </div>
              <template v-if="!selected.isDefault">
                <p
                  v-if="!selected.conditions.length"
                  class="rounded-border border border-dashed border-surface p-4 text-sm text-muted-color"
                >
                  No conditions yet. Add one to describe when this response applies.
                </p>
                <div v-if="selected.conditions.length" class="space-y-2 xl:overflow-x-auto">
                  <div
                    v-for="(condition, index) in selected.conditions"
                    :key="condition.id"
                    class="grid items-end gap-2 rounded-border border border-surface p-3 sm:grid-cols-2 xl:min-w-[48rem] xl:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_auto]"
                  >
                    <div class="min-w-0">
                      <label :for="`source-${condition.id}`" class="text-xs text-muted-color"
                        >Source</label
                      >
                      <Select
                        v-model="condition.source"
                        :input-id="`source-${condition.id}`"
                        :options="sourceOptions"
                        option-label="label"
                        option-value="value"
                        size="small"
                        class="mt-1 w-full"
                      />
                    </div>
                    <div class="min-w-0">
                      <label :for="`field-${condition.id}`" class="text-xs text-muted-color"
                        >Field</label
                      ><InputText
                        :id="`field-${condition.id}`"
                        v-model="condition.field"
                        size="small"
                        placeholder="e.g. category"
                        class="mt-1 w-full"
                      />
                    </div>
                    <div class="min-w-0">
                      <label :for="`operator-${condition.id}`" class="text-xs text-muted-color"
                        >Operator</label
                      >
                      <Select
                        v-model="condition.operator"
                        :input-id="`operator-${condition.id}`"
                        :options="operatorOptions"
                        option-label="label"
                        option-value="value"
                        size="small"
                        class="mt-1 w-full"
                      />
                    </div>
                    <div v-if="condition.operator !== 'exists'" class="min-w-0">
                      <label :for="`value-${condition.id}`" class="text-xs text-muted-color"
                        >Value</label
                      ><InputText
                        :id="`value-${condition.id}`"
                        v-model="condition.value"
                        size="small"
                        placeholder="e.g. mobile"
                        class="mt-1 w-full"
                      />
                    </div>
                    <div v-else class="hidden xl:block" aria-hidden="true"></div>
                    <div class="sm:col-span-2 xl:col-span-1">
                      <Button
                        type="button"
                        icon="pi pi-trash"
                        :aria-label="`Remove condition ${index + 1}`"
                        title="Remove condition"
                        text
                        size="small"
                        severity="secondary"
                        @click="selected.conditions.splice(index, 1)"
                      />
                    </div>
                  </div>
                </div>
              </template>
              <p v-else-if="selected.conditions.length" class="text-xs text-muted-color">
                Existing conditions are retained but are not used while this response is the
                default.
              </p>
            </section>
          </TabPanel>
        </TabPanels>
      </Tabs>
    </section>
  </div>
</template>
