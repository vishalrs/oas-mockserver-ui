<script setup lang="ts">
import { ref } from 'vue'
import Button from 'primevue/button'
import FileUpload, { type FileUploadSelectEvent } from 'primevue/fileupload'
import type { SpecificationUploadResult } from '../types/specification'

defineProps<{
  signedIn: boolean
  uploading: boolean
  error: string | null
  result: SpecificationUploadResult | null
}>()

const emit = defineEmits<{
  upload: [file: File]
  selectionChanged: []
}>()

const selectedFile = ref<File | null>(null)
const selectionError = ref<string | null>(null)

function selectFile(event: FileUploadSelectEvent) {
  const files: unknown = event.files
  selectedFile.value = Array.isArray(files) && files[0] instanceof File ? files[0] : null
  selectionError.value = null
  emit('selectionChanged')
}

function submit() {
  const file = selectedFile.value

  if (!file || !/\.ya?ml$/i.test(file.name)) {
    selectionError.value = 'Select a YAML file ending in .yaml or .yml.'
    return
  }

  selectionError.value = null
  emit('upload', file)
}
</script>

<template>
  <section aria-labelledby="specification-upload-title" class="max-w-2xl">
    <h2 id="specification-upload-title" class="text-2xl font-semibold">API Definitions</h2>
    <p class="mt-2 text-muted-color">
      Upload an OpenAPI 3.x specification to begin configuring mock responses.
    </p>

    <form class="mt-6 rounded-border border border-surface p-5" @submit.prevent="submit">
      <span id="specification-file-label" class="block font-medium">OpenAPI specification</span>
      <p id="specification-file-help" class="mt-1 text-sm text-muted-color">
        Choose a YAML file (.yaml or .yml), then select Upload specification.
      </p>
      <FileUpload
        mode="basic"
        accept=".yaml,.yml"
        choose-label="Choose file"
        :choose-button-props="{
          type: 'button',
          'aria-labelledby': 'specification-file-label',
          'aria-describedby': 'specification-file-help',
        }"
        class="mt-3"
        :disabled="uploading"
        @select="selectFile"
      />
      <p v-if="selectionError" role="alert" class="mt-3 text-sm text-red-600">
        {{ selectionError }}
      </p>
      <p v-if="!signedIn" class="mt-3 text-sm text-muted-color">
        Sign in to upload a specification.
      </p>
      <Button
        type="submit"
        label="Upload specification"
        class="mt-4"
        :disabled="!signedIn || !selectedFile || uploading"
        :loading="uploading"
      />
      <p v-if="error" role="alert" class="mt-4 text-sm text-red-600">{{ error }}</p>
      <p v-if="result" role="status" class="mt-4 text-sm text-green-600">
        {{
          result.action === 'created'
            ? 'Specification uploaded successfully.'
            : 'Existing specification replaced successfully.'
        }}
      </p>
    </form>
  </section>
</template>
