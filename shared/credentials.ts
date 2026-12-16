// Compact JWE, RSA-OAEP-256 + A256GCM. Keep the private key on the API server.
const encoder = new TextEncoder()
const base64url = (bytes: Uint8Array) =>
  btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
const header = base64url(encoder.encode(JSON.stringify({ alg: 'RSA-OAEP-256', enc: 'A256GCM' })))

type Credentials = { account: string; password: string; displayName?: string; appName?: string }
type AuthPath = '/auth/login' | '/auth/register' | '/devops/login'

export async function sealCredentials(base: string, path: AuthPath, data: Credentials) {
  if (!globalThis.crypto?.subtle) throw new Error('请使用 HTTPS 或 localhost 打开登录页')
  const response = await fetch(base + '/auth/public-key', {
    cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(8000),
  })
  if (!response.ok) throw new Error('获取登录公钥失败')
  const { spki, issuedAt } = await response.json()
  const publicKey = await crypto.subtle.importKey(
    'spki', Uint8Array.from(atob(spki), c => c.charCodeAt(0)),
    { name: 'RSA-OAEP', hash: 'SHA-256' }, false, ['wrapKey'],
  )
  const key = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, true, ['encrypt'])
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const plaintext = encoder.encode(JSON.stringify({
    id: crypto.randomUUID().replace(/-/g, ''), path, issuedAt, data,
  }))
  const [wrapped, encrypted] = await Promise.all([
    crypto.subtle.wrapKey('raw', key, publicKey, 'RSA-OAEP'),
    crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: encoder.encode(header) }, key, plaintext),
  ])
  const bytes = new Uint8Array(encrypted)
  const parts = [new Uint8Array(wrapped), iv, bytes.subarray(0, -16), bytes.subarray(-16)]
  return { jwe: [header, ...parts.map(base64url)].join('.') }
}
