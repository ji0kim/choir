type GoogleIdentity = {
  initialize: (options: {
    client_id: string
    callback: (response: { credential: string }) => void
  }) => void
  renderButton: (parent: HTMLElement, options: Record<string, string | number>) => void
  disableAutoSelect: () => void
}

declare global {
  interface Window {
    google?: { accounts: { id: GoogleIdentity } }
  }
}

const SCRIPT_URL = 'https://accounts.google.com/gsi/client'

let loading: Promise<GoogleIdentity> | undefined

// Loads Google's sign-in script once, and only for people who are signed out.
export function loadGoogleIdentity() {
  loading ??= new Promise<GoogleIdentity>((resolve, reject) => {
    const script = document.createElement('script')
    script.src = SCRIPT_URL
    script.async = true
    script.onload = () =>
      window.google ? resolve(window.google.accounts.id) : reject(new Error('No Google sign-in'))
    script.onerror = () => {
      script.remove()
      loading = undefined
      reject(new Error('Google sign-in did not load'))
    }
    document.head.append(script)
  })
  return loading
}
