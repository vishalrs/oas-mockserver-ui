import { createApp } from 'vue'
import App from './App.vue'
import router from './router'
import './style.css'
import 'primeicons/primeicons.css'
import PrimeVue from 'primevue/config'
import Aura from '@primeuix/themes/aura'
import ToastService from 'primevue/toastservice'
import { msalInstance } from './auth/msal'

async function startApp() {
  // MSAL must be initialized before any authentication APIs are used.
  await msalInstance.initialize()

  const app = createApp(App)

  app.use(router)
  app.use(ToastService)
  app.use(PrimeVue, {
    license: 'YOUR_PRIMEUI_LICENSE_KEY',
    theme: {
      preset: Aura,
      options: {
        cssLayer: {
          name: 'primevue',
          order: 'theme, base, primevue',
        },
      },
    },
  })

  app.mount('#app')
}

void startApp().catch((error: unknown) => {
  console.error('Application startup failed:', error)
})
