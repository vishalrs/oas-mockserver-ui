<script setup lang="ts">
import { ref } from 'vue'
import Button from 'primevue/button'
import Menu from 'primevue/menu'
import { apiScope, msalInstance } from './auth/msal'

const activeSection = ref('Overview')

const menuItems = [
  { label: 'Overview', command: () => (activeSection.value = 'Overview') },
  { label: 'API Definitions', command: () => (activeSection.value = 'API Definitions') },
  { label: 'Mock Servers', command: () => (activeSection.value = 'Mock Servers') },
  { label: 'Request Logs', command: () => (activeSection.value = 'Request Logs') },
  { label: 'Settings', command: () => (activeSection.value = 'Settings') },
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
</script>

<template>
  <div class="grid min-h-screen grid-rows-[auto_1fr_auto]">
    <header class="flex items-center justify-between border-b border-surface p-4">
      <h1 class="text-xl font-bold">OAS Mock Server</h1>

      <div class="flex items-center gap-3">
        <span v-if="account" class="text-sm text-muted-color">{{ account.username }}</span>
        <Button v-else label="Sign in" :loading="isSigningIn" @click="signIn" />
      </div>
    </header>

    <div class="grid grid-cols-1 md:grid-cols-[16rem_minmax(0,1fr)]">
      <aside class="border-b border-surface p-4 md:border-b-0 md:border-r">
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
        <h2 class="text-2xl font-semibold">{{ activeSection }}</h2>
        <p class="mt-2 text-muted-color">Content for this section will go here.</p>
      </main>
    </div>

    <footer class="border-t border-surface p-4 text-sm text-muted-color">OAS Mock Server</footer>
  </div>
</template>
