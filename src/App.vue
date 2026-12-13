<script setup lang="ts">
import { ref } from 'vue'
import Button from 'primevue/button'
import Menu from 'primevue/menu'
import Toast from 'primevue/toast'
import { useToast } from 'primevue/usetoast'
import { apiScope, msalInstance } from './auth/msal'
import { InteractionRequiredAuthError } from '@azure/msal-browser'
import SpecificationUpload from './components/SpecificationUpload.vue'
import OperationsList from './components/OperationsList.vue'
import { isSpecification, type SpecificationUploadResult } from './types/specification'

const activeSection = ref('Overview')
const sidebarOpen = ref(true)
const toast = useToast()
const isCallingApi = ref(false)
const apiError = ref<string | null>(null)
const apiResponse = ref<string | null>(null)
const isUploadingSpecification = ref(false)
const uploadError = ref<string | null>(null)
const uploadResult = ref<SpecificationUploadResult | null>(null)

const menuItems = [
  { label: 'Overview', command: () => (activeSection.value = 'Overview') },
  { label: 'API Definitions', command: () => (activeSection.value = 'API Definitions') },
]

const cachedAccounts = msalInstance.getAllAccounts()
const initialAccount =
  msalInstance.getActiveAccount() ?? (cachedAccounts.length === 1 ? cachedAccounts[0] : null)

if (initialAccount) {
  msalInstance.setActiveAccount(initialAccount)
}

const account = ref(initialAccount)
const isSigningIn = ref(false)
const authError = ref<string | null>(null)

async function signIn() {
  isSigningIn.value = true
  authError.value = null

  try {
    const response = await msalInstance.loginPopup({
      scopes: [apiScope],
      ...(cachedAccounts.length > 1 ? { prompt: 'select_account' } : {}),
    })

    msalInstance.setActiveAccount(response.account)
    account.value = response.account
  } catch (error: unknown) {
    authError.value = error instanceof Error ? error.message : 'Sign-in failed.'
  } finally {
    isSigningIn.value = false
  }
}

async function getApiAccessToken(interactive = true): Promise<string> {
  const selectedAccount = account.value

  if (!selectedAccount) {
    throw new Error('Sign in before calling the API.')
  }

  const tokenRequest = { scopes: [apiScope], account: selectedAccount }

  try {
    return (await msalInstance.acquireTokenSilent(tokenRequest)).accessToken
  } catch (error: unknown) {
    if (!(error instanceof InteractionRequiredAuthError) || !interactive) {
      throw error
    }

    const result = await msalInstance.acquireTokenPopup(tokenRequest)
    msalInstance.setActiveAccount(result.account)
    account.value = result.account
    return result.accessToken
  }
}

function clearUploadResult() {
  uploadError.value = null
  uploadResult.value = null
  toast.removeGroup('upload')
}

async function uploadSpecification(file: File) {
  if (isUploadingSpecification.value) return

  isUploadingSpecification.value = true
  clearUploadResult()

  try {
    const accessToken = await getApiAccessToken()
    const formData = new FormData()
    formData.append('file', file)

    const response = await fetch('/mockserver-api/specifications', {
      method: 'POST',
      headers: { Authorization: `Bearer ${accessToken}` },
      body: formData,
    })

    if (response.status !== 200 && response.status !== 201) {
      throw new Error(`Upload failed (HTTP ${response.status}).`)
    }

    const result: unknown = await response.json()
    if (!isSpecification(result)) {
      throw new Error(
        'The upload returned invalid or unsupported specification details. Check the server before retrying.',
      )
    }

    uploadResult.value = {
      action: response.status === 201 ? 'created' : 'updated',
      specification: result,
    }
    toast.add({
      severity: 'success',
      group: 'upload',
      summary: 'API definition details',
      detail: `Name: ${result.name}\nID: ${result.id}\nHost: ${result.host}\nBase path: ${result.basePath}\nVersion: ${result.version}`,
      life: 10000,
    })
    activeSection.value = 'Operations'
  } catch (error: unknown) {
    uploadError.value = error instanceof Error ? error.message : 'The upload failed.'
  } finally {
    isUploadingSpecification.value = false
  }
}

async function callHello() {
  isCallingApi.value = true
  apiError.value = null
  apiResponse.value = null

  try {
    const accessToken = await getApiAccessToken()

    const response = await fetch('/api/hello', {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    })

    const body = await response.text()

    if (!response.ok) {
      throw new Error(`API returned ${response.status}: ${body || response.statusText}`)
    }

    apiResponse.value = body
  } catch (error: unknown) {
    apiError.value = error instanceof Error ? error.message : 'The API request failed.'
  } finally {
    isCallingApi.value = false
  }
}
</script>

<template>
  <div class="grid min-h-screen grid-rows-[auto_1fr_auto]">
    <Toast
      group="upload"
      position="top-right"
      :pt="{ detail: { class: 'whitespace-pre-line break-words' } }"
    />
    <header class="flex items-center justify-between border-b border-surface p-4">
      <div class="flex min-w-0 items-center gap-3">
        <Button
          type="button"
          icon="pi pi-bars"
          text
          severity="secondary"
          :aria-label="sidebarOpen ? 'Collapse navigation' : 'Expand navigation'"
          :title="sidebarOpen ? 'Collapse navigation' : 'Expand navigation'"
          :aria-expanded="sidebarOpen"
          aria-controls="main-sidebar"
          @click="sidebarOpen = !sidebarOpen"
        />
        <h1 class="text-xl font-bold">OAS Mock Server</h1>
      </div>

      <div class="flex items-center gap-3">
        <span v-if="account" class="text-sm text-muted-color">{{ account.username }}</span>
        <Button v-else label="Sign in" :loading="isSigningIn" @click="signIn" />
      </div>
    </header>

    <div class="grid grid-cols-1" :class="{ 'md:grid-cols-[16rem_minmax(0,1fr)]': sidebarOpen }">
      <aside
        id="main-sidebar"
        v-show="sidebarOpen"
        class="border-b border-surface p-4 md:border-b-0 md:border-r"
      >
        <nav aria-label="Main navigation">
          <Menu
            :model="menuItems"
            class="w-full"
            :pt="{ root: { class: 'border-0 bg-transparent p-0 shadow-none' } }"
          />
        </nav>
      </aside>

      <main class="p-6">
        <p v-if="authError" role="alert" class="mb-4 text-red-600">
          {{ authError }}
        </p>
        <SpecificationUpload
          v-if="activeSection === 'API Definitions'"
          :signed-in="!!account"
          :uploading="isUploadingSpecification"
          :error="uploadError"
          :result="uploadResult"
          @upload="uploadSpecification"
          @selection-changed="clearUploadResult"
        />
        <OperationsList
          v-else-if="activeSection === 'Operations' && uploadResult"
          :specification="uploadResult.specification"
          :get-access-token="getApiAccessToken"
          @back="activeSection = 'API Definitions'"
        />
        <template v-else>
          <h2 class="text-2xl font-semibold">{{ activeSection }}</h2>
          <p class="mt-2 text-muted-color">Content for this section will go here.</p>
          <template v-if="activeSection === 'Overview'">
            <Button
              label="Call Spring API"
              :loading="isCallingApi"
              :disabled="!account"
              class="mt-4"
              @click="callHello"
            />
            <p v-if="apiError" role="alert" class="mt-4 text-red-600">{{ apiError }}</p>
            <pre v-if="apiResponse" class="mt-4 overflow-auto rounded border border-surface p-4">{{
              apiResponse
            }}</pre>
          </template>
        </template>
      </main>
    </div>

    <footer class="border-t border-surface p-4 text-sm text-muted-color">OAS Mock Server</footer>
  </div>
</template>
