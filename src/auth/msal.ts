import { PublicClientApplication } from '@azure/msal-browser'

const { VITE_ENTRA_CLIENT_ID, VITE_ENTRA_TENANT_ID, VITE_ENTRA_REDIRECT_URI, VITE_API_SCOPE } =
  import.meta.env

if (!VITE_ENTRA_CLIENT_ID || !VITE_ENTRA_TENANT_ID || !VITE_ENTRA_REDIRECT_URI || !VITE_API_SCOPE) {
  throw new Error('Missing Microsoft Entra configuration in .env.local')
}

export const apiScope = VITE_API_SCOPE

export const msalInstance = new PublicClientApplication({
  auth: {
    clientId: VITE_ENTRA_CLIENT_ID,
    authority: `https://login.microsoftonline.com/${VITE_ENTRA_TENANT_ID}`,
    redirectUri: VITE_ENTRA_REDIRECT_URI,
  },
})
