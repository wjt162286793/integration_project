export interface AuthBridge {
  getAuthToken?: () => string | null
  setAuthToken?: (token: string) => void
  clearAuthToken?: () => void
}

type AuthWindow = Window & {
  $wujie?: {
    props?: AuthBridge
  }
}

declare global {
  interface Window {
    __POWERED_BY_WUJIE__?: boolean
  }
}

const tokenKey = 'intergration_token'
const legacyTokenKeys = ['rx-token', 'aisys-token', 'bigdata_token']

const bridge = (): AuthBridge | undefined => (window as AuthWindow).$wujie?.props

export const getAuthToken = (): string | null => {
  const authBridge = bridge()
  if (authBridge?.getAuthToken) return authBridge.getAuthToken()

  const token =
    localStorage.getItem(tokenKey) ??
    legacyTokenKeys.map((key) => localStorage.getItem(key)).find((value) => value) ??
    null
  if (token) {
    authBridge?.setAuthToken?.(token)
    localStorage.setItem(tokenKey, token)
  }
  return token
}

export const setAuthToken = (token: string): void => {
  bridge()?.setAuthToken?.(token)
  localStorage.setItem(tokenKey, token)
  legacyTokenKeys.forEach((key) => localStorage.removeItem(key))
}

export const clearAuthToken = (): void => {
  const hadToken = !!getAuthToken()
  bridge()?.clearAuthToken?.()
  localStorage.removeItem(tokenKey)
  legacyTokenKeys.forEach((key) => localStorage.removeItem(key))
  if (hadToken) window.dispatchEvent(new Event('integration:logout'))
}
